/** Notes and the subject studied (AMB-2603). */
import { describe, expect, it } from 'vitest'
import {
  afterSubjectDeleted,
  attach,
  attachesToOthersSubjectByItself,
  detach,
  guessesSubjectFromKeywords,
  offerAttach,
  subjectViewEntry,
} from '../src/focus/notes/note-subject'

describe('AMB-2603 note subject', () => {
  it('offers an attach from a subject session, never automatically', () => {
    expect(offerAttach({ sessionStartedFromSubject: true, alreadyAttached: false })).toBe(true)
    expect(offerAttach({ sessionStartedFromSubject: false, alreadyAttached: false })).toBe(false)
    expect(offerAttach({ sessionStartedFromSubject: true, alreadyAttached: true })).toBe(false)
  })

  it('never guesses a subject from keywords', () => {
    expect(guessesSubjectFromKeywords()).toBe(false)
  })

  it('attaches to a read only subject', () => {
    expect(attach('deck-1', 'Biology deck', true)).toMatchObject({
      subjectId: 'deck-1',
      readOnly: true,
    })
  })

  it('shows the entry read only with a link back', () => {
    expect(subjectViewEntry()).toEqual({ readOnly: true, linkToSession: true })
  })

  it('keeps the note on its session when detached', () => {
    expect(detach({ sessionId: 's1' })).toMatchObject({ sessionId: 's1', subjectId: null })
  })

  it('keeps the subject name as text when the subject is deleted', () => {
    expect(afterSubjectDeleted(attach('deck-1', 'Biology deck', false))).toEqual({
      subjectId: null,
      subjectName: 'Biology deck',
      readOnly: false,
    })
  })

  it('never attaches to another person subject by itself', () => {
    expect(attachesToOthersSubjectByItself()).toBe(false)
  })
})
