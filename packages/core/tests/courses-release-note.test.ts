/** The author's release note (LMS-245): the bound, the edit window and the history. */
import { describe, expect, it } from 'vitest'
import {
  EDIT_WINDOW_MS,
  RELEASE_NOTE_MAX,
  checkReleaseNote,
  createNote,
  editNote,
  noteBlock,
  promisesFeature,
} from '../src/courses/release-note'

const note = () =>
  createNote({
    courseId: 'c1',
    edition: '2026-spring',
    body: 'Reworded the second example.',
    locale: 'en',
    at: 1000,
  })

describe('release notes', () => {
  it('refuses a note over five hundred characters', () => {
    expect(checkReleaseNote('x'.repeat(RELEASE_NOTE_MAX))).toBeNull()
    expect(checkReleaseNote('x'.repeat(RELEASE_NOTE_MAX + 1))).toBe('too-long')
    expect(checkReleaseNote('  ')).toBe('empty')
  })

  it('keeps the note with its edition and language', () => {
    const created = note()
    expect(created.edition).toBe('2026-spring')
    expect(created.history).toEqual([])
    expect(noteBlock(created)).toEqual({ text: 'Reworded the second example.', above: 'changes' })
  })

  it('allows an edit for ten minutes and keeps the earlier text', () => {
    const created = note()
    const out = editNote(
      created,
      'Reworded the second and third examples.',
      created.at + EDIT_WINDOW_MS,
    )
    expect(out.ok).toBe(true)
    if (out.ok) {
      expect(out.note.body).toContain('third')
      expect(out.note.history).toEqual([{ body: 'Reworded the second example.', at: created.at }])
    }
  })

  it('refuses an edit after the window closes', () => {
    const created = note()
    expect(editNote(created, 'later', created.at + EDIT_WINDOW_MS + 1)).toEqual({
      ok: false,
      refused: 'window-closed',
    })
  })

  it('refuses an over-long edit even inside the window', () => {
    expect(editNote(note(), 'x'.repeat(RELEASE_NOTE_MAX + 1), 1001)).toEqual({
      ok: false,
      refused: 'too-long',
    })
  })

  it('spots a note that promises a feature', () => {
    expect(promisesFeature('Coming soon: offline mode.')).toBe(true)
    expect(promisesFeature('سيتم إضافة تمارين جديدة')).toBe(true)
    expect(promisesFeature('Fixed a wrong answer key.')).toBe(false)
  })

  it('wants an object before it calls "in a future" a promise', () => {
    expect(promisesFeature('Offline mode is in a future release.')).toBe(true)
    expect(promisesFeature('The layout is in a future-proof shape.')).toBe(false)
  })

  it('reads the Arabic word with the marks the catalog writes it with', () => {
    expect(promisesFeature('قريبًا: وضع عدم الاتصال')).toBe(true)
    expect(promisesFeature('قريبا: وضع عدم الاتصال')).toBe(true)
    expect(promisesFeature('أضفنا مفتاح إجابة جديدًا.')).toBe(false)
  })

  it('refuses a note that promises a feature, and leaves a report of work done alone', () => {
    expect(checkReleaseNote('Coming soon: offline mode.')).toBe('promises')
    expect(checkReleaseNote('قريبًا: وضع عدم الاتصال')).toBe('promises')
    expect(checkReleaseNote('We added a new answer key.')).toBeNull()
  })

  it('refuses the promise on the edit path too', () => {
    const created = note()
    expect(editNote(created, 'Stay tuned for offline mode.', created.at + 1000)).toEqual({
      ok: false,
      refused: 'promises',
    })
  })
})
