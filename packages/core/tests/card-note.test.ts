/**
 * A personal note on a card (spec 10.47, PNT-001 to PNT-003): the cap, the blank-clears rule, the
 * question-phase refusal, the share boundary, the search default and the copy rules.
 */
import { describe, expect, it } from 'vitest'
import {
  NOTE_MAX_LENGTH,
  copyKeepsNote,
  hasNote,
  noteLengthLeft,
  noteSearchDefault,
  noteTravelsWithShare,
  noteVisibleIn,
  normalizeNote,
} from '../src/cards/note'

describe('one plain-text note with a stated cap', () => {
  it('keeps the text and trims the edges', () => {
    expect(normalizeNote('  read this after chapter 4  ')).toEqual({
      ok: true,
      note: 'read this after chapter 4',
      cleared: false,
    })
  })

  it('normalises CRLF so the stored value is one shape', () => {
    expect(normalizeNote('one\r\ntwo')).toEqual({ ok: true, note: 'one\ntwo', cleared: false })
  })

  it('a blank note clears the margin instead of storing spaces', () => {
    expect(normalizeNote('   \n ')).toEqual({ ok: true, note: null, cleared: true })
    expect(normalizeNote(null)).toEqual({ ok: true, note: null, cleared: true })
    expect(normalizeNote(undefined)).toEqual({ ok: true, note: null, cleared: true })
  })

  it('refuses a note over the cap instead of cutting it', () => {
    const plan = normalizeNote('x'.repeat(NOTE_MAX_LENGTH + 1))
    expect(plan).toEqual({ ok: false, refusal: 'too_long' })
    expect(normalizeNote('x'.repeat(NOTE_MAX_LENGTH))).toMatchObject({ ok: true })
  })

  it('counts code points, so an emoji is one character', () => {
    expect(noteLengthLeft('🙂🙂')).toBe(NOTE_MAX_LENGTH - 2)
    expect(noteLengthLeft(null)).toBe(NOTE_MAX_LENGTH)
    expect(noteLengthLeft('x'.repeat(NOTE_MAX_LENGTH + 5))).toBe(0)
  })

  it('refuses anything that is not text', () => {
    expect(normalizeNote(42)).toEqual({ ok: false, refusal: 'not_text' })
    expect(normalizeNote({ note: 'x' })).toEqual({ ok: false, refusal: 'not_text' })
  })
})

describe('the note is a margin, not content', () => {
  it('a card with a note is marked, an empty one is not', () => {
    expect(hasNote('something')).toBe(true)
    expect(hasNote('   ')).toBe(false)
    expect(hasNote(null)).toBe(false)
    expect(hasNote(undefined)).toBe(false)
  })

  it('is never rendered during the question phase', () => {
    expect(noteVisibleIn('question')).toBe(false)
    expect(noteVisibleIn('answer')).toBe(true)
  })

  it('never travels with a share and is not searched unless turned on', () => {
    expect(noteTravelsWithShare()).toBe(false)
    expect(noteSearchDefault()).toBe(false)
  })
})

describe('the note follows the card', () => {
  it('a move always keeps it', () => {
    expect(copyKeepsNote('move')).toBe(true)
    expect(copyKeepsNote('move', false)).toBe(true)
  })

  it('a copy or duplicate keeps it unless the learner said no', () => {
    expect(copyKeepsNote('copy')).toBe(true)
    expect(copyKeepsNote('copy', true)).toBe(true)
    expect(copyKeepsNote('copy', false)).toBe(false)
    expect(copyKeepsNote('duplicate', false)).toBe(false)
  })
})
