/**
 * Shared decks in groups (spec SOC-1201 to 1205). Pure rules: who may share and remove, the
 * snapshot with a safety check, a cap of 20 shares, aggregate-only study counts, comments off by
 * default, and update pushes with counts. Notes and review history are never part of a snapshot.
 */

export const MAX_SHARED_DECKS = 20
export const COMMENT_MAX = 500
export const PREVIOUS_VERSION_KEEP_MS = 30 * 86_400_000

export type GroupKind = 'guild' | 'course'
export type ShareRole = 'leader' | 'officer' | 'member' | 'teacher' | 'learner'

export interface ShareContext {
  kind: GroupKind
  role: ShareRole
  /** Course setting: may learners share decks. */
  learnerDecksAllowed?: boolean
}

export function mayShare(ctx: ShareContext): boolean {
  if (ctx.kind === 'guild')
    return ctx.role === 'leader' || ctx.role === 'officer' || ctx.role === 'member'
  if (ctx.role === 'teacher') return true
  return ctx.role === 'learner' && ctx.learnerDecksAllowed === true
}

/** Guild: officer or leader remove any. Course: teacher. Anyone removes their own. */
export function mayRemoveShare(ctx: ShareContext, isOwnShare: boolean): boolean {
  if (isOwnShare) return true
  if (ctx.kind === 'guild') return ctx.role === 'leader' || ctx.role === 'officer'
  return ctx.role === 'teacher'
}

export interface SourceCard {
  id: string
  front: string
  back: string
}

export interface SourceDeck {
  id: string
  ownerId: string
  cards: SourceCard[]
  /** Never copied to a snapshot. */
  notes?: string
  reviewHistory?: unknown
}

export interface Snapshot {
  deckId: string
  groupId: string
  version: number
  cards: SourceCard[]
  takenAt: number
}

export type ShareError =
  | { code: 'not_owner' }
  | { code: 'forbidden' }
  | { code: 'cap'; max: number }
  | { code: 'blocked_card'; cardId: string }

export interface ShareRecord {
  deckId: string
  groupId: string
  actor: string
  at: number
  action: 'share' | 'unshare' | 'update'
  /** Counts only, never card text. */
  counts?: { added: number; changed: number; removed: number }
}

export function shareDeck(
  deck: SourceDeck,
  actor: string,
  groupId: string,
  ctx: ShareContext,
  currentShareCount: number,
  filter: (t: string) => { isClean: boolean },
  now: number,
): { ok: true; snapshot: Snapshot; record: ShareRecord } | { ok: false; error: ShareError } {
  if (deck.ownerId !== actor) return { ok: false, error: { code: 'not_owner' } }
  if (!mayShare(ctx)) return { ok: false, error: { code: 'forbidden' } }
  if (currentShareCount >= MAX_SHARED_DECKS)
    return { ok: false, error: { code: 'cap', max: MAX_SHARED_DECKS } }
  for (const c of deck.cards) {
    if (!filter(c.front).isClean || !filter(c.back).isClean) {
      return { ok: false, error: { code: 'blocked_card', cardId: c.id } }
    }
  }
  return {
    ok: true,
    snapshot: {
      deckId: deck.id,
      groupId,
      version: 1,
      cards: deck.cards.map((c) => ({ id: c.id, front: c.front, back: c.back })),
      takenAt: now,
    },
    record: { deckId: deck.id, groupId, actor, at: now, action: 'share' },
  }
}

export function unshareNotice(): string {
  return 'Removing this deck hides it from new members. Members who already downloaded it keep their copy.'
}

// ── Updates ──────────────────────────────────────────────────────────────────

export interface UpdateCounts {
  added: number
  changed: number
  removed: number
}

export function diffSnapshot(prev: SourceCard[], next: SourceCard[]): UpdateCounts {
  const before = new Map(prev.map((c) => [c.id, c]))
  const nextIds = new Set(next.map((c) => c.id))
  let added = 0
  let changed = 0
  for (const c of next) {
    const p = before.get(c.id)
    if (!p) added++
    else if (p.front !== c.front || p.back !== c.back) changed++
  }
  const removed = prev.filter((c) => !nextIds.has(c.id)).length
  return { added, changed, removed }
}

/** Removing more than half the cards needs a second confirmation naming the count. */
export function needsSecondConfirm(prevCount: number, counts: UpdateCounts): boolean {
  return prevCount > 0 && counts.removed * 2 > prevCount
}

export function pushUpdate(
  snapshot: Snapshot,
  deck: SourceDeck,
  actor: string,
  filter: (t: string) => { isClean: boolean },
  confirmedLargeRemoval: boolean,
  now: number,
):
  | { ok: true; snapshot: Snapshot; counts: UpdateCounts; record: ShareRecord; notice: string }
  | { ok: false; error: ShareError | { code: 'confirm_required'; removed: number } } {
  if (deck.ownerId !== actor) return { ok: false, error: { code: 'not_owner' } }
  for (const c of deck.cards) {
    if (!filter(c.front).isClean || !filter(c.back).isClean) {
      return { ok: false, error: { code: 'blocked_card', cardId: c.id } }
    }
  }
  const counts = diffSnapshot(snapshot.cards, deck.cards)
  if (needsSecondConfirm(snapshot.cards.length, counts) && !confirmedLargeRemoval) {
    return { ok: false, error: { code: 'confirm_required', removed: counts.removed } }
  }
  return {
    ok: true,
    counts,
    snapshot: {
      ...snapshot,
      version: snapshot.version + 1,
      cards: deck.cards.map((c) => ({ id: c.id, front: c.front, back: c.back })),
      takenAt: now,
    },
    record: {
      deckId: deck.id,
      groupId: snapshot.groupId,
      actor,
      at: now,
      action: 'update',
      counts,
    },
    notice: `Deck updated: ${counts.added} added, ${counts.changed} changed, ${counts.removed} removed.`,
  }
}

/** A member's copy keeps progress. A removed card is archived, never deleted. */
export function applyUpdateToCopy<T extends { id: string; archived?: boolean }>(
  copy: T[],
  nextIds: ReadonlySet<string>,
): T[] {
  return copy.map((c) => (nextIds.has(c.id) ? { ...c, archived: false } : { ...c, archived: true }))
}

export function previousVersionKept(replacedAt: number, now: number): boolean {
  return now - replacedAt < PREVIOUS_VERSION_KEEP_MS
}

// ── Aggregate and comments ───────────────────────────────────────────────────

export interface GroupDeckAggregate {
  membersStudied: number
  totalReviews: number
}

export const AGGREGATE_KEYS = ['membersStudied', 'totalReviews'] as const

/** A count of copies and reviews, with no per-member figure. Zero is shown, not hidden. */
export function aggregate(copies: { reviews: number }[]): GroupDeckAggregate {
  const studied = copies.filter((c) => c.reviews > 0)
  return {
    membersStudied: studied.length,
    totalReviews: studied.reduce((n, c) => n + c.reviews, 0),
  }
}

export interface DeckComment {
  id: string
  cardId: string
  text: string
  removed: boolean
  reasonCode: string | null
}

export function postComment(
  commentsEnabled: boolean,
  snapshotCardIds: ReadonlySet<string>,
  input: { id: string; cardId: string; text: string },
  filter: (t: string) => { isClean: boolean },
):
  | { ok: true; comment: DeckComment }
  | { ok: false; error: 'off' | 'unknown_card' | 'empty' | 'too_long' | 'unsafe' } {
  if (!commentsEnabled) return { ok: false, error: 'off' }
  if (!snapshotCardIds.has(input.cardId)) return { ok: false, error: 'unknown_card' }
  if (input.text.trim() === '') return { ok: false, error: 'empty' }
  if ([...input.text].length > COMMENT_MAX) return { ok: false, error: 'too_long' }
  if (!filter(input.text).isClean) return { ok: false, error: 'unsafe' }
  return {
    ok: true,
    comment: {
      id: input.id,
      cardId: input.cardId,
      text: input.text,
      removed: false,
      reasonCode: null,
    },
  }
}

/** An officer removal leaves a placeholder with a reason code. */
export function removeComment(c: DeckComment, reasonCode: string): DeckComment {
  return { ...c, text: '', removed: true, reasonCode }
}

/** The comment count is shown to members only. */
export function commentCountVisible(isMember: boolean): boolean {
  return isMember
}

export const REMOVED_AUTHOR_LABEL = 'Removed author'

/** On account deletion the share stays and the label becomes a fixed removed-author label. */
export function authorLabel(authorExists: boolean, name: string): string {
  return authorExists ? name : REMOVED_AUTHOR_LABEL
}
