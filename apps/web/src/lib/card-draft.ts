/**
 * A card's unsaved draft in local storage (spec 10.105 CEU-001).
 *
 * The draft is the author's words, never scheduling state, keyed per card so two open cards never
 * share one. It is offered back with the time it was taken, because a draft from three minutes ago
 * and one from last month deserve different trust, and it is never applied over a card whose saved
 * state moved since the draft was taken: that case surfaces as a conflict, not a silent overwrite.
 */

export interface CardDraft<T = unknown> {
  /**
   * The saved card state the draft was taken from: its timestamp where the row has one, otherwise a
   * fingerprint of the saved content. A different value means the card moved (CEU-001.3).
   */
  baseUpdatedAt: string | null
  /** When the draft was written, ISO. */
  takenAt: string
  content: T
}

export interface DraftStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** A draft older than this is not offered back: local storage is not an archive. */
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export const draftKey = (cardId: number | 'new', deckId?: number) =>
  cardId === 'new' ? `lh.cardDraft.new.${deckId ?? 0}` : `lh.cardDraft.card.${cardId}`

export function saveDraft<T>(
  storage: DraftStorage,
  key: string,
  content: T,
  baseUpdatedAt: string | null,
  now: Date = new Date(),
): void {
  const draft: CardDraft<T> = { baseUpdatedAt, takenAt: now.toISOString(), content }
  storage.setItem(key, JSON.stringify(draft))
}

export function readDraft<T>(storage: DraftStorage, key: string): CardDraft<T> | null {
  const raw = storage.getItem(key)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as CardDraft<T>
    if (typeof parsed?.takenAt !== 'string') return null
    return parsed
  } catch {
    return null
  }
}

export function clearDraft(storage: DraftStorage, key: string): void {
  storage.removeItem(key)
}

export function isDraftExpired(draft: CardDraft, now: Date = new Date()): boolean {
  const taken = Date.parse(draft.takenAt)
  if (Number.isNaN(taken)) return true
  return now.getTime() - taken > DRAFT_MAX_AGE_MS
}

/**
 * What returning to the editor should offer: nothing, a restore, or a conflict when the card's saved
 * state moved since the draft was taken (CEU-001.3). An expired draft is dropped on the spot.
 */
export type DraftOffer = 'none' | 'restore' | 'conflict'

export function draftOffer(
  storage: DraftStorage,
  key: string,
  savedUpdatedAt: string | null,
  now: Date = new Date(),
): { offer: DraftOffer; draft: CardDraft | null } {
  const draft = readDraft(storage, key)
  if (!draft) return { offer: 'none', draft: null }
  if (isDraftExpired(draft, now)) {
    clearDraft(storage, key)
    return { offer: 'none', draft: null }
  }
  const moved = (draft.baseUpdatedAt ?? null) !== (savedUpdatedAt ?? null)
  return { offer: moved ? 'conflict' : 'restore', draft }
}
