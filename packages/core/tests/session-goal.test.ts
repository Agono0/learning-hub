import { describe, expect, it } from 'vitest'
import { goalProgress, setGoal } from '../src/sessions/goal'

describe('session goal (FCL-002)', () => {
  it('treats no goal as a normal state', () => {
    const progress = goalProgress(null, { minutes: 12, pages: 3 })
    expect(progress.goal).toBeNull()
    expect(progress.key).toBeNull()
  })

  it('reports progress in both units', () => {
    const progress = goalProgress({ unit: 'pages', amount: 10 }, { minutes: 30, pages: 4 })
    expect(progress.done).toEqual({ minutes: 30, pages: 4 })
    expect(progress.params).toEqual({ current: '4', target: '10', unit: 'pages' })
  })

  it('refuses a goal that is not a positive number and keeps the old one', () => {
    const current = { unit: 'minutes' as const, amount: 20 }
    expect(setGoal(current, { unit: 'minutes', amount: 0 })).toEqual(current)
    expect(setGoal(current, { unit: 'minutes', amount: Number.NaN })).toEqual(current)
  })

  it('can be removed and replaced at any time', () => {
    expect(setGoal({ unit: 'minutes', amount: 20 }, null)).toBeNull()
    expect(setGoal({ unit: 'minutes', amount: 20 }, { unit: 'pages', amount: 12.4 })).toEqual({
      unit: 'pages',
      amount: 12,
    })
  })
})
