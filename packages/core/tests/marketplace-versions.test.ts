/** Versions, pinning, updates and remixing (MKT-024). */
import { describe, expect, it } from 'vitest'
import {
  applyUpdate,
  duplicateRoute,
  pinVersion,
  pinnedVersion,
  remix,
  unpin,
  updateState,
} from '../src/marketplace/versions'
import type { Origin } from '../src/online/license'

const origin: Origin = {
  itemId: 'item-1',
  version: 3,
  license: 'CC-BY-4.0',
  authorKey: 'key-1',
  authorName: 'Sam',
}

describe('pinning', () => {
  it('pins one version per item and replaces an earlier pin', () => {
    const pins = pinVersion([], 'item-1', 2)
    expect(pinnedVersion(pins, 'item-1')).toBe(2)
    const again = pinVersion(pins, 'item-1', 3)
    expect(again).toHaveLength(1)
    expect(pinnedVersion(again, 'item-1')).toBe(3)
  })

  it('unpins one item and leaves the others', () => {
    const pins = pinVersion(pinVersion([], 'item-1', 2), 'item-2', 5)
    const rest = unpin(pins, 'item-1')
    expect(rest).toEqual([{ listingId: 'item-2', version: 5 }])
  })
})

describe('update state', () => {
  it('offers an update when the remote is newer', () => {
    expect(updateState({ remoteVersion: 4, installedVersion: 3 })).toEqual({
      available: true,
      reason: 'available',
    })
  })

  it('holds an update back while the item is pinned', () => {
    expect(updateState({ remoteVersion: 4, installedVersion: 3, pinnedTo: 3 })).toEqual({
      available: false,
      reason: 'pinned',
    })
  })

  it('says nothing is available when the versions match', () => {
    expect(updateState({ remoteVersion: 3, installedVersion: 3 }).reason).toBe('current')
  })

  it('never overwrites a local edit', () => {
    expect(updateState({ remoteVersion: 4, installedVersion: 3, editedLocally: true })).toEqual({
      available: false,
      reason: 'edited_locally',
    })
  })

  it('holds an update the app is too old to read', () => {
    expect(
      updateState({ remoteVersion: 9, installedVersion: 3, appSupportsVersion: false }).reason,
    ).toBe('newer_app')
  })

  it('has nothing to update when the item is not installed', () => {
    expect(updateState({ remoteVersion: 4, installedVersion: null })).toEqual({
      available: false,
      reason: 'current',
    })
  })
})

describe('applying an update', () => {
  it('applies only with consent, so silence never changes a design', () => {
    expect(applyUpdate(false)).toEqual({ applied: false, needsConsent: true })
    expect(applyUpdate(true)).toEqual({ applied: true, needsConsent: false })
  })
})

describe('remix', () => {
  it('allows a remix of a permissive item and carries the credit', () => {
    expect(remix({ license: 'CC-BY-4.0', ownItem: false, origin })).toEqual({
      allowed: true,
      derivedFrom: origin,
      license: 'CC-BY-4.0',
    })
  })

  it('refuses an all-rights item', () => {
    const arr: Origin = { ...origin, license: 'ARR' }
    expect(remix({ license: 'CC-BY-4.0', ownItem: false, origin: arr })).toEqual({
      allowed: false,
      reason: 'all_rights_reserved',
    })
  })

  it('refuses a licence more restrictive than the origin', () => {
    expect(remix({ license: 'ARR', ownItem: false, origin })).toEqual({
      allowed: false,
      reason: 'more_restrictive',
    })
  })

  it('refuses the own item and a missing origin', () => {
    expect(remix({ license: 'CC-BY-4.0', ownItem: true, origin }).allowed).toBe(false)
    expect(remix({ license: 'CC-BY-4.0', ownItem: false, origin: null })).toEqual({
      allowed: false,
      reason: 'missing_origin',
    })
  })

  it('sends an all-rights item to a local duplicate instead of a remix', () => {
    expect(duplicateRoute('ARR')).toBe('local_copy')
    expect(duplicateRoute('CC0')).toBe('remix_with_credit')
  })
})
