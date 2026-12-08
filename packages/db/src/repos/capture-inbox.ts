/**
 * Capture inbox triage (ITG-002 accept, ITG-004 defer, ITG-005 discard).
 *
 * Works on the existing synced `quick_captures` table; migration 057 added the triage columns.
 * `triage_state`: 0 new, 1 accepted, 2 deferred, 3 discarded.
 *
 * Compatibility with repos/power-tools.ts (which is not edited): that file writes only `processed`
 * (createQuickCapture inserts processed = false, markQuickCaptureProcessed sets it alone) and lists with
 * `processed = false`. Every transition here writes `processed` in the same UPDATE as `triage_state`:
 * true for states 1, 2 and 3, false for state 0. So the legacy HUD list shows exactly the state 0 rows.
 * A legacy `processed = true` on a state 0 row is read here as accepted (state 1, no destination) and is
 * not written back. A legacy `processed = false` on a triaged row leaves `triage_state` alone: the inbox
 * state is the source of truth for the inbox page.
 *
 * Every mutation is one transaction. A failed step leaves the capture untouched and returns the reason
 * (`{ ok: false, status, error }`) instead of throwing, so the HTTP layer only maps it.
 */
import { clearedTodayCount } from '@learning-hub/core/capture/inbox-empty'
import { desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, quickCaptures } from '../schema'
import { captureViewerWhere, type CaptureViewer } from './capture-viewer'
import { withTransaction } from '../transaction'
import { createNote } from './notes'

export type CaptureState = 'new' | 'accepted' | 'deferred' | 'discarded'

const STATE_NUMBER: Record<CaptureState, number> = {
  new: 0,
  accepted: 1,
  deferred: 2,
  discarded: 3,
}
const STATE_NAME: CaptureState[] = ['new', 'accepted', 'deferred', 'discarded']

/** Longest deferral the spec allows (ITG-004 rule 3). */
export const MAX_DEFER_DAYS = 30

type CaptureRow = typeof quickCaptures.$inferSelect

export interface InboxItem {
  id: number
  text: string
  sourceUrl: string | null
  sourceTitle: string | null
  tags: string[]
  /** Capture organize: the slash path the item is filed under, null while unfiled. A mailed item that came in on an alias carries the alias destination's deck name here (WFD-007 rule 2). */
  folder: string | null
  createdAt: string
  /** Effective state: a deferred item whose date has come reads as `new`. */
  state: CaptureState
  deferredUntil: string | null
  acceptedAt: string | null
  acceptedRef: string | null
  discardedAt: string | null
  /** CAP-27: clipped from a private window. The inbox badges it and an export leaves it out by default. */
  privateContext: boolean
  /** CAP-35: where it came from, null for an item stored before migration 641. */
  provenance: {
    surface: string
    sourceApp: string | null
    senderAddress: string | null
    capturedAt: string
  } | null
  /**
   * What the page lost when it became this item's text (CNV-001, CNV-007). Null for a capture typed
   * by hand and for every row stored before migration 619: nothing was converted, so nothing is
   * reported. `losses` is per kind, never one global number.
   */
  conversion: {
    state: string
    losses: Record<string, number>
    sourceChars: number
    textChars: number
  } | null
}

export type InboxResult =
  { ok: true; item: InboxItem } | { ok: false; status: number; error: string }

const NOT_FOUND: InboxResult = { ok: false, status: 404, error: 'No capture with that id.' }
const fail = (status: number, error: string): InboxResult => ({ ok: false, status, error })

/** Today as YYYY-MM-DD in UTC; callers pass their own local date to honor their timezone. */
export function utcToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10)
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** The state a row presents today: legacy `processed` and a due deferral are folded in on read, never written. */
function effectiveState(row: CaptureRow, today: string): number {
  const s = row.triageState ?? 0
  if (s === 0 && row.processed) return 1
  if (s === 2 && row.deferredUntil !== null && row.deferredUntil <= today) return 0
  return s
}

function toItem(row: CaptureRow, today: string): InboxItem {
  return {
    id: row.id,
    text: row.text,
    sourceUrl: row.sourceUrl,
    sourceTitle: row.sourceTitle,
    tags: row.tags ?? [],
    folder: row.folder ?? null,
    createdAt: row.createdAt,
    state: STATE_NAME[effectiveState(row, today)] ?? 'new',
    deferredUntil: row.triageState === 2 ? row.deferredUntil : null,
    acceptedAt: row.acceptedAt,
    acceptedRef: row.acceptedRef,
    discardedAt: row.discardedAt,
    privateContext: row.privateContext === true,
    provenance:
      row.surface === null || row.surface === undefined
        ? null
        : {
            surface: row.surface,
            sourceApp: row.sourceApp ?? null,
            senderAddress: row.senderAddress ?? null,
            capturedAt: row.capturedAt ?? row.createdAt,
          },
    conversion:
      row.conversionState === null || row.conversionState === undefined
        ? null
        : {
            state: row.conversionState,
            losses: row.conversionLoss ?? {},
            sourceChars: row.sourceChars ?? 0,
            textChars: row.textChars ?? 0,
          },
  }
}

/**
 * Captures newest first. With `state` only that state is returned; without it, everything except
 * discarded items (unless `includeDiscarded`). A deferred item whose date is today or earlier is `new`.
 */
export function listInbox(
  viewer: CaptureViewer,
  opts: {
    state?: CaptureState
    includeDiscarded?: boolean
    today?: string
    limit?: number
    db?: LearningHubDB
  } = {},
): InboxItem[] {
  const db = opts.db ?? getDb()
  const today = opts.today ?? utcToday()
  const limit = Math.min(Math.max(opts.limit ?? 200, 1), 500)
  const rows = db
    .select()
    .from(quickCaptures)
    .where(captureViewerWhere(viewer))
    .orderBy(desc(quickCaptures.createdAt), desc(quickCaptures.id))
    .all()
  const items: InboxItem[] = []
  for (const row of rows) {
    const eff = effectiveState(row, today)
    if (opts.state !== undefined) {
      if (eff !== STATE_NUMBER[opts.state]) continue
    } else if (eff === 3 && !opts.includeDiscarded) continue
    items.push(toItem(row, today))
    if (items.length >= limit) break
  }
  return items
}

/**
 * ITG-007 rule 1: how much is waiting in each state, and how much was cleared today. Counts every row
 * rather than the page the list returns, because an empty inbox's sentence has to be about the whole
 * inbox. `today` is the caller's own date; `clearedToday` compares the date part of the ISO stamps,
 * so a capture cleared just before midnight UTC by a reader in Cairo counts on their day only if the
 * stamp's date matches — a one-day boundary the UI reads, not a stored fact.
 */
export interface InboxCounts {
  new: number
  accepted: number
  deferred: number
  discarded: number
  clearedToday: number
}

export function inboxCounts(
  viewer: CaptureViewer,
  opts: { today?: string; tz?: string; db?: LearningHubDB } = {},
): InboxCounts {
  const db = opts.db ?? getDb()
  const today = opts.today ?? utcToday()
  const tz = opts.tz ?? 'UTC'
  const counts: InboxCounts = { new: 0, accepted: 0, deferred: 0, discarded: 0, clearedToday: 0 }
  const cleared: string[] = []
  for (const row of db.select().from(quickCaptures).where(captureViewerWhere(viewer)).all()) {
    const eff = effectiveState(row, today)
    const name = STATE_NAME[eff] ?? 'new'
    counts[name] += 1
    const stamp = row.acceptedAt ?? row.discardedAt
    if (stamp) cleared.push(String(stamp))
  }
  // The reader's own day, not the UTC date part: 00:30 in Cairo is 22:30 UTC the day before.
  counts.clearedToday = clearedTodayCount(cleared, today, tz)
  return counts
}

export type AcceptInput =
  | { destination: 'note'; title?: string }
  | { destination: 'card'; deckId: number; front: string; back: string }

/**
 * Accept a capture into a note or a card, and stamp the capture, in one transaction. 409 when it was
 * already accepted or is discarded; 400 for an empty front or back; 404 for an unknown deck.
 */
export function acceptCapture(
  id: number,
  input: AcceptInput,
  opts: { today?: string; now?: Date; db?: LearningHubDB } = {},
): InboxResult {
  const today = opts.today ?? utcToday()
  const nowIso = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx): InboxResult => {
    const row = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
    if (!row) return NOT_FOUND
    const state = effectiveState(row, today)
    if (state === 1) return fail(409, 'This capture was already accepted.')
    if (state === 3) return fail(409, 'Restore this capture before accepting it.')

    let ref: string
    if (input.destination === 'note') {
      const typed = input.title?.trim()
      const firstLine =
        row.text
          .split(/\r?\n/)
          .find((l) => l.trim() !== '')
          ?.trim() ?? ''
      const title = (typed || firstLine || 'Untitled capture').slice(0, 120)
      const { note } = createNote(
        { workspaceId: null },
        { title, content: row.text, status: 'inbox' },
        { db: tx as unknown as LearningHubDB },
      )
      ref = `note:${note.id}`
    } else {
      const front = input.front.trim()
      const back = input.back.trim()
      if (!front || !back) return fail(400, 'Front and back are required.')
      const deck = tx
        .select({ id: decks.id, workspaceId: decks.workspaceId })
        .from(decks)
        .where(eq(decks.id, input.deckId))
        .get()
      if (!deck) return fail(404, 'No deck with that id.')
      const sourceKey = `capture:${id}`
      const existing = tx
        .select({ id: cards.id })
        .from(cards)
        .where(eq(cards.sourceKey, sourceKey))
        .get()
      if (existing) return fail(409, 'A card already exists for this capture.')
      const [card] = tx
        .insert(cards)
        .values({
          deckId: input.deckId,
          workspaceId: deck.workspaceId,
          type: 'basic',
          content: { basic: { front, back } },
          due: nowIso,
          source: 'capture',
          sourceKey,
        })
        .returning()
        .all()
      ref = `card:${card!.id}`
    }

    tx.update(quickCaptures)
      .set({
        triageState: 1,
        processed: true,
        acceptedAt: nowIso,
        acceptedRef: ref,
        deferredUntil: null,
      })
      .where(eq(quickCaptures.id, id))
      .run()
    const updated = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!
    return { ok: true, item: toItem(updated, today) }
  }, opts.db)
}

/** Defer to a later local date: after today and at most 30 days ahead; a second deferral replaces the first. */
export function deferCapture(
  id: number,
  date: string,
  opts: { today?: string; db?: LearningHubDB } = {},
): InboxResult {
  const today = opts.today ?? utcToday()
  if (!isCalendarDate(today)) return fail(400, 'Today must be a date like 2026-12-01.')
  if (!isCalendarDate(date) || date <= today || date > addDays(today, MAX_DEFER_DAYS)) {
    return fail(400, `Pick a date after today and within ${MAX_DEFER_DAYS} days.`)
  }
  return withTransaction((tx): InboxResult => {
    const row = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
    if (!row) return NOT_FOUND
    const state = effectiveState(row, today)
    if (state === 1 || state === 3)
      return fail(409, 'Only new or deferred captures can be deferred.')
    tx.update(quickCaptures)
      .set({ triageState: 2, processed: true, deferredUntil: date })
      .where(eq(quickCaptures.id, id))
      .run()
    const updated = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!
    return { ok: true, item: toItem(updated, today) }
  }, opts.db)
}

/** Hide a capture. Discarding an already discarded one is a no-op that returns it. Rows are kept (no purge yet). */
export function discardCapture(
  id: number,
  opts: { today?: string; now?: Date; db?: LearningHubDB } = {},
): InboxResult {
  const today = opts.today ?? utcToday()
  const nowIso = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx): InboxResult => {
    const row = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
    if (!row) return NOT_FOUND
    const state = effectiveState(row, today)
    if (state === 3) return { ok: true, item: toItem(row, today) }
    if (state === 1) return fail(409, 'An accepted capture cannot be discarded.')
    tx.update(quickCaptures)
      .set({ triageState: 3, processed: true, discardedAt: nowIso, deferredUntil: null })
      .where(eq(quickCaptures.id, id))
      .run()
    const updated = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!
    return { ok: true, item: toItem(updated, today) }
  }, opts.db)
}

/** Bring a discarded capture back as new. */
export function restoreCapture(
  id: number,
  opts: { today?: string; db?: LearningHubDB } = {},
): InboxResult {
  const today = opts.today ?? utcToday()
  return withTransaction((tx): InboxResult => {
    const row = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
    if (!row) return NOT_FOUND
    if (effectiveState(row, today) !== 3)
      return fail(409, 'Only discarded captures can be restored.')
    tx.update(quickCaptures)
      .set({ triageState: 0, processed: false, discardedAt: null })
      .where(eq(quickCaptures.id, id))
      .run()
    const updated = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()!
    return { ok: true, item: toItem(updated, today) }
  }, opts.db)
}
