/** Version history with held-state pins (spec 11.33, PRM-372). */
import { describe, expect, it } from 'vitest'
import {
  historyMarker,
  pinHeldState,
  pruneVersions,
  unpinMatter,
  type VersionRow,
} from '@learning-hub/core/vault/versions'

const versions: VersionRow[] = [
  { id: 'v1', recordId: 'rec-1', createdAt: 100, pinnedReason: null, matterRef: null },
  { id: 'v2', recordId: 'rec-1', createdAt: 200, pinnedReason: null, matterRef: null },
  { id: 'v3', recordId: 'rec-1', createdAt: 300, pinnedReason: null, matterRef: null },
  { id: 'v4', recordId: 'rec-2', createdAt: 150, pinnedReason: null, matterRef: null },
]

describe('pinHeldState', () => {
  it('pins the newest version of the record as held state for the matter', () => {
    const pinned = pinHeldState(versions, 'rec-1', 'MAT-14')
    const row = pinned.find((v) => v.id === 'v3')
    expect(row?.pinnedReason).toBe('held_state')
    expect(row?.matterRef).toBe('MAT-14')
    expect(pinned.find((v) => v.id === 'v1')?.pinnedReason).toBeNull()
  })

  it('does not change other records', () => {
    const pinned = pinHeldState(versions, 'rec-1', 'MAT-14')
    expect(pinned.find((v) => v.id === 'v4')?.pinnedReason).toBeNull()
  })
})

describe('pruneVersions', () => {
  it('keeps the newest versions and every pinned version (PRM-372 rule 2)', () => {
    const pinned = pinHeldState(versions, 'rec-1', 'MAT-14')
    const kept = pruneVersions(pinned, 1).map((v) => v.id).sort()
    expect(kept).toEqual(['v3', 'v4'])
  })

  it('keeps a pinned old version even when the window is zero', () => {
    const pinned = pinHeldState([versions[0]!], 'rec-1', 'MAT-14')
    expect(pruneVersions(pinned, 0).map((v) => v.id)).toEqual(['v1'])
  })
})

describe('unpinMatter and the history marker', () => {
  it('unpins a matter on release so the version ages out normally (PRM-372 rule 4)', () => {
    const pinned = pinHeldState(versions, 'rec-1', 'MAT-14')
    const released = unpinMatter(pinned, 'MAT-14')
    expect(released.every((v) => v.pinnedReason === null)).toBe(true)
  })

  it('shows the held state marker with its matter reference (PRM-372 rule 3)', () => {
    const pinned = pinHeldState(versions, 'rec-1', 'MAT-14')
    const row = pinned.find((v) => v.id === 'v3')!
    expect(historyMarker(row)).toEqual({ label: 'held_state', matterRef: 'MAT-14' })
    expect(historyMarker(versions[0]!)).toBeNull()
  })
})
