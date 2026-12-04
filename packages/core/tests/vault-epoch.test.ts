import { describe, expect, it } from 'vitest'
import {
  EPOCH_REMOVAL_LIMITS,
  FIRST_EPOCH,
  epochRemovalLimits,
  nextEpoch,
  wrapCanRead,
} from '../src/private-vault/vault-epoch'

describe('the workspace vault epoch (ENC-294)', () => {
  it('only moves forward, and never below the first epoch', () => {
    expect(FIRST_EPOCH).toBe(1)
    expect(nextEpoch(1)).toBe(2)
    expect(nextEpoch(7)).toBe(8)
    expect(nextEpoch(0)).toBe(2)
    expect(nextEpoch(-4)).toBe(2)
    expect(nextEpoch(2.9)).toBe(3)
  })

  it('lets a wrap open its own epoch and older content, never newer content', () => {
    expect(wrapCanRead({ custodianId: 'a', epoch: 2 }, { epoch: 2 })).toBe(true)
    expect(wrapCanRead({ custodianId: 'a', epoch: 2 }, { epoch: 1 })).toBe(true)
    // The removed person's old wrap against content written after they left.
    expect(wrapCanRead({ custodianId: 'a', epoch: 1 }, { epoch: 2 })).toBe(false)
  })

  it('states its limits rather than implying them', () => {
    expect(epochRemovalLimits()).toEqual(EPOCH_REMOVAL_LIMITS)
    expect(EPOCH_REMOVAL_LIMITS.join(' ')).toMatch(/KeptACopyOfTheKey/)
    expect(EPOCH_REMOVAL_LIMITS.join(' ')).toMatch(/SeparateApprovedDecision/)
  })
})
