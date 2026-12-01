/** @file packages/core/tests/depend.test.ts — a setting gated by its parent (BIN-005). */
import { describe, expect, it } from 'vitest'
import { childState } from '../src/state/depend'

const quietHours = { child: 'quiet-hours', parent: 'do-not-disturb', childValue: 'on' }

describe('childState', () => {
  it('is enabled while the parent is on', () => {
    expect(childState(quietHours, 'on')).toEqual({ enabled: true, reason: null, fix: null })
  })

  it('says it is off because the parent is off, and links to the parent', () => {
    expect(childState(quietHours, 'off')).toEqual({
      enabled: false,
      reason: { key: 'a16.state.offBecauseParent', params: { parent: 'do-not-disturb' } },
      fix: { target: 'do-not-disturb', key: 'a16.state.goToParent' },
    })
  })

  it('keeps the child row visible rather than hiding it', () => {
    const state = childState(quietHours, 'off')
    expect(state.enabled).toBe(false)
    expect(state.reason).not.toBeNull()
  })
})
