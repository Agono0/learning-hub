/**
 * /api/cards — browse cards (filters: deck, tags, FSRS state) and create cards
 * with a Wozniak linter pass (lint results come back for the editor panel).
 */
import { and, eq, desc, inArray, sql, type SQL } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { MAX_ROW_LIMIT, rowLimit } from '@learning-hub/db/limits'
import { inReadScope } from '@learning-hub/db/repos/content-scope'
import { clearNoteBulletCardLinksForCards } from '@learning-hub/db/repos/note-card-links'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { computeRecordNaturalKey, recordDeletionTombstone } from '@learning-hub/db/sync'
import { withTransaction } from '@learning-hub/db/transaction'
import { eventBus } from '@learning-hub/core/events'
import { validateCardContent } from '@learning-hub/core/cards'
import { lintCard, type LintResult } from '@learning-hub/core/linter'
import { cardPreviewText } from '@learning-hub/core/cards'
import { sortCardsByText } from '@learning-hub/core/cards/collation'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'
import { requireDeckInCallerScope } from '@/server/deck-scope'

export const access = {
  public: false,
  // The deck a write names is checked with requireDeckInCallerScope, which is a workspace gate.
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.delete', 'content.edit', 'content.read'],
} as const

const CARD_FORMATS = [
  'basic',
  'cloze',
  'mcq',
  'typein',
  'occlusion',
  'proof_step',
  'grammar',
  'matching',
] as const

const isoTimestamp = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'must be an ISO date string')

const createCardSchema = z.object({
  deckId: z.number().int().positive('deckId required'),
  type: z.enum(CARD_FORMATS, { message: 'type required' }),
  // zod v4 makes z.unknown() keys required — .optional() keeps content omitted-able
  content: z.unknown().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().nullable().optional(),
  noteId: z.number().int().positive().nullable().optional(),
  bulletId: z.number().int().positive().nullable().optional(),
  skillId: z.number().int().positive().nullable().optional(),
  due: isoTimestamp.optional(), // optional backdating (bulk imports)
})

const bulkCardItemSchema = z.object({
  type: z.enum(CARD_FORMATS).optional(),
  content: z.unknown().optional(),
  tags: z.array(z.string()).optional(),
  source: z.string().nullable().optional(),
})

const bulkSchema = z.object({
  deckId: z.number().int().positive('deckId required'),
  items: z.array(bulkCardItemSchema).min(1, 'items required'),
})

/**
 * Most card ids one request may name, on the read and the destructive path alike. The read already
 * clamps its page to 500 rows, so a longer list could never be answered in full. The delete refuses
 * it instead of deleting a prefix, because a silent cut on a delete leaves cards standing that the
 * caller was told were gone.
 */
export const MAX_CARD_ID_LIST = 500

/** The `?ids=` list both paths take: positive integers, junk dropped, duplicates collapsed. */
function parseIdList(raw: string | null): number[] {
  const ids = (raw ?? '')
    .split(',')
    .map((v) => Number(v.trim()))
    .filter((v) => Number.isInteger(v) && v > 0)
  return [...new Set(ids)]
}

/** Over the ceiling is a refusal that names the ceiling, never a quiet cut of the list. */
function tooManyIds(): ApiError {
  return new ApiError(
    400,
    `ids takes at most ${MAX_CARD_ID_LIST} cards`,
    { limit: MAX_CARD_ID_LIST },
    'too_many_ids',
  )
}

/**
 * The list's cursor: the sort key of the last card a page returned, as `created_at|id`. The id breaks
 * ties between cards written in the same millisecond, so the next page continues after the last row
 * instead of counting rows past it (#2815). Plain text, not encoded: this handler is runtime-neutral
 * and has no Buffer.
 */
function encodeCursor(row: { createdAt: string; id: number }): string {
  return `${row.createdAt}|${row.id}`
}

function parseCursor(raw: string | null): { createdAt: string; id: number } | null {
  if (!raw) return null
  const at = raw.lastIndexOf('|')
  if (at <= 0) return null
  const createdAt = raw.slice(0, at)
  const id = Number(raw.slice(at + 1))
  if (!Number.isInteger(id) || id <= 0 || Number.isNaN(Date.parse(createdAt))) return null
  return { createdAt, id }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const deckId = url.searchParams.get('deckId')
  // ?ids=1,2,3 - the same list form the bulk delete below takes. A screen that holds card ids but
  // not the page of cards they came from (the palace builder's attached cards) can ask for exactly
  // those cards instead of showing an id in place of the card's own text.
  const ids = parseIdList(url.searchParams.get('ids'))
  if (ids.length > MAX_CARD_ID_LIST) throw tooManyIds()
  const tags = url.searchParams.get('tags') // comma-separated; card must contain all
  const state = url.searchParams.get('state') // 0 new | 1 learning | 2 review | 3 relearning
  // Text order (spec 10.40 LCL-001): `sort=text` orders by the card's own text under the
  // reader's collation; anything else keeps the newest-first list.
  const sortKey = url.searchParams.get('sort') === 'text' ? 'text' : 'created'
  const direction = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc'
  const locale = url.searchParams.get('locale') || 'en'
  // Clamp: a negative value is SQLite's "no limit" and NaN binds as NULL, either of
  // which bypassed the 500-row cap. Invalid (non-finite / negative) falls back to the default.
  const rawLimit = Number(url.searchParams.get('limit') ?? 200)
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 0 ? Math.min(Math.floor(rawLimit), 500) : 200
  const rawOffset = Number(url.searchParams.get('offset') ?? 0)
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0
  // A caller that names ids is asking for exactly those cards, so the list is the page. The read
  // used to pull `limit + offset` rows (200 by default) and then slice, so a named-id read of more
  // than 200 ids answered with the newest 200 of them and said nothing about the rest: the screen
  // that holds ids but not their page (the palace builder's attached cards) labelled the missing
  // ones with a stand-in. `limit` and `offset` page the ordinary filtered list, never a named one.
  const named = ids.length > 0
  // A cursor continues after the last row of the previous page (#2815). It names the same thing an
  // offset does, but a card written while the reader is paging shifts an offset and not a cursor, so
  // a cursor wins when a caller sends both. A named-id read is already the whole page.
  const cursor = named ? null : parseCursor(url.searchParams.get('cursor'))
  const pageOffset = named || cursor ? 0 : offset
  const pageLimit = named ? ids.length : limit

  // Whose cards this list may show (#7089). The capability says the caller may read content
  // somewhere, never which cards: a browse with no deck and no ids listed every workspace's cards,
  // front and back included, and the total under the list counted them. `inReadScope` is the tree's
  // read rule, the one the review queue takes as well: a null workspace is the install's own
  // content and matches, and a set workspace matches the install's rows plus the caller's. It sits
  // in `filters`, which the count and the page both build from, so the number and the rows cannot
  // disagree about what the list is.
  const filters: SQL[] = [inReadScope(cards.workspaceId, writeScope(principal).workspaceId)]
  if (deckId) filters.push(eq(cards.deckId, Number(deckId)))
  if (ids.length > 0) filters.push(inArray(cards.id, ids))
  if (state !== null && state !== '') filters.push(eq(cards.state, Number(state)))
  // Tag filtering happens in SQL, not after the limit: filtering the fetched page in memory
  // meant a tag search only ever looked at the newest `limit` cards, so a matching card older
  // than that page never came back, and the read pulled whole rows it then threw away.
  if (tags) {
    const wanted = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    for (const tag of wanted) {
      filters.push(
        sql`exists (select 1 from json_each(${cards.tags}) where json_each.value = ${tag})`,
      )
    }
  }

  // The whole filtered set's size, which is what lets a screen say how many of how many it shows. It
  // counts the filters without the cursor: a page's total is the list's total, not its remainder.
  const [countRow] = await db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(filters.length ? and(...filters) : undefined)
    .all()
  const total = Number(countRow?.n ?? 0)

  // The cursor narrows the read to the rows after the last one served, in the created order only: the
  // text order is computed in memory over the whole filtered set and pages by offset.
  if (cursor && sortKey === 'created') {
    filters.push(
      sql`(${cards.createdAt} < ${cursor.createdAt} OR (${cards.createdAt} = ${cursor.createdAt} AND ${cards.id} < ${cursor.id}))`,
    )
  }

  // A text order has to see the whole filtered set before it can page it, so it reads up to
  // the row guard's ceiling and says when it hit it; the created order keeps the small read.
  const readLimit =
    sortKey === 'text' ? rowLimit(MAX_ROW_LIMIT, MAX_ROW_LIMIT) : pageLimit + pageOffset
  let rows = await db
    .select()
    .from(cards)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(cards.createdAt))
    .limit(readLimit)

  const truncated = sortKey === 'text' && rows.length >= MAX_ROW_LIMIT

  if (sortKey === 'text') {
    const ordered = sortCardsByText(
      rows.map((row) => ({ row, id: row.id, text: cardPreviewText(row.type, row.content) ?? '' })),
      { locale, direction, primary: locale.toLowerCase().startsWith('ar') ? 'arabic' : 'latin' },
    )
    rows = ordered.slice(pageOffset, pageOffset + pageLimit).map((entry) => entry.row)
  } else {
    rows = rows.slice(pageOffset, pageOffset + pageLimit)
  }

  // Where the next page starts, or null when this page ends the list. The text order has none: it
  // pages by offset.
  const nextCursor =
    sortKey === 'created' && rows.length > 0 && pageOffset + rows.length < total
      ? encodeCursor(rows[rows.length - 1]!)
      : null

  return Response.json({
    cards: rows,
    sort: { key: sortKey, dir: direction },
    total,
    nextCursor,
    truncated,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, createCardSchema)
  const validated = validateCardContent(body.type, body.content)
  if (!validated.ok) {
    return Response.json({ error: 'invalid content', issues: validated.errors }, { status: 400 })
  }

  // The deck the body names has to be the caller's before anything is written (#2421). A card takes
  // its workspace from its deck, so an unchecked id filed the card in another workspace's deck and
  // labelled the card with that workspace - a cross-tenant write that looked legitimate in the
  // tenancy data. This is the same guard the bulk path below uses, so both paths answer
  // `deck_not_in_workspace` rather than one refusing and the other writing.
  requireDeckInCallerScope(body.deckId, principal)
  // The deck must exist before the insert. `cards.deck_id` does carry a foreign key
  // (schema.ts:258-260 references decks.id with onDelete cascade, and schema-ddl emits inline
  // references), so an unknown id is refused rather than written -- but it is the insert that
  // refuses it, and `withRoute` turns that into `{"error":"Internal error"}` with a 500
  // (lib/api.ts:263). Check here so the caller gets the same coded 404 as the bulk path below
  // instead of a server error.
  const deck = db
    .select({ id: decks.id, workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, body.deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')

  const [card] = await db
    .insert(cards)
    .values({
      deckId: body.deckId,
      workspaceId: deck.workspaceId,
      type: body.type,
      content: validated.data,
      tags: body.tags ?? [],
      source: body.source ?? null,
      noteId: body.noteId ?? null,
      bulletId: body.bulletId ?? null,
      skillId: body.skillId ?? null,
      due: body.due ?? new Date().toISOString(),
    })
    .returning()

  eventBus.emit('card.created', { deckId: body.deckId, count: 1 })

  // Wozniak lint against same-deck siblings (informational, never blocks)
  const siblings = await db
    .select()
    .from(cards)
    .where(and(eq(cards.deckId, body.deckId), sql`${cards.id} != ${card!.id}`))
    .limit(100)
  const lint: LintResult[] = lintCard(
    {
      id: card!.id,
      deckId: card!.deckId,
      type: card!.type,
      content: card!.content,
      source: card!.source,
      tags: card!.tags,
    },
    siblings,
  )

  return Response.json({ ok: true, card, lint }, { status: 201 })
})

/**
 * A foreign-key refusal from a bulk insert means the deck went away between the existence check
 * and the write. It is a refusal the caller can act on, never a 500 (#2215).
 */
export function deckRefusal(err: unknown): ApiError | null {
  const code = String((err as { code?: unknown })?.code ?? '')
  return code.includes('FOREIGNKEY')
    ? new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
    : null
}

/** Bulk create (paste import) — PUT /api/cards?bulk=1 with { deckId, items: [...] }. */
export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const url = new URL(req.url)
  if (url.searchParams.get('bulk') !== '1') {
    throw new ApiError(400, 'unsupported')
  }
  const body = await readJson(req, bulkSchema)
  // The deck the body names has to be the caller's before the transaction opens (#2421): a paste
  // into another workspace's deck wrote every item into that workspace, with the cards labelled
  // from the deck so nothing downstream looked wrong.
  requireDeckInCallerScope(body.deckId, principal)
  // The deck is checked before the transaction. `bulkSchema` only says the id is a positive
  // integer, so without this the first check is the insert's foreign key, which threw out of the
  // transaction and surfaced as `{"error":"Internal error"}` with a 500 (#2215).
  const deck = db
    .select({ id: decks.id, workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, body.deckId))
    .get()
  if (!deck) throw new ApiError(404, 'That deck does not exist', undefined, 'deck_not_found')
  const created: number[] = []
  const rejected: { index: number; issues: string[] }[] = []
  const due = new Date().toISOString()

  // One atomic paste-import: either every valid item lands or none does.
  try {
    withTransaction((tx) => {
      for (let i = 0; i < body.items.length; i++) {
        const item = body.items[i]!
        const validated = validateCardContent(item.type ?? 'basic', item.content)
        if (!validated.ok) {
          rejected.push({ index: i, issues: validated.errors })
          continue
        }
        const [card] = tx
          .insert(cards)
          .values({
            deckId: body.deckId,
            workspaceId: deck.workspaceId,
            type: item.type ?? 'basic',
            content: validated.data,
            tags: item.tags ?? [],
            source: item.source ?? 'paste',
            due,
          })
          .returning()
          .all()
        created.push(card!.id)
      }
    })
  } catch (err) {
    const refusal = deckRefusal(err)
    if (refusal) throw refusal
    throw err
  }

  // A paste where every item failed validation wrote nothing, so it must not answer 201: a caller
  // that checks only the status records a success for a write that never happened (#2215).
  if (created.length === 0 && rejected.length > 0) {
    return Response.json(
      { error: 'nothing was created', created: 0, cardIds: [], rejected },
      { status: 400 },
    )
  }

  if (created.length > 0) {
    eventBus.emit('card.created', { deckId: body.deckId, count: created.length })
  }

  return Response.json(
    { ok: true, created: created.length, cardIds: created, rejected },
    { status: 201 },
  )
})

/**
 * DELETE /api/cards?ids=1,2,3 — bulk delete used by the browser view.
 *
 * It does what the single-card delete does (CDK-105), per id: the note bullets that name these
 * cards stop naming them, and every row that goes leaves a deletion tombstone. Without the
 * tombstone a bulk-deleted card comes back through sync as a remote row (CDK-104 rule 3); without
 * the link clearing a bullet keeps printing a card that no longer exists.
 *
 * The answer counts the rows the delete produced, never the ids it was asked for. A selection held
 * on screen can name cards that are already gone, and answering with `ids.length` told that caller
 * it had removed rows it never touched, so the screen reported success over cards still there.
 * `deleted` stays a number for the readers that already take it; `requested`, `deletedIds` and
 * `missing` say which ids went and which named nothing.
 */
export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const ids = parseIdList(new URL(req.url).searchParams.get('ids'))
  if (ids.length === 0) throw new ApiError(400, 'ids required')
  if (ids.length > MAX_CARD_ID_LIST) throw tooManyIds()
  // The ids come from the query, so `content.delete` says nothing about these cards (#7855). Without
  // the scope predicate this deleted every card any workspace named by id, and the tombstones below
  // then carried those deletions to every synced device. An id in another workspace now matches no
  // row, so it lands in `missing` rather than being removed.
  const scope = writeScope(principal)
  // RETURNING is what makes the count honest and what the tombstone needs: the key is computed from
  // what the row was, and after the delete there is nothing left to read it from. The clear and the
  // delete share one transaction, so a failure leaves neither half done.
  const removed = withTransaction((tx) => {
    const rows = tx
      .delete(cards)
      .where(and(inArray(cards.id, ids), inCallerWorkspace(cards.workspaceId, scope.workspaceId)))
      .returning()
      .all()
    if (rows.length > 0)
      clearNoteBulletCardLinksForCards(
        tx,
        rows.map((row) => row.id),
      )
    return rows
  })
  const deletedIds = removed.map((row) => row.id)
  // The same key and the same helper the single-card delete uses. An id that matched no row leaves
  // no tombstone, because there is nothing to stop sync from resurrecting.
  for (const card of removed) {
    const nk = computeRecordNaturalKey('cards', {
      deck_id: card.deckId,
      source_key: card.sourceKey,
      type: card.type,
      content: JSON.stringify(card.content),
    })
    if (nk) recordDeletionTombstone('cards', nk)
  }
  const gone = new Set(deletedIds)
  return Response.json({
    ok: true,
    deleted: deletedIds.length,
    requested: ids.length,
    deletedIds,
    missing: ids.filter((id) => !gone.has(id)),
  })
})
