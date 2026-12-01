/** What habit linking is not (spec 08 file 33, AMB-406). */
import { describe, expect, it } from 'vitest'
import {
  HABIT_LINK_HELP,
  PROHIBITED_PROGRESS_COPY,
  createsHabitFromHistory,
  infersPracticeOrReligion,
  progressCopyViolations,
  startsOnSchedule,
  suggestsHabit,
  suggestsSceneForHabit,
} from '../src/focus/habit-link/not-linking'

describe('what the app never does', () => {
  it('creates no habit from history and suggests none', () => {
    expect(createsHabitFromHistory()).toBe(false)
    expect(suggestsHabit()).toBe(false)
  })

  it('suggests no scene for a habit', () => {
    expect(suggestsSceneForHabit()).toBe(false)
  })

  it('starts nothing because a habit is due', () => {
    expect(startsOnSchedule()).toBe(false)
  })

  it('infers nothing about practice or religion', () => {
    expect(infersPracticeOrReligion()).toBe(false)
  })
})

describe('the copy', () => {
  it('refuses progress and discipline wording', () => {
    expect(progressCopyViolations('You are building a routine.')).toEqual(['building a routine'])
    expect(progressCopyViolations('Read for 20 minutes.')).toEqual([])
    expect(PROHIBITED_PROGRESS_COPY).toContain('discipline')
  })

  it('says in the help text what the link is', () => {
    expect(HABIT_LINK_HELP).toMatch(/display shortcut you made/)
  })
})
