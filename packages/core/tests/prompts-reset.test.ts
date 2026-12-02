import { describe, expect, it } from 'vitest'
import { promptHistory, resetAll, resetType } from '../src/prompts/reset'

describe('prompt history and reset (NDG-007)', () => {
  it('lists every type, dismissed or not', () => {
    const history = promptHistory({ dismissedForever: ['resume'], lastShown: { resume: 5 } })
    expect(history).toHaveLength(4)
    expect(history.find((e) => e.type === 'resume')).toEqual({
      type: 'resume',
      dismissedForever: true,
      lastShownAt: 5,
    })
    expect(history.find((e) => e.type === 'goal_reached')?.dismissedForever).toBe(false)
  })

  it('turns one type back on without touching the others', () => {
    expect(resetType(['resume', 'break_suggest'], 'resume')).toEqual(['break_suggest'])
  })

  it('resets all', () => {
    expect(resetAll()).toEqual([])
  })
})
