import { describe, expect, it } from 'vitest'
import { showStillWorld } from '../src/lib/use-e-ink'

describe('showStillWorld (spec 07/MKT-39501 rules 4 to 7)', () => {
  it('e-ink shows the still page until the scene is turned on', () => {
    expect(showStillWorld(true, false)).toBe(true)
    expect(showStillWorld(true, true)).toBe(false)
  })
  it('other themes always show the scene', () => {
    expect(showStillWorld(false, false)).toBe(false)
    expect(showStillWorld(false, true)).toBe(false)
  })
})
