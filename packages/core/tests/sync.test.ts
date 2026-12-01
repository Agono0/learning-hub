/** @file packages/core/tests/sync.test.ts — two devices, one setting (BIN-006). */
import { describe, expect, it } from 'vitest'
import { mergeWrites, syncLabel } from '../src/state/sync'

describe('mergeWrites', () => {
  it('gives the later write the win and corrects the loser', () => {
    const result = mergeWrites([
      { device: 'phone', key: 'theme', value: 'dark', at: 0 },
      { device: 'laptop', key: 'theme', value: 'light', at: 5000 },
    ])
    expect(result?.winner.device).toBe('laptop')
    expect(result?.winner.value).toBe('light')
    expect(result?.losers.map((l) => l.device)).toEqual(['phone'])
    expect(result?.conflicted).toBe(true)
  })

  it('is not a conflict when the devices agree', () => {
    const result = mergeWrites([
      { device: 'phone', key: 'theme', value: 'dark', at: 0 },
      { device: 'laptop', key: 'theme', value: 'dark', at: 5000 },
    ])
    expect(result?.conflicted).toBe(false)
    expect(result?.losers).toEqual([])
  })

  it('converges on a tie instead of both keeping their own value', () => {
    const a = mergeWrites([
      { device: 'phone', key: 'theme', value: 'dark', at: 1000 },
      { device: 'laptop', key: 'theme', value: 'light', at: 1000 },
    ])
    const b = mergeWrites([
      { device: 'laptop', key: 'theme', value: 'light', at: 1000 },
      { device: 'phone', key: 'theme', value: 'dark', at: 1000 },
    ])
    expect(a?.winner.value).toBe(b?.winner.value)
  })

  it('has nothing to merge from no writes', () => {
    expect(mergeWrites([])).toBeNull()
  })
})

describe('syncLabel', () => {
  it('says where the value came from', () => {
    expect(syncLabel({ synced: true, overriddenLocally: false }).key).toBe('a16.state.syncSynced')
    expect(syncLabel({ synced: true, overriddenLocally: true }).key).toBe('a16.state.syncLocalOnly')
    expect(syncLabel({ synced: false, overriddenLocally: false }).key).toBe('a16.state.syncPending')
  })
})
