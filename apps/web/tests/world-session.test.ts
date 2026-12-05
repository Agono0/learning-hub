import { describe, expect, it } from 'vitest'
import { verifyFocusSessionForCoins } from '@learning-hub/core/world'
import { sessionOutcome } from '../src/lib/world-session'

describe('sessionOutcome', () => {
  it('plants a tree and names the coins for a verified block', () => {
    const res = verifyFocusSessionForCoins({
      plannedMinutes: 25,
      actualSeconds: 1500,
      heartbeatsCount: 20,
      completedWithoutExit: true,
    })
    const out = sessionOutcome(res)
    expect(res.valid).toBe(true)
    expect(out.plantTree).toBe(true)
    expect(out.tone).toBe('success')
    expect(out.description).toContain(`+${res.coinsAwarded} Study Coins`)
  })

  it('plants nothing when the heartbeat check fails', () => {
    const res = verifyFocusSessionForCoins({
      plannedMinutes: 25,
      actualSeconds: 1500,
      heartbeatsCount: 1,
      completedWithoutExit: true,
    })
    const out = sessionOutcome(res)
    expect(res.valid).toBe(false)
    expect(out.plantTree).toBe(false)
    expect(out.tone).toBe('neutral')
    expect(out.description).toContain('heartbeats')
    expect(out.description).not.toContain('planted')
  })

  it('plants nothing when a valid block awards zero coins', () => {
    expect(sessionOutcome({ valid: true, coinsAwarded: 0 }).plantTree).toBe(false)
  })

  it('has a calm message with no reason', () => {
    expect(sessionOutcome({ valid: false, coinsAwarded: 0 }).description).toBe(
      'No coins or tree this time.',
    )
  })
})
