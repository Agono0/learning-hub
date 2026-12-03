/**
 * A card's unsaved draft (spec 10.105 CEU-001): a reload loses nothing, a stale draft never
 * overwrites newer saved state, saving or discarding clears it, and an old draft expires quietly.
 */
import { describe, expect, it } from 'vitest'
import {
  DRAFT_MAX_AGE_MS,
  clearDraft,
  draftKey,
  draftOffer,
  readDraft,
  saveDraft,
  type DraftStorage,
} from '../src/lib/card-draft'

const fakeStorage = (): DraftStorage & { map: Map<string, string> } => {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

const base = new Date('2026-12-01T18:00:00.000Z')

describe('draft keys', () => {
  it('keys each card separately, and a new card by deck (CEU-001.1)', () => {
    expect(draftKey(7)).toBe('lh.cardDraft.card.7')
    expect(draftKey(8)).not.toBe(draftKey(7))
    expect(draftKey('new', 3)).toBe('lh.cardDraft.new.3')
  })
})

describe('draftOffer', () => {
  it('offers the draft back with the time it was taken (CEU-001.2)', () => {
    const storage = fakeStorage()
    const key = draftKey(7)
    saveDraft(storage, key, { front: 'q', back: 'a' }, '2026-12-01T17:00:00.000Z', base)
    const { offer, draft } = draftOffer(storage, key, '2026-12-01T17:00:00.000Z', base)
    expect(offer).toBe('restore')
    expect(draft?.takenAt).toBe(base.toISOString())
    expect(readDraft<{ front: string }>(storage, key)?.content.front).toBe('q')
  })

  it('surfaces a conflict when the saved card moved since the draft (CEU-001.3)', () => {
    const storage = fakeStorage()
    const key = draftKey(7)
    saveDraft(storage, key, { front: 'mine' }, '2026-12-01T17:00:00.000Z', base)
    expect(draftOffer(storage, key, '2026-12-01T17:30:00.000Z', base).offer).toBe('conflict')
  })

  it('offers nothing once the draft is saved or discarded (CEU-001.4)', () => {
    const storage = fakeStorage()
    const key = draftKey(7)
    saveDraft(storage, key, { front: 'q' }, null, base)
    clearDraft(storage, key)
    expect(draftOffer(storage, key, null, base)).toEqual({ offer: 'none', draft: null })
  })

  it('drops an expired draft instead of offering it (CEU-001.4)', () => {
    const storage = fakeStorage()
    const key = draftKey(7)
    saveDraft(storage, key, { front: 'q' }, null, base)
    const later = new Date(base.getTime() + DRAFT_MAX_AGE_MS + 1000)
    expect(draftOffer(storage, key, null, later).offer).toBe('none')
    expect(storage.getItem(key)).toBeNull()
  })

  it('treats unreadable storage as no draft, not a crash', () => {
    const storage = fakeStorage()
    storage.setItem('lh.cardDraft.card.9', 'not json')
    expect(readDraft(storage, 'lh.cardDraft.card.9')).toBeNull()
  })
})
