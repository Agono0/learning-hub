/**
 * The permission catalog as a contract (PRM-060, PRM-061, PRM-063): every id has an entry, the
 * version is stated, grant steps cover every platform an entry ships on, a capability that cannot be
 * queried is always manual, push waits on notifications, and stored prefs from before a new id still
 * parse.
 */
import { describe, expect, it } from 'vitest'
import {
  CATALOG_VERSION,
  PERMISSION_CATALOG,
  PERMISSION_IDS,
  PERMISSION_PLATFORMS,
  permissionBlockedBy,
  statusForPermission,
} from '../src/permissions/index'
import { parsePermissionPrefs } from '../src/permissions/permissions.schema'

describe('the catalog', () => {
  it('has an entry for every id and states its version', () => {
    expect(Object.keys(PERMISSION_CATALOG).sort()).toEqual([...PERMISSION_IDS].sort())
    expect(CATALOG_VERSION).toBeGreaterThan(0)
  })

  it('gives grant steps for every platform an entry ships on', () => {
    for (const id of PERMISSION_IDS) {
      const def = PERMISSION_CATALOG[id]
      for (const platform of def.platforms) {
        expect(def.grantSteps[platform], `${id} on ${platform}`).toBeDefined()
        expect(def.grantSteps[platform]!.length).toBeGreaterThan(0)
      }
      for (const platform of Object.keys(def.grantSteps)) {
        expect(PERMISSION_PLATFORMS).toContain(platform)
      }
    }
  })

  it('names at least one feature each and keeps impact inside 1 to 4', () => {
    for (const id of PERMISSION_IDS) {
      const def = PERMISSION_CATALOG[id]
      expect(def.enables.length).toBeGreaterThan(0)
      expect(def.deniedImpact.length).toBeGreaterThan(0)
      expect(def.impact).toBeGreaterThanOrEqual(1)
      expect(def.impact).toBeLessThanOrEqual(4)
    }
  })
})

describe('the rules around a status', () => {
  it('reports manual for a capability that cannot be queried', () => {
    expect(PERMISSION_CATALOG.exact_alarms.canQuery).toBe(false)
    expect(statusForPermission('exact_alarms', 'granted')).toBe('manual')
    expect(statusForPermission('notifications', undefined)).toBe('undetermined')
    expect(statusForPermission('notifications', 'granted')).toBe('granted')
  })

  it('makes push wait on notifications', () => {
    expect(permissionBlockedBy('push', {})).toBe('notifications')
    expect(permissionBlockedBy('push', { notifications: 'denied' })).toBe('notifications')
    expect(permissionBlockedBy('push', { notifications: 'granted' })).toBeNull()
    expect(permissionBlockedBy('notifications', {})).toBeNull()
  })

  it('parses prefs stored before a new id existed', () => {
    const prefs = parsePermissionPrefs({
      decisions: { notifications: 'never', a_permission_that_was_removed: 'ask_now' },
      lastAskedAt: { notifications: '2026-11-01T00:00:00Z' },
    })
    expect(prefs.decisions.notifications).toBe('never')
    expect(Object.keys(prefs.decisions)).toEqual(['notifications'])
    expect(parsePermissionPrefs(null).decisions).toEqual({})
  })
})

describe('a claim about a manual permission', () => {
  it('records the time as a claim and never as a status', async () => {
    const { claimManualPermission, manualClaimAt } = await import('../src/permissions/index')
    const prefs = { decisions: {}, lastAskedAt: {} }
    const claimed = claimManualPermission(prefs, 'exact_alarms', '2026-11-30T07:00:00Z')
    expect(manualClaimAt(claimed, 'exact_alarms')).toBe('2026-11-30T07:00:00Z')
    // It is not a decision, so nothing downstream can read it as permission.
    expect(claimed.decisions).toEqual({})
  })

  it('ignores a claim for a capability that can be queried', async () => {
    const { claimManualPermission, manualClaimAt } = await import('../src/permissions/index')
    const claimed = claimManualPermission(
      { decisions: {}, lastAskedAt: {} },
      'notifications',
      'now',
    )
    expect(manualClaimAt(claimed, 'notifications')).toBeNull()
  })
})
