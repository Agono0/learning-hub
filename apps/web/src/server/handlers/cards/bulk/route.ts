/**
 * /api/cards/bulk — the browser's bulk actions (spec 10.17 CBR-003).
 *
 * Three verbs on one path, because they are one workflow: `preview` counts what would change,
 * `apply` writes it in one transaction, `undo` puts the before states back.
 *
 * The action resolves to ids first (the query the screen ran, or an explicit selection, or the
 * intersection of the two), and every number in the answer is counted from the rows that will
 * actually be written. That is the whole point: a confirmation that says "40 cards" when 12 of them
 * were already suspended is the mistake this route exists to prevent.
 *
 * Delete is not undoable (rule 7) - the review history leaves with the cards - and it needs the
 * action word typed in the reader's language (rule 4). Both are enforced here, not only in the UI.
 */
import { z } from 'zod'
import { cardPreviewText } from '@learning-hub/core/cards'
import { eventBus } from '@learning-hub/core/events'
import {
  BROWSER_READ_CEILING,
  CONFIRM_WORDS,
  MAX_BULK_CARDS,
  MAX_BULK_TAGS,
  confirmMatches,
  filterKey,
  needsTypedConfirm,
  pageCandidates,
  parseBrowserFilter,
  planBulk,
  previewFingerprint,
  previewOf,
  requestProblem,
  withMissing,
  type BulkCardRow,
  type BulkUndoRecord,
  type CardBulkRequest,
} from '@learning-hub/core/browser/index'
import { db } from '@learning-hub/db/client'
import {
  applyCardBulk,
  browserRowsByIds,
  readBrowserCandidates,
  undoCardBulk,
  type BrowserScope,
} from '@learning-hub/db/repos/card-browser'
import { decks } from '@learning-hub/db/schema/01-content'
import { eq } from 'drizzle-orm'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const idList = z.array(z.number().int().positive()).min(1).max(MAX_BULK_CARDS)

/** The query the screen ran, as the browser's own parameters. */
const querySchema = z
  .object({
    deckId: z.number().int().positive().optional(),
    tags: z.array(z.string().min(1).max(40)).max(20).optional(),
    state: z.number().int().min(0).max(3).optional(),
    suspended: z.boolean().optional(),
    q: z.string().max(200).optional(),
    sort: z.enum(['created', 'due', 'text']).optional(),
    dir: z.enum(['asc', 'desc']).optional(),
  })
  .strict()

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('suspend') }).strict(),
  z.object({ action: z.literal('unsuspend') }).strict(),
  z.object({ action: z.literal('bury'), until: z.string().min(1).max(40) }).strict(),
  z.object({ action: z.literal('move-deck'), deckId: z.number().int().positive() }).strict(),
  z
    .object({
      action: z.literal('add-tags'),
      tags: z.array(z.string().max(40)).min(1).max(MAX_BULK_TAGS),
    })
    .strict(),
  z
    .object({
      action: z.literal('remove-tags'),
      tags: z.array(z.string().max(40)).min(1).max(MAX_BULK_TAGS),
    })
    .strict(),
  z.object({ action: z.literal('delete') }).strict(),
])

const stateSchema = z
  .object({
    deckId: z.number().int(),
    tags: z.array(z.string()).max(200),
    suspended: z.boolean(),
    buryUntil: z.string().nullable(),
  })
  .strict()

const undoRecordSchema = z
  .object({
    action: z.enum([
      'suspend',
      'unsuspend',
      'bury',
      'move-deck',
      'add-tags',
      'remove-tags',
      'delete',
    ]),
    at: z.string().min(1).max(40),
    cards: z
      .array(
        z
          .object({ id: z.number().int().positive(), before: stateSchema, after: stateSchema })
          .strict(),
      )
      .max(MAX_BULK_CARDS),
  })
  .strict()

const bodySchema = z.discriminatedUnion('mode', [
  z
    .object({
      mode: z.literal('preview'),
      query: querySchema.optional(),
      ids: idList.optional(),
      action: actionSchema,
    })
    .strict(),
  z
    .object({
      mode: z.literal('apply'),
      query: querySchema.optional(),
      ids: idList.optional(),
      action: actionSchema,
      /** The typed delete word, in the reader's language (rule 4). */
      confirm: z.string().max(40).optional(),
      locale: z.enum(['en', 'ar']).optional(),
      /** The fingerprint the preview returned. A mismatch means the rows moved since the count. */
      expect: z.string().max(64).optional(),
    })
    .strict(),
  z.object({ mode: z.literal('undo'), undo: undoRecordSchema }).strict(),
])

function paramsOf(query: z.infer<typeof querySchema> | undefined): URLSearchParams {
  const params = new URLSearchParams()
  if (!query) return params
  if (query.deckId !== undefined) params.set('deckId', String(query.deckId))
  if (query.tags?.length) params.set('tags', query.tags.join(','))
  if (query.state !== undefined) params.set('state', String(query.state))
  if (query.suspended !== undefined) params.set('suspended', String(query.suspended))
  if (query.q) params.set('q', query.q)
  if (query.sort) params.set('sort', query.sort)
  if (query.dir) params.set('dir', query.dir)
  return params
}

interface Resolved {
  ids: number[]
  query: string
  totalIsFloor: boolean
}

/**
 * The ids the action runs on: the query's whole result set, not the page the reader could see
 * (rule 3). An explicit selection narrows it, so "select these three and move them" stays possible
 * inside a filtered list.
 */
function resolveIds(
  query: z.infer<typeof querySchema> | undefined,
  ids: number[] | undefined,
  scope: BrowserScope,
): Resolved {
  if (!query && !ids) throw new ApiError(400, 'name a query or a selection')
  if (!query) return { ids: [...new Set(ids ?? [])], query: 'selection', totalIsFloor: false }

  const parsed = parseBrowserFilter(paramsOf(query))
  if (!parsed.ok)
    throw new ApiError(
      400,
      parsed.reason === 'empty'
        ? 'name a deck, a tag, a state, a suspension or a search'
        : `invalid ${parsed.detail}`,
      { parameter: parsed.detail },
    )

  const { rows, truncated } = readBrowserCandidates(parsed.filter, scope)
  const candidates = rows.map((row) => ({
    id: row.id,
    text: cardPreviewText(row.type, row.content) ?? '',
    due: row.due,
    createdAt: row.createdAt,
  }))
  // The whole result set, not the page the reader could see (rule 3): the page size here is the
  // read ceiling, so the count in the confirmation is the count of matching cards.
  const all = pageCandidates(
    candidates,
    { ...parsed.filter, pageSize: BROWSER_READ_CEILING, offset: 0 },
    { truncated },
  )
  let matched = all.page.map((candidate) => candidate.id)
  if (ids) {
    const want = new Set(ids)
    matched = matched.filter((id) => want.has(id))
  }
  if (matched.length > MAX_BULK_CARDS)
    throw new ApiError(400, `at most ${MAX_BULK_CARDS} cards in one action`, {
      count: matched.length,
    })
  return { ids: matched, query: filterKey(parsed.filter), totalIsFloor: truncated }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // The ids an action runs on come from the request - a selection, or a query that names no
  // workspace - so the caller's own workspace is the scope of the read AND of the write (#6433).
  const scope = writeScope(principal)
  const body = await readJson(req, bodySchema)

  if (body.mode === 'undo') {
    const result = undoCardBulk(body.undo as BulkUndoRecord, {
      workspaceId: scope.workspaceId,
      actor: principal.actorId,
    })
    if (result.refused)
      return Response.json(
        { ok: false, refused: result.refused, reviewedSince: result.reviewedSince },
        { status: 409 },
      )
    eventBus.emit('cards.bulk.changed', {
      action: `undo.${body.undo.action}`,
      changed: result.restored,
      unchanged: result.skipped.length,
    })
    return Response.json({ ok: true, restored: result.restored, skipped: result.skipped })
  }

  const problem = requestProblem(body.action as CardBulkRequest)
  if (problem) throw new ApiError(400, problem)

  const resolved = resolveIds(body.query, body.ids, scope)
  if (resolved.ids.length === 0) throw new ApiError(400, 'nothing matched')

  if (body.mode === 'preview') {
    const rows = browserRowsByIds(resolved.ids, scope)
    const plan = withMissing(
      planBulk(body.action as CardBulkRequest, rows as BulkCardRow[]),
      resolved.ids,
    )
    return Response.json({
      ok: true,
      preview: previewOf(plan, { total: resolved.ids.length, totalIsFloor: resolved.totalIsFloor }),
      fingerprint: previewFingerprint(plan, resolved.query),
      samples: plan.changed.slice(0, 10).map((change) => ({
        id: change.id,
        before: change.before,
        after: change.after,
      })),
      skipped: plan.skipped,
      missing: plan.missing,
      query: resolved.query,
    })
  }

  // A stale preview is refused, not applied: the confirmation named a count, and if the rows have
  // moved since, writing now would change a number the learner never saw.
  if (body.expect) {
    const rows = browserRowsByIds(resolved.ids, scope)
    const plan = withMissing(
      planBulk(body.action as CardBulkRequest, rows as BulkCardRow[]),
      resolved.ids,
    )
    if (previewFingerprint(plan, resolved.query) !== body.expect)
      return Response.json(
        {
          ok: false,
          refused: 'stale-preview',
          willChange: plan.changed.length,
          unchanged: plan.unchanged.length,
          fingerprint: previewFingerprint(plan, resolved.query),
        },
        { status: 409 },
      )
  }

  if (needsTypedConfirm(body.action.action)) {
    // The typed word arrives from the reader's client with the locale it is showing; a request that
    // sends none is answered in English on purpose - there is no stored setting on this side
    // (#5127 decided this one rather than blanket-changing it).
    const locale = body.locale ?? 'en'
    if (!confirmMatches(body.confirm ?? '', locale))
      throw new ApiError(400, `type ${CONFIRM_WORDS[locale]} to confirm`, {
        word: CONFIRM_WORDS[locale],
      })
  }

  // A move-deck names a deck, and the action schema only says the id is a positive integer. Without
  // this the first check is the update's foreign key inside the transaction, which throws out of it
  // and reaches the caller as `{"error":"Internal error"}` with a 500 (#2215's class, same table).
  if (body.action.action === 'move-deck') {
    requireDeckInWorkspace(body.action.deckId, principal.workspaceId)
  }

  const written = applyCardBulk(resolved.ids, body.action as CardBulkRequest, {
    workspaceId: scope.workspaceId,
    actor: principal.actorId,
    query: resolved.query,
  })

  eventBus.emit('cards.bulk.changed', {
    action: body.action.action,
    changed: written.plan.changed.length,
    unchanged: written.plan.unchanged.length,
  })

  return Response.json({
    ok: true,
    applied: written.plan.changed.length,
    unchanged: written.plan.unchanged.length,
    skipped: written.plan.skipped,
    missing: written.plan.missing,
    undo: written.undo,
    audited: written.audited,
  })
})
