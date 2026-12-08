/**
 * /api/reading/highlights — extract (heuristic), triage (keep/discard),
 * mark-seen, snooze, the daily resurface queue (Readwise-style), and the
 * annotation history: the per-highlight change log and the 30 day trash
 * (spec 18.51 / 18.75).
 * GET ?mode=resurface&limit=10 | ?sourceId=n — READ-ONLY (the resurface queue
 *   no longer mutates strength/lastReviewedAt; RSC prefetch and double-fetch
 *   used to inflate memory strength on every read)
 * GET ?trash=1 — the highlights still inside their 30 day restore window
 * GET ?log=<id> — one highlight's change log, oldest line first
 * POST { seenIds: number[] } → explicit resurface-seen promotion (the old GET
 *   side effect, now opt-in and user-driven)
 * POST { sourceId, text?, max? } → extract highlight candidates from text or source
 *   and save the new ones; the reply says how many were already saved and
 *   whether the result is the basic sentence split (no strong candidates)
 * POST { sourceId, manual: { text, note?, cardId? } } → add one highlight by hand,
 *   optionally linked to an existing card (highlights.card_id, no migration)
 * POST { restoreTrashId } → put a trashed highlight back (404 unknown, 410 expired,
 *   409 source gone or a highlight with the same text already exists)
 * PATCH { id, action: 'keep'|'discard' } → triage
 * PATCH { id, cardId: number|null, note?: string|null } → link/unlink a card, edit the note
 * PATCH { id, snoozeDays: 7|30|90 } → keep it out of the resurface queue until then
 * DELETE { id } → move a highlight to the 30 day trash
 * DELETE ?purge=1 → drop trash entries whose window has closed (tombstones stay)
 *
 * Every handler names the capability it needs at its identity call: the reads ask for
 * `reading.read` and the writes for `content.edit` or `content.delete`, the same names the reader
 * family's other routes ask for. A key's scopes are translated to capabilities before that check,
 * so a key minted for another surface is refused here rather than reaching a reader's highlights.
 */
import { z } from 'zod'
import {
  createManualHighlight,
  deleteHighlight,
  extractAndSaveHighlights,
  getSource,
  highlightSourceWorkspace,
  listAnnotationLog,
  listHighlightTrash,
  listHighlights,
  markHighlightsSeen,
  purgeHighlightTrash,
  resurfaceHighlightsQuery,
  restoreHighlightInWorkspace,
  snoozeHighlight,
  triageHighlight,
  updateHighlightLink,
} from '@learning-hub/db/repos/reading'
import { extractHighlightCandidates, SNOOZE_DAYS } from '@learning-hub/core/reading'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInNamedWorkspace } from '@/server/deck-scope'
import { sourcesWorkspace } from '../_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const resurfaceParamsSchema = z.object({
  mode: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  sourceId: z.coerce.number().int().positive().optional(),
})

const extractSchema = z.object({
  sourceId: z.number().int().positive('sourceId required'),
  text: z.string().optional(),
  max: z.number().int().min(1).max(50).optional(),
  // a malformed manual payload must fail, not fall through to extraction
  manual: z.never().optional(),
})

const seenSchema = z.object({
  seenIds: z.array(z.number().int().positive()).min(1, 'seenIds required'),
})

const manualSchema = z.object({
  sourceId: z.number().int().positive('sourceId required'),
  manual: z.object({
    text: z.string().trim().min(1, 'text required').max(5000),
    note: z.string().max(5000).nullish(),
    cardId: z.number().int().positive().nullish(),
  }),
})

const restoreSchema = z.object({
  restoreTrashId: z.number().int().positive('restoreTrashId required'),
})

const linkSchema = z
  .object({
    id: z.number().int().positive('id required'),
    cardId: z.number().int().positive().nullable().optional(),
    note: z.string().max(5000).nullable().optional(),
  })
  .refine((v) => v.cardId !== undefined || v.note !== undefined, {
    message: 'cardId or note required',
  })

const triageSchema = z.object({
  id: z.number().int().positive('id and action required'),
  action: z.enum(['keep', 'discard'], { message: 'id and action required' }),
})

// Only 7, 30 and 90 days exist (spec 18.75): a snooze that never expires would drop the highlight
// from the queue for good, so the length is an enum, not a free number.
const snoozeSchema = z.object({
  id: z.number().int().positive('id and snoozeDays required'),
  snoozeDays: z.union([z.literal(7), z.literal(30), z.literal(90)], {
    message: 'snoozeDays must be 7, 30 or 90',
  }),
})

const deleteSchema = z.object({
  id: z.number().int().positive('id required'),
})

/**
 * The highlight's own workspace, through its source, compared to the caller's (#8164).
 *
 * `highlights` carries no workspace column, so an id alone says nothing about who may touch it. Every
 * by-id branch below calls this before its operation, and a missing row and a row in another
 * workspace get the same 404 - neither answer says which ids exist. The operation that follows uses
 * the same id this checked.
 */
function requireHighlightInWorkspace(workspaceId: string, id: number): void {
  if (highlightSourceWorkspace(id) !== workspaceId) {
    throw new ApiError(404, 'not found', undefined, 'not_found')
  }
}

/** Parse one positive integer query parameter, refusing a malformed one with 400. */
function positiveParam(raw: string | null, name: string): number {
  const value = Number(raw)
  if (!Number.isInteger(value) || value <= 0)
    throw new ApiError(400, `invalid ${name}`, undefined, 'invalid_id')
  return value
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.read' }))
  const url = new URL(req.url)
  const parsed = resurfaceParamsSchema.safeParse(Object.fromEntries(url.searchParams))
  const mode = url.searchParams.get('mode')
  if (mode === 'resurface') {
    const limit = parsed.success ? (parsed.data.limit ?? 10) : 10
    const resurfaced = resurfaceHighlightsQuery({ workspaceId, limit })
    // read-only: strength/lastReviewedAt are NOT touched here anymore — the
    // client opts in via POST { seenIds } (passive reads must not inflate memory)
    return Response.json({ resurface: resurfaced })
  }
  // The trash view lists whole rows, including the note and the old card link, so the reader can
  // show what would come back before the user restores it.
  if (url.searchParams.get('trash') === '1') {
    return Response.json({ trash: listHighlightTrash({ workspaceId }) })
  }
  const logFor = url.searchParams.get('log')
  if (logFor !== null) {
    const logId = positiveParam(logFor, 'log')
    requireHighlightInWorkspace(workspaceId, logId)
    return Response.json({ log: listAnnotationLog(logId, { workspaceId }) })
  }
  const sourceId = url.searchParams.get('sourceId')
  const rows = listHighlights({
    ...(sourceId ? { sourceId: Number(sourceId) } : {}),
    workspaceId,
  })
  return Response.json({ highlights: rows })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.edit' }))
  const body = await readJson(
    req,
    z.union([restoreSchema, seenSchema, manualSchema, extractSchema]),
  )

  if ('restoreTrashId' in body) {
    // The workspace was resolved above for every other branch on this route; the restore is the one
    // that writes, so it is the one that must not skip it (#7779).
    const result = restoreHighlightInWorkspace(body.restoreTrashId, workspaceId)
    if (result.ok) return Response.json({ ok: true, highlight: result.highlight })
    // A gone entry is 404; a closed window is 410 (it was there, it is not any more); the other two
    // refusals are conflicts with the current state, so 409 with the reason named.
    if (result.reason === 'not-found')
      return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
    if (result.reason === 'expired') {
      return Response.json(
        { error: 'restore window closed', code: 'restore_window_closed' },
        { status: 410 },
      )
    }
    return Response.json(
      { error: result.reason, code: `restore_${result.reason.replace(/-/g, '_')}` },
      { status: 409 },
    )
  }

  if ('seenIds' in body) {
    // explicit resurface-seen: promote-if-known for the shown highlights only
    // The resurface queue is the caller's own, so an id from another workspace is dropped rather
    // than refusing the batch: a stale client should not lose the ids it legitimately showed (#8164).
    const mine = body.seenIds.filter((id) => highlightSourceWorkspace(id) === workspaceId)
    const updated = markHighlightsSeen(mine)
    return Response.json({ ok: true, seen: updated })
  }

  if ('manual' in body && body.manual) {
    const row = createManualHighlight({ sourceId: body.sourceId, ...body.manual }, { workspaceId })
    if (!row)
      return Response.json(
        { error: 'source or card not found', code: 'source_or_card_not_found' },
        { status: 404 },
      )
    return Response.json({ ok: true, highlight: row }, { status: 201 })
  }

  const source = getSource(body.sourceId, { workspaceId })
  if (!source)
    return Response.json({ error: 'source not found', code: 'source_not_found' }, { status: 404 })
  const text = body.text?.trim() || source.content
  // Extraction now skips text the source already holds, so re-running it on the same passage does
  // not pile up duplicates; `alreadySaved` and `basic` let the UI say so instead of showing "0 new"
  // with no explanation.
  const result = extractAndSaveHighlights(source.id, text, body.max ?? 8)
  return Response.json({
    ok: true,
    created: result.rows.length,
    alreadySaved: result.alreadySaved,
    basic: result.basic,
    highlights: result.candidates,
    createdRows: result.rows,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.edit' }))
  const body = await readJson(req, z.union([linkSchema, triageSchema, snoozeSchema]))

  if ('snoozeDays' in body) {
    requireHighlightInWorkspace(workspaceId, body.id)
    const next = snoozeHighlight(body.id, body.snoozeDays)
    if (next === 'not-found')
      return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
    if (next === 'bad-days') {
      return Response.json(
        {
          error: `snoozeDays must be ${SNOOZE_DAYS.join(', ')}`,
          detail: { params: { days: SNOOZE_DAYS.join(', ') } },
          code: 'invalid_snooze',
        },
        { status: 400 },
      )
    }
    return Response.json({ ok: true, highlight: next })
  }

  if (!('action' in body)) {
    // Linking a highlight to a card reads that card's text into the highlight, so a card in another
    // workspace is refused. The reading family's own workspace is the string `local`, and a deck
    // written before decks carried a workspace is install content every workspace already has.
    if (typeof body.cardId === 'number') requireCardInNamedWorkspace(body.cardId, workspaceId)
    requireHighlightInWorkspace(workspaceId, body.id)
    const next = updateHighlightLink(body.id, { cardId: body.cardId, note: body.note })
    if (next === 'not-found')
      return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
    if (next === 'no-card')
      return Response.json({ error: 'card not found', code: 'card_not_found' }, { status: 404 })
    return Response.json({ ok: true, highlight: next })
  }
  requireHighlightInWorkspace(workspaceId, body.id)
  const update = triageHighlight(body.id, body.action)
  if (!update) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, ...update })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  // Expired trash rows are dropped by a maintenance call, not by a delete of one highlight; the
  // sync tombstones stay either way, so a purge never resurrects anything on the next merge.
  if (new URL(req.url).searchParams.get('purge') === '1') {
    return Response.json({ ok: true, purged: purgeHighlightTrash() })
  }
  const body = await readJson(req, deleteSchema)
  requireHighlightInWorkspace(workspaceId, body.id)
  const trashed = deleteHighlight(body.id)
  if (!trashed) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, trash: trashed })
})
