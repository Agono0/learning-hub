/**
 * A publisher's update note (spec 10.112 UPN-001): one capped plain line, no links, optional, with an
 * honest fallback when there is none, and immutable once published.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_UPDATE_NOTE_LENGTH,
  noteIsImmutable,
  prepareUpdateNote,
  updateLogLine,
} from '../src/share-channels/update-note'

describe('prepareUpdateNote', () => {
  it('keeps one trimmed line (UPN-001.1)', () => {
    expect(prepareUpdateNote('  fixed  twelve typos \n and two answers ')).toEqual({
      ok: true,
      note: 'fixed twelve typos and two answers',
    })
  })

  it('treats an empty note as no note (UPN-001.2)', () => {
    expect(prepareUpdateNote('   ')).toEqual({ ok: true, note: null })
    expect(prepareUpdateNote(null)).toEqual({ ok: true, note: null })
  })

  it('refuses a note with a link (UPN-001.3)', () => {
    expect(prepareUpdateNote('see https://example.com/changes')).toEqual({
      ok: false,
      error: 'has-link',
    })
  })

  it('refuses a note past the cap', () => {
    expect(prepareUpdateNote('x'.repeat(MAX_UPDATE_NOTE_LENGTH + 1))).toEqual({
      ok: false,
      error: 'too-long',
    })
  })
})

describe('updateLogLine', () => {
  it('carries the publisher words with the counts', () => {
    expect(updateLogLine('fixed two answers', { added: 0, changed: 2, removed: 0 })).toBe(
      'fixed two answers (0 added, 2 changed, 0 removed)',
    )
  })

  it('reads honestly without a note (UPN-001.2)', () => {
    expect(updateLogLine(null, { added: 3, changed: 0, removed: 1 })).toBe(
      'The publisher updated this deck: 3 added, 0 changed, 1 removed',
    )
  })
})

describe('noteIsImmutable', () => {
  it('is true only when the note is unchanged (UPN-001.4)', () => {
    expect(noteIsImmutable('fixed typos', 'fixed typos')).toBe(true)
    expect(noteIsImmutable('fixed typos', 'fixed typos again')).toBe(false)
    expect(noteIsImmutable(null, null)).toBe(true)
  })
})
