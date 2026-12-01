/** The session note at the end (spec 08 file 16, AMB-1601). */
import { describe, expect, it } from 'vitest'
import {
  END_NOTE_MAX_CHARS,
  NOTE_PROMPTS,
  afterSessionDelete,
  clampNote,
  createsEntry,
  inSharedView,
  journalLink,
  nextPrompt,
  searchable,
  shouldSaveOn,
} from '../src/focus/end/end-note'

describe('the note field', () => {
  it('is plain single line text at 500 characters', () => {
    expect(END_NOTE_MAX_CHARS).toBe(500)
    expect(clampNote('  two\nlines  ')).toBe('two lines')
    expect(clampNote('x'.repeat(600))).toHaveLength(500)
  })

  it('saves on blur and on close, not while typing', () => {
    expect(shouldSaveOn('blur')).toBe(true)
    expect(shouldSaveOn('close')).toBe(true)
    expect(shouldSaveOn('typing')).toBe(false)
  })

  it('skipping leaves no empty entry', () => {
    expect(createsEntry('   ')).toBe(false)
    expect(createsEntry('kept going')).toBe(true)
  })
})

describe('prompts', () => {
  it('rotates from the short local list and stops when turned off', () => {
    expect(nextPrompt(0, true)).toBe(NOTE_PROMPTS[0])
    expect(nextPrompt(1, true)).toBe(NOTE_PROMPTS[1])
    expect(nextPrompt(2, true)).toBe(NOTE_PROMPTS[0])
    expect(nextPrompt(0, false)).toBeNull()
  })
})

describe('the journal link', () => {
  it('joins the entry for the day and points back at the session', () => {
    expect(journalLink('2026-12-02', 's1')).toEqual({ day: '2026-12-02', sessionId: 's1' })
  })

  it('is searchable, and a private note stays out of shared views', () => {
    expect(searchable({ text: 'good session', private: false })).toBe(true)
    expect(searchable({ text: '  ', private: false })).toBe(false)
    expect(inSharedView({ text: 'x', private: true })).toBe(false)
    expect(inSharedView({ text: 'x', private: false })).toBe(true)
  })

  it('keeps the note and drops only the link when the session is deleted', () => {
    const kept = afterSessionDelete({ text: 'kept', private: false })
    expect(kept.note.text).toBe('kept')
    expect(kept.sessionLink).toBeNull()
  })
})
