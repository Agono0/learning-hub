/** Notes and follow-up proposals (SOC-404): a note is bounded, a follow-up is decided once. */
import { describe, expect, it } from 'vitest'
import {
  FOLLOWUP_MAX,
  NOTE_MAX,
  canAddFollowup,
  createsTask,
  decideFollowup,
  tutorFollowupView,
  validateFollowup,
  validateSessionNote,
  type FollowupRecord,
} from '../src/tutoring/notes'

const record: FollowupRecord = {
  id: 'fu_1',
  sessionId: 's1',
  learnerId: 'lee',
  taskId: null,
  state: 'proposed',
  title: 'Practise fractions',
  dueAt: null,
  link: null,
}

describe('validateSessionNote', () => {
  it('refuses an empty note and anything past the limit, and takes the limit itself', () => {
    expect(validateSessionNote('   ')).toEqual({ code: 'empty_note' })
    expect(validateSessionNote('a'.repeat(NOTE_MAX))).toBeNull()
    expect(validateSessionNote('a'.repeat(NOTE_MAX + 1))).toEqual({ code: 'note_too_long' })
  })

  it('counts characters, not bytes', () => {
    expect(validateSessionNote('م'.repeat(NOTE_MAX))).toBeNull()
  })
})

describe('validateFollowup', () => {
  it('needs a title and refuses a long one', () => {
    expect(validateFollowup({ title: '  ' })).toEqual({ code: 'bad_title' })
    expect(validateFollowup({ title: 'x'.repeat(201) })).toEqual({ code: 'bad_title' })
    expect(validateFollowup({ title: 'Practise fractions' })).toBeNull()
  })
})

describe('canAddFollowup', () => {
  it('allows three per session and no more', () => {
    expect(canAddFollowup(FOLLOWUP_MAX - 1)).toBe(true)
    expect(canAddFollowup(FOLLOWUP_MAX)).toBe(false)
  })
})

describe('decideFollowup', () => {
  it('moves a proposal to accepted or declined', () => {
    expect(decideFollowup('proposed', 'accept')).toEqual({ ok: true, state: 'accepted' })
    expect(decideFollowup('proposed', 'decline')).toEqual({ ok: true, state: 'declined' })
  })

  it('refuses a second answer, and keeps declined as its own state', () => {
    expect(decideFollowup('accepted', 'accept')).toEqual({
      ok: false,
      error: { code: 'already_decided' },
    })
    expect(decideFollowup('declined', 'accept')).toEqual({
      ok: false,
      error: { code: 'already_decided' },
    })
  })
})

describe('createsTask', () => {
  it('is true only after acceptance, so nothing exists before the learner agrees', () => {
    expect(createsTask('proposed')).toBe(false)
    expect(createsTask('declined')).toBe(false)
    expect(createsTask('accepted')).toBe(true)
  })
})

describe('tutorFollowupView', () => {
  it('carries no state and no task id, so acceptance cannot leak to the tutor', () => {
    const view = tutorFollowupView({ ...record, state: 'accepted', taskId: 42 })
    expect(Object.keys(view).sort()).toEqual(['dueAt', 'id', 'link', 'title'])
    expect(JSON.stringify(view)).not.toContain('accepted')
    expect(JSON.stringify(view)).not.toContain('42')
  })
})
