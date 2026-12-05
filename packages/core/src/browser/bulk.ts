/**
 * Bulk actions on a card-browser selection (spec 10.17 CBR-003).
 *
 * The problem this solves is the one a learner hits by hand today: to suspend forty cards they open
 * each card, press suspend, and go back. Doing it in a loop in the UI is worse than useless, because
 * the count they are told ("40 cards") is not the count that changed - a card already suspended is
 * not a change, and a card whose deck already matches does not move.
 *
 * So every action is planned before anything is written. The plan is the same object the preview
 * shows and the writer executes, which is what makes the confirmation's number true: it is counted
 * from the rows, not from the selection size (rule 2). The plan also carries the before state of
 * every row it touches, which is the undo record (rule 6), and nothing here writes: the database
 * layer executes the plan in one transaction (rule 5).
 *
 * Delete is deliberately not undoable (rule 7): a card's review history leaves with it, so recovery
 * is the backup, and the screen has to say that rather than offering an undo that cannot exist.
 */
import { normalizeForSearch } from '../i18n/normalize'

export const CARD_BULK_ACTIONS = [
  'suspend',
  'unsuspend',
  'bury',
  'move-deck',
  'add-tags',
  'remove-tags',
  'delete',
] as const
export type CardBulkAction = (typeof CARD_BULK_ACTIONS)[number]

/** Cards one request may name when the selection is explicit ids rather than a filter. */
export const MAX_BULK_CARDS = 2_000
/** Tags one action may add or remove at once. */
export const MAX_BULK_TAGS = 20
/** Longest stored tag, matching the tag writers elsewhere in the app. */
export const MAX_TAG_LENGTH = 40

/**
 * The word a delete asks the learner to type (rule 4, and the Arabic/RTL note: the word is the
 * action's name in the reader's language, never an English word shown to an Arabic reader).
 *
 * It lives here, next to the check that compares it, so the screen and the server cannot drift: the
 * screen renders this constant through its own layout, and the server compares against the same one.
 */
export const CONFIRM_WORDS = { en: 'delete', ar: 'حذف' } as const
export type ConfirmLocale = keyof typeof CONFIRM_WORDS

/** What a card carries that these actions can change. The undo record stores exactly this. */
export interface BulkCardState {
  deckId: number
  tags: string[]
  suspended: boolean
  buryUntil: string | null
}

export interface BulkCardRow extends BulkCardState {
  id: number
  /** ISO time of the last review, or null for a card never reviewed (CBR-003 rule 6). */
  lastReview: string | null
}

export type CardBulkRequest =
  | { action: 'suspend' }
  | { action: 'unsuspend' }
  | { action: 'bury'; until: string }
  | { action: 'move-deck'; deckId: number }
  | { action: 'add-tags'; tags: string[] }
  | { action: 'remove-tags'; tags: string[] }
  | { action: 'delete' }

/** One row the action changes, with both sides so the undo can be checked before it is played back. */
export interface BulkChange {
  id: number
  before: BulkCardState
  after: BulkCardState
}

export type BulkSkipReason = 'past-date' | 'invalid-tag' | 'missing'

export interface BulkPlan {
  action: CardBulkAction
  changed: BulkChange[]
  /** Rows the action leaves exactly as they are. Reported so the count can subtract them. */
  unchanged: number[]
  /** Ids the caller asked for that the read did not return. */
  missing: number[]
  skipped: { id: number; reason: BulkSkipReason }[]
}

export interface BulkPreview {
  action: CardBulkAction
  /** Rows the action was resolved against: the query total, not the page (rule 3). */
  total: number
  willChange: number
  unchanged: number
  skipped: number
  missing: number
  /** Catalog key for the one line that states the action's effect on scheduling (rule 1). */
  effect: string
  undoable: boolean
  needsTypedConfirm: boolean
  /** True when the caller's read hit its ceiling, so `total` is a floor and the screen must say so. */
  totalIsFloor: boolean
}

/** The undo record: what the action was, when it ran, and the before state of every card it touched. */
export interface BulkUndoRecord {
  action: CardBulkAction
  /** ISO time the action committed; a card reviewed after this is no longer restorable (rule 6). */
  at: string
  cards: BulkChange[]
}

export type UndoRefusal = 'not-undoable' | 'reviewed-since' | 'nothing-to-undo' | 'invalid-time'
export type UndoSkipReason = 'changed-since' | 'missing' | 'illegal-delta'

export interface UndoPlan {
  refused: UndoRefusal | null
  /** Cards whose before state can be written back. */
  restore: BulkChange[]
  skipped: { id: number; reason: UndoSkipReason }[]
  /** Ids of the cards reviewed since the action, which is the reason a whole undo is refused. */
  reviewedSince: number[]
}

/** True when this action can be undone from the browser at all (rule 7). */
export function isUndoable(action: CardBulkAction): boolean {
  return action !== 'delete'
}

/** Delete is the only action that needs a typed confirmation (rule 4). */
export function needsTypedConfirm(action: CardBulkAction): boolean {
  return action === 'delete'
}

/**
 * The catalog key for an action's one-line effect on scheduling (rule 1). The line itself lives in
 * the message catalog, in both languages; this is the key so the screen never invents its own copy.
 */
export function effectKey(action: CardBulkAction): string {
  return `cards.bulk.effect.${action}`
}

/** True when the typed word matches the action's word in that language (case and spacing ignored). */
export function confirmMatches(typed: string, locale: ConfirmLocale = 'en'): boolean {
  return normalizeForSearch(typed) === normalizeForSearch(CONFIRM_WORDS[locale])
}

/**
 * Tags as they will be stored: trimmed, without a leading `#`, without the same tag twice. A tag
 * that is empty after trimming or longer than the cap is refused, not silently dropped: the caller
 * reports it instead of running an action that did half of what the learner asked.
 */
export function cleanBulkTags(raw: readonly string[]): {
  tags: string[]
  rejected: string[]
} {
  const tags: string[] = []
  const rejected: string[] = []
  const seen = new Set<string>()
  for (const value of raw) {
    const tag = value.trim().replace(/^#+/, '').trim()
    if (!tag || tag.length > MAX_TAG_LENGTH) {
      rejected.push(value)
      continue
    }
    const key = normalizeForSearch(tag)
    if (seen.has(key)) continue
    seen.add(key)
    tags.push(tag)
  }
  return { tags, rejected }
}

/**
 * A semantic problem with the request itself, before any row is read. The route validates the shape
 * with zod; this is the part that depends on the clock or on the tag rules.
 */
export function requestProblem(request: CardBulkRequest, now = new Date()): string | null {
  if (request.action === 'bury') {
    const until = Date.parse(request.until)
    if (Number.isNaN(until)) return 'bury date'
    if (until <= now.getTime()) return 'bury date is in the past'
    return null
  }
  if (request.action === 'move-deck' && !(request.deckId > 0)) return 'deck'
  if (request.action === 'add-tags' || request.action === 'remove-tags') {
    const { tags, rejected } = cleanBulkTags(request.tags)
    if (rejected.length > 0) return 'tag'
    if (tags.length === 0) return 'tag'
    if (tags.length > MAX_BULK_TAGS) return 'too many tags'
  }
  return null
}

function stateOf(row: BulkCardRow): BulkCardState {
  return {
    deckId: row.deckId,
    tags: [...row.tags],
    suspended: row.suspended,
    buryUntil: row.buryUntil,
  }
}

function sameState(a: BulkCardState, b: BulkCardState): boolean {
  return (
    a.deckId === b.deckId &&
    a.suspended === b.suspended &&
    a.buryUntil === b.buryUntil &&
    a.tags.length === b.tags.length &&
    a.tags.every((tag, i) => tag === b.tags[i])
  )
}

function addTags(current: readonly string[], add: readonly string[]): string[] {
  const out = [...current]
  const seen = new Set(current.map((tag) => normalizeForSearch(tag)))
  for (const tag of add) {
    const key = normalizeForSearch(tag)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  return out
}

function removeTags(current: readonly string[], remove: readonly string[]): string[] {
  const drop = new Set(remove.map((tag) => normalizeForSearch(tag)))
  return current.filter((tag) => !drop.has(normalizeForSearch(tag)))
}

/**
 * Plans the action over the rows the caller resolved. Nothing is written; the returned plan is what
 * the preview counts and what the writer executes.
 *
 * `rows` are the current rows as read in the same transaction that will write, so `before` is the
 * real before state and not a page the learner was looking at a minute ago.
 */
export function planBulk(
  request: CardBulkRequest,
  rows: readonly BulkCardRow[],
  now = new Date(),
): BulkPlan {
  const changed: BulkChange[] = []
  const unchanged: number[] = []
  const skipped: { id: number; reason: BulkSkipReason }[] = []
  const requested = cleanBulkTags(
    request.action === 'add-tags' || request.action === 'remove-tags' ? request.tags : [],
  )

  for (const row of rows) {
    const before = stateOf(row)
    let after: BulkCardState | null = null

    switch (request.action) {
      case 'suspend':
        after = { ...before, suspended: true }
        break
      case 'unsuspend':
        after = { ...before, suspended: false }
        break
      case 'bury': {
        const until = Date.parse(request.until)
        if (Number.isNaN(until) || until <= now.getTime()) {
          skipped.push({ id: row.id, reason: 'past-date' })
          continue
        }
        // A bury that ends before the current one is not a change worth writing: the card stays
        // out of the queue for the longer of the two, so the action would move the date backwards.
        if (before.buryUntil && Date.parse(before.buryUntil) >= until) {
          unchanged.push(row.id)
          continue
        }
        after = { ...before, buryUntil: new Date(until).toISOString() }
        break
      }
      case 'move-deck':
        after = { ...before, deckId: request.deckId }
        break
      case 'add-tags':
        if (requested.rejected.length > 0) {
          skipped.push({ id: row.id, reason: 'invalid-tag' })
          continue
        }
        after = { ...before, tags: addTags(before.tags, requested.tags) }
        break
      case 'remove-tags':
        if (requested.rejected.length > 0) {
          skipped.push({ id: row.id, reason: 'invalid-tag' })
          continue
        }
        after = { ...before, tags: removeTags(before.tags, requested.tags) }
        break
      case 'delete':
        // The after state is empty on purpose: the row will not exist. The plan still carries the
        // before state, because the audit record names what left.
        after = { ...before }
        break
    }

    // A delete always changes the row: its after state is the before state on purpose (the row will
    // not exist), so it can never be compared into "unchanged".
    if (request.action !== 'delete' && sameState(before, after)) {
      unchanged.push(row.id)
      continue
    }
    changed.push({ id: row.id, before, after })
  }

  return { action: request.action, changed, unchanged, missing: [], skipped }
}

/** Marks ids the read did not return, so the preview can report them instead of quietly dropping them. */
export function withMissing(plan: BulkPlan, requested: readonly number[]): BulkPlan {
  const seen = new Set([
    ...plan.changed.map((c) => c.id),
    ...plan.unchanged,
    ...plan.skipped.map((s) => s.id),
  ])
  const missing = requested.filter((id) => !seen.has(id))
  return { ...plan, missing }
}

/**
 * The numbers the confirmation shows (rule 2: the confirmation names the count, not "the selected
 * items"). `totalIsFloor` is carried through so a screen cannot present a truncated read as a total.
 */
export function previewOf(
  plan: BulkPlan,
  opts: { total: number; totalIsFloor?: boolean },
): BulkPreview {
  return {
    action: plan.action,
    total: opts.total,
    willChange: plan.changed.length,
    unchanged: plan.unchanged.length,
    skipped: plan.skipped.length,
    missing: plan.missing.length,
    effect: effectKey(plan.action),
    undoable: isUndoable(plan.action),
    needsTypedConfirm: needsTypedConfirm(plan.action),
    totalIsFloor: opts.totalIsFloor === true,
  }
}

function stateKey(state: BulkCardState): string {
  return `${state.deckId}/${state.suspended ? 1 : 0}/${state.buryUntil ?? ''}/${state.tags.join(',')}`
}

/** FNV-1a over the preview's own text, so a fingerprint is short enough to travel in a request. */
function shortHash(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * What the preview promised, in one short string: the action, the query, and the before state of
 * every row it would touch.
 *
 * An apply carries this back. If it no longer matches, the rows changed between the count the
 * learner read and the write they confirmed, so the action is refused and re-previewed instead of
 * quietly changing a different number of cards than the confirmation said (CBR-003 rule 2).
 */
export function previewFingerprint(plan: BulkPlan, query: string): string {
  const parts = [plan.action, query]
  for (const change of [...plan.changed].sort((a, b) => a.id - b.id))
    parts.push(`${change.id}:${stateKey(change.before)}`)
  parts.push(`unchanged:${[...plan.unchanged].sort((a, b) => a - b).join(',')}`)
  parts.push(`missing:${[...plan.missing].sort((a, b) => a - b).join(',')}`)
  return shortHash(parts.join('|'))
}

/** The record an applied action returns, and the only thing an undo needs. */
export function undoRecordOf(plan: BulkPlan, at: Date): BulkUndoRecord {
  return { action: plan.action, at: at.toISOString(), cards: plan.changed }
}

/**
 * The one state field each action is allowed to change, and therefore the only field its undo may
 * put back. A record that claims an action changed anything else is not a record of that action.
 */
function undoableField(action: CardBulkAction): keyof BulkCardState | null {
  switch (action) {
    case 'suspend':
    case 'unsuspend':
      return 'suspended'
    case 'bury':
      return 'buryUntil'
    case 'move-deck':
      return 'deckId'
    case 'add-tags':
    case 'remove-tags':
      return 'tags'
    default:
      return null
  }
}

/**
 * True when `before` and `after` differ only in the field the action owns.
 *
 * Safe by construction: `planBulk` builds every change as a spread of the before state with one
 * field replaced, so no record it produces can trip this. What it stops is a hand-written record
 * that uses one action's name to rewrite a field that action never touches - a move-deck undo that
 * also clears `suspended`, a suspend undo that also moves the card to another deck.
 */
function onlyOwnedFieldChanges(
  action: CardBulkAction,
  before: BulkCardState,
  after: BulkCardState,
): boolean {
  const owned = undoableField(action)
  if (!owned) return false
  return sameState({ ...before, [owned]: after[owned] }, after)
}

/**
 * Decides whether an undo may run, and what it would write back (rule 6).
 *
 * The whole undo is refused when any affected card has been reviewed since the action: a card that
 * was just reviewed has new scheduling state, and restoring the before state would quietly discard
 * that review. Refusing the whole undo, with the ids that caused it, is the honest outcome - a
 * partial undo that leaves half the batch changed is the "plausible but wrong" result this module
 * exists to avoid.
 *
 * A card that changed in some other way (a tag edited elsewhere, moved to another deck) is skipped
 * rather than clobbered, and reported.
 *
 * The record arrives from the client, so its two load-bearing fields are checked before anything is
 * written. `at` is the clock the reviewed-since guard is measured against, and a record dated in the
 * future would make that guard never fire, so an unreadable or future time refuses the whole undo
 * rather than being clamped. Each card's delta is then checked against the action that names it, so
 * a record cannot borrow one action's name to write a field that action does not own.
 */
export function planUndo(
  record: BulkUndoRecord,
  current: readonly BulkCardRow[],
  now = new Date(),
): UndoPlan {
  if (!isUndoable(record.action))
    return { refused: 'not-undoable', restore: [], skipped: [], reviewedSince: [] }
  if (record.cards.length === 0)
    return { refused: 'nothing-to-undo', restore: [], skipped: [], reviewedSince: [] }

  const at = Date.parse(record.at)
  if (!Number.isFinite(at) || at > now.getTime())
    return { refused: 'invalid-time', restore: [], skipped: [], reviewedSince: [] }

  const byId = new Map(current.map((row) => [row.id, row]))
  const reviewedSince = record.cards
    .filter((card) => {
      const row = byId.get(card.id)
      return row?.lastReview ? Date.parse(row.lastReview) > Date.parse(record.at) : false
    })
    .map((card) => card.id)

  if (reviewedSince.length > 0)
    return { refused: 'reviewed-since', restore: [], skipped: [], reviewedSince }

  const restore: BulkChange[] = []
  const skipped: { id: number; reason: UndoSkipReason }[] = []
  for (const card of record.cards) {
    const row = byId.get(card.id)
    if (!row) {
      skipped.push({ id: card.id, reason: 'missing' })
      continue
    }
    if (!sameState(stateOf(row), card.after)) {
      skipped.push({ id: card.id, reason: 'changed-since' })
      continue
    }
    if (!onlyOwnedFieldChanges(record.action, card.before, card.after)) {
      skipped.push({ id: card.id, reason: 'illegal-delta' })
      continue
    }
    restore.push({ id: card.id, before: card.after, after: card.before })
  }
  return { refused: null, restore, skipped, reviewedSince: [] }
}
