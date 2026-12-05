import { describe, expect, it } from 'vitest'
import { instantiateTemplate } from '../src/implementation-intentions'

describe('implementation intentions: plan ids', () => {
  it('gives two goals from one template two plan ids', () => {
    const a = instantiateTemplate('ii-exercise-morning', 'Run a 10k in spring')
    const b = instantiateTemplate('ii-exercise-morning', 'Swim twice a week')
    expect(a.id).not.toBe(b.id)
    expect(a.id.startsWith('plan-ii-exercise-morning-')).toBe(true)
  })

  it('gives the same goal the same id, ignoring case and spacing', () => {
    const a = instantiateTemplate('ii-exercise-morning', 'Run a 10k')
    const b = instantiateTemplate('ii-exercise-morning', '  run   A 10K ')
    expect(a.id).toBe(b.id)
  })
})
