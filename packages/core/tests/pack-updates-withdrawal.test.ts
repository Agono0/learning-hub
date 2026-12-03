import { describe, expect, it } from 'vitest'
import {
  fallbackForDisabledPack,
  removalAllowed,
  withdrawalView,
} from '../src/audio/pack-updates/withdrawal'

const pack = (state: 'available' | 'withdrawn' | 'withdrawn_safety', installed = true) => ({
  packId: 'rain',
  state,
  installed,
})

describe('a pack that leaves the marketplace (AMB-3803)', () => {
  it('a withdrawn pack stays installed and playable', () => {
    const v = withdrawalView(pack('withdrawn'), false)
    expect(v.playable).toBe(true)
    expect(v.updatesStopped).toBe(true)
    expect(v.reinstallImpossible).toBe(true)
  })

  it('a withdrawn pack that is not a safety case is still playable after a restart', () => {
    expect(withdrawalView(pack('withdrawn'), true).playable).toBe(true)
  })

  it('removal asks once and names that it cannot be reinstalled', () => {
    expect(withdrawalView(pack('withdrawn'), false).confirmRemoval).toBe(true)
  })

  it('a safety withdrawal is disabled at the next start and says why in one line', () => {
    const before = withdrawalView(pack('withdrawn_safety'), false)
    expect(before.playable).toBe(true)
    expect(before.disabledReason).toBeNull()
    const after = withdrawalView(pack('withdrawn_safety'), true)
    expect(after.playable).toBe(false)
    expect(after.disabledReason).toBe('withdrawn_for_safety')
  })

  it('a disabled pack falls back to the minimal scene', () => {
    expect(fallbackForDisabledPack(withdrawalView(pack('withdrawn_safety'), true))).toBe(
      'minimal_scene',
    )
    expect(fallbackForDisabledPack(withdrawalView(pack('withdrawn'), false))).toBeNull()
  })

  it('nothing is removed without the user acting', () => {
    expect(removalAllowed(pack('withdrawn'), false)).toBe(false)
    expect(removalAllowed(pack('withdrawn'), true)).toBe(true)
    expect(removalAllowed(pack('available'), true)).toBe(true)
    expect(removalAllowed(pack('withdrawn', false), true)).toBe(false)
  })

  it('an available pack has no withdrawal view to show', () => {
    const v = withdrawalView(pack('available'), false)
    expect(v).toEqual({
      playable: true,
      updatesStopped: false,
      reinstallImpossible: false,
      confirmRemoval: false,
      disabledReason: null,
    })
  })
})
