/** Weekly reflection answers and the journal day rollover (spec 33, JRA-602 and JRA-801). */
import { describe, expect, it } from 'vitest'
import {
  journalRollover,
  REFLECTION_ANSWER_MAX,
  REFLECTION_PROMPTS_PER_WEEK,
  validateReflectionAnswer,
} from '../src/journal'

describe('validateReflectionAnswer', () => {
  it('accepts an answer inside the limits', () => {
    expect(validateReflectionAnswer({ promptIndex: 0, answer: 'I learned to slow down.' }).ok).toBe(
      true,
    )
  })

  it('accepts a blank answer, which means the prompt was skipped', () => {
    expect(validateReflectionAnswer({ promptIndex: 2, answer: '' }).ok).toBe(true)
    expect(validateReflectionAnswer({ promptIndex: 2, answer: '   ' }).ok).toBe(true)
    expect(validateReflectionAnswer({ promptIndex: 2 }).ok).toBe(true)
  })

  it('rejects a prompt index outside the week', () => {
    for (const promptIndex of [-1, REFLECTION_PROMPTS_PER_WEEK, 1.5, Number.NaN]) {
      const res = validateReflectionAnswer({ promptIndex, answer: 'x' })
      expect(res.ok).toBe(false)
      expect(res.errors[0]).toContain('Prompt must be one of')
    }
  })

  it('rejects an answer longer than the limit', () => {
    const res = validateReflectionAnswer({
      promptIndex: 1,
      answer: 'x'.repeat(REFLECTION_ANSWER_MAX + 1),
    })
    expect(res.ok).toBe(false)
    expect(res.errors[0]).toContain(`at most ${REFLECTION_ANSWER_MAX}`)
    // the limit is measured after trimming, so trailing whitespace does not count
    expect(
      validateReflectionAnswer({
        promptIndex: 1,
        answer: 'x'.repeat(REFLECTION_ANSWER_MAX) + '   ',
      }).ok,
    ).toBe(true)
  })
})

describe('journalRollover', () => {
  it('does nothing while the form still belongs to today', () => {
    expect(journalRollover({ formDate: '2026-12-01', today: '2026-12-01', dirty: true })).toBe(
      'same',
    )
    expect(journalRollover({ formDate: '2026-12-01', today: '2026-12-01', dirty: false })).toBe(
      'same',
    )
  })

  it('reloads the new day when the form holds nothing', () => {
    expect(journalRollover({ formDate: '2026-12-01', today: '2026-12-02', dirty: false })).toBe(
      'reload',
    )
  })

  it('asks where the text belongs when the day changed with unsaved writing', () => {
    expect(journalRollover({ formDate: '2026-12-01', today: '2026-12-02', dirty: true })).toBe(
      'ask',
    )
  })

  it('asks even when the form moved backwards (a clock correction)', () => {
    expect(journalRollover({ formDate: '2026-12-02', today: '2026-12-01', dirty: true })).toBe(
      'ask',
    )
  })
})
