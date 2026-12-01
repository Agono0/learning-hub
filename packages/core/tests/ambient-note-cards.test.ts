import { describe, expect, it } from 'vitest'
import {
  NOTE_MAX_CHARS,
  NOTE_ROTATION,
  daySeed,
  isNoteVisible,
  noteDirection,
  noteFontPx,
  rotateOrder,
  rotationIndex,
  truncateNote,
  visibleNote,
} from '../src/ambient/note-cards'

describe('ambient note and quote cards (AMB-1103)', () => {
  it('leaves a short note alone and cuts a long one at a word boundary', () => {
    expect(truncateNote('Breathe.')).toBe('Breathe.')
    const long = `${'word '.repeat(60)}end`
    const cut = truncateNote(long)
    expect(Array.from(cut).length).toBeLessThanOrEqual(NOTE_MAX_CHARS + 1)
    expect(cut.endsWith('…')).toBe(true)
    expect(cut.includes('wor…')).toBe(false)
  })

  it('counts by code point so an emoji is never split', () => {
    const text = `${'🎧'.repeat(NOTE_MAX_CHARS)}z`
    const cut = truncateNote(text)
    expect(cut.endsWith('…')).toBe(true)
    expect(
      Array.from(cut)
        .slice(0, NOTE_MAX_CHARS)
        .every((ch) => ch === '🎧'),
    ).toBe(true)
  })

  it('hides a private note in a shared space only', () => {
    const note = { text: 'private thought', private: true }
    expect(isNoteVisible(note, true)).toBe(false)
    expect(isNoteVisible(note, false)).toBe(true)
    expect(isNoteVisible({ text: 'open' }, true)).toBe(true)
    expect(visibleNote([note], { sharedSpace: true, index: 0 })).toBeNull()
    expect(visibleNote([note], { sharedSpace: false, index: 0 })).toBe('private thought')
  })

  it('shuffles once per day with a stable seed', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
    expect(rotateOrder(items, '2026-12-01')).toEqual(rotateOrder(items, '2026-12-01'))
    expect(rotateOrder(items, '2026-12-01')).not.toEqual(rotateOrder(items, '2026-12-02'))
    expect(rotateOrder(items, '2026-12-01').sort()).toEqual(items)
    expect(daySeed('2026-12-01')).toBe(daySeed('2026-12-01'))
  })

  it('rotates every five minutes and never while paused', () => {
    expect(NOTE_ROTATION.intervalMs).toBe(300_000)
    expect(rotationIndex(0, 3, { paused: false })).toBe(0)
    expect(rotationIndex(NOTE_ROTATION.intervalMs, 3, { paused: false })).toBe(1)
    expect(rotationIndex(NOTE_ROTATION.intervalMs * 4, 3, { paused: false })).toBe(1)
    expect(rotationIndex(NOTE_ROTATION.intervalMs * 4, 3, { paused: true })).toBe(0)
    expect(rotationIndex(1_000, 0, { paused: false })).toBe(0)
  })

  it('shrinks past three lines down to a 16 px floor', () => {
    expect(noteFontPx(24, 3)).toBe(24)
    expect(noteFontPx(24, 5)).toBe(16)
    expect(noteFontPx(20, 9)).toBe(NOTE_ROTATION.minPx)
  })

  it('detects direction so a mixed note gets a marker', () => {
    expect(noteDirection('ركّز على الفصل الرابع')).toBe('rtl')
    expect(noteDirection('Read chapter four')).toBe('ltr')
    expect(noteDirection('ركّز على chapter four')).toBe('mixed')
  })
})
