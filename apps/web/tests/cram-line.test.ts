import { describe, expect, it } from 'vitest'
import { cramLine, cramWindowHint } from '../src/lib/cram-line'
import type { PrepPlanDto } from '../src/components/exam-prep/types'

const honest =
  'Cramming can lift how much of what you already studied you recall on the day. It cannot teach you material you never learned, and it is not a predicted grade.'

const plan = (over: Partial<NonNullable<PrepPlanDto['cram']>> = {}): PrepPlanDto =>
  ({
    cram: {
      windowDays: 3,
      daysToExam: 2,
      rankedBy: 'gain-per-minute',
      estimatedCards: 0,
      fallbackSeconds: 12,
      perDay: 30,
      honestLine: honest,
      ...over,
    },
  }) as unknown as PrepPlanDto

describe('cramLine (PLN-124)', () => {
  it('says nothing on a normal plan', () => {
    expect(cramLine({} as PrepPlanDto)).toBeNull()
    expect(cramLine(undefined)).toBeNull()
  })

  it('names the days left and the ranking', () => {
    expect(cramLine(plan())!.text).toBe('Cram mode: 2 days left, ranked by gain per minute.')
    expect(cramLine(plan({ daysToExam: 0 }))!.text).toContain('the exam is today')
    expect(cramLine(plan({ daysToExam: 1 }))!.text).toContain('1 day left')
  })

  it('states the unchanged ceiling when every card is measured', () => {
    const line = cramLine(plan())!
    expect(line.detail).toContain('Every card in this plan has a measured review time.')
    expect(line.detail).toContain('The daily limit stays at 30 reviews.')
  })

  it('counts the cards ranked on an estimated time', () => {
    const line = cramLine(plan({ estimatedCards: 2, fallbackSeconds: 12 }))!
    expect(line.detail).toContain('2 cards have no measured review time')
    expect(line.detail).toContain('ranked on the 12 s median')
    expect(line.detail).toContain('partly estimated')
    expect(line.detail).toContain('The daily limit stays at 30 reviews.')
  })

  it('carries the honest line as it stands', () => {
    expect(cramLine(plan())!.honestLine).toBe(honest)
  })

  it('states the window before a plan is built', () => {
    expect(cramWindowHint(3)).toContain('Cram mode opens 3 days before the exam.')
    expect(cramWindowHint(3)).toContain('not a predicted grade')
    expect(cramWindowHint(1)).toContain('1 day before the exam')
  })
})
