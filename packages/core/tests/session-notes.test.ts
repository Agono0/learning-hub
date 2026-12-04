/**
 * Session notes rules (spec 08 file 26): length cap, blank = nothing,
 * offsets, reflection once, Arabic-aware search, analytics-safe payload,
 * and interruption stats landing on the session record (AMB-2905).
 */
import { describe, expect, it } from 'vitest'
import {
  NOTE_MAX_CHARS,
  buildSessionNote,
  foldForSearch,
  highlightRanges,
  noteEventPayload,
  noteMatches,
  noteOffsetSeconds,
  shouldShowReflection,
  validateSubject,
} from '../src/focus/session-notes'
import { buildSessionRecord } from '../src/focus/session-record'

describe('buildSessionNote (AMB-2600, 2601)', () => {
  it('trims, and keeps exactly 2000 characters', () => {
    const n = buildSessionNote({
      text: `  ${'a'.repeat(NOTE_MAX_CHARS)}  `,
      kind: 'note',
      offsetSeconds: 61.4,
    })
    expect(n?.text.length).toBe(NOTE_MAX_CHARS)
    expect(n?.offsetSeconds).toBe(61)
    expect(n?.inBreak).toBe(false)
  })
  it('refuses over 2000 characters with the limit stated, never cutting silently', () => {
    expect(() =>
      buildSessionNote({ text: 'a'.repeat(2001), kind: 'note', offsetSeconds: 0 }),
    ).toThrow('A note can be up to 2000 characters.')
  })
  it('blank text saves nothing (a skipped reflection leaves no entry)', () => {
    expect(buildSessionNote({ text: '   \n', kind: 'reflection', offsetSeconds: 0 })).toBeNull()
  })
  it('flags a break note and rejects a negative offset', () => {
    expect(
      buildSessionNote({ text: 'x', kind: 'note', offsetSeconds: 5, inBreak: true })?.inBreak,
    ).toBe(true)
    expect(() => buildSessionNote({ text: 'x', kind: 'note', offsetSeconds: -1 })).toThrow()
  })
  it('offset is never negative', () => {
    expect(noteOffsetSeconds(10_000, 5_000)).toBe(0)
    expect(noteOffsetSeconds(0, 90_000)).toBe(90)
  })
})

describe('reflection prompt', () => {
  it('shows once and never when off', () => {
    expect(shouldShowReflection({ alreadyShown: false, reflectionsEnabled: true })).toBe(true)
    expect(shouldShowReflection({ alreadyShown: true, reflectionsEnabled: true })).toBe(false)
    expect(shouldShowReflection({ alreadyShown: false, reflectionsEnabled: false })).toBe(false)
  })
})

describe('search (AMB-2602)', () => {
  it('matches case-insensitively with every word required', () => {
    expect(noteMatches('Read Chapter Three', 'chapter three')).toBe(true)
    expect(noteMatches('Read Chapter Three', 'chapter four')).toBe(false)
    expect(noteMatches('anything', '  ')).toBe(true)
  })
  it('folds Arabic diacritics and letter variants', () => {
    expect(foldForSearch('أَحمد')).toBe(foldForSearch('احمد'))
    expect(noteMatches('مدرسة', 'مدرسه')).toBe(true)
  })
  it('highlights merged ranges in the original text', () => {
    expect(highlightRanges('abc abc', 'abc')).toEqual([
      [0, 3],
      [4, 7],
    ])
    expect(highlightRanges('abcd', 'ab bc')).toEqual([[0, 3]])
  })
})

describe('privacy (AMB-2606)', () => {
  it('the event payload carries no text, only a size bucket', () => {
    const p = noteEventPayload('created', 'my private thought')
    expect(JSON.stringify(p)).not.toContain('private')
    expect(p.sizeBucket).toBe('short')
    expect(noteEventPayload('edited', 'x'.repeat(500)).sizeBucket).toBe('long')
  })
  it('validates subjects', () => {
    expect(validateSubject({ kind: 'deck', id: 'd1', label: 'Bio' })).toEqual([])
    expect(validateSubject({ kind: 'deck', id: '', label: '' }).length).toBe(2)
  })
})

describe('interruption stats on the record (AMB-2905, 2906)', () => {
  const base = {
    id: 'r1',
    segments: [{ startedAt: '2026-11-29T08:00:00.000Z', endedAt: '2026-11-29T08:30:00.000Z' }],
    plannedMinutes: 30,
    breaks: 0,
    localDate: '2026-11-29',
  }
  it('keeps count and times, flags restored and untracked', () => {
    const r = buildSessionRecord({
      ...base,
      interruptions: { count: 2, totalAwaySeconds: 90, longestAwaySeconds: 60 },
      restored: true,
      interruptionsUntracked: true,
    })
    expect(r?.interruptions).toEqual({ count: 2, totalAwaySeconds: 90, longestAwaySeconds: 60 })
    expect(r?.restored).toBe(true)
    expect(r?.interruptionsUntracked).toBe(true)
  })
  it('a clean session carries no interruption fields', () => {
    const r = buildSessionRecord({
      ...base,
      interruptions: { count: 0, totalAwaySeconds: 0, longestAwaySeconds: 0 },
    })
    expect(r && 'interruptions' in r).toBe(false)
    expect(r && 'restored' in r).toBe(false)
  })
})
