/**
 * Permissions domain tests — catalog integrity, readiness math, calm
 * onboarding decisions, and persistence-shape hardening.
 */
import { describe, expect, it } from 'vitest'
import {
  PERMISSION_CATALOG,
  PERMISSION_IDS,
  PERMISSION_STATUSES,
  emptySnapshot,
  isActionable,
  isSettled,
  manualClaimAt,
  mergeSnapshot,
  nextPermissionToAsk,
  permissionReadiness,
  permissionSummaryLine,
  shouldOfferPrompt,
  type PermissionPromptPrefs,
  type PermissionSnapshot,
} from '../src/permissions'

import * as core from '../src/index'
import { parsePermissionPrefs, withDecision } from '../src/permissions/permissions.schema'

const FRESH: PermissionPromptPrefs = { decisions: {}, lastAskedAt: {} }

describe('permission catalog integrity', () => {
  it('has a unique, non-empty id set', () => {
    expect(new Set(PERMISSION_IDS).size).toBe(PERMISSION_IDS.length)
    expect(PERMISSION_IDS.length).toBeGreaterThanOrEqual(4)
  })

  it('documents every entry completely (honest-denial rule)', () => {
    for (const id of PERMISSION_IDS) {
      const def = PERMISSION_CATALOG[id]
      expect(def.title.length).toBeGreaterThan(0)
      expect(def.summary.length).toBeGreaterThan(10)
      expect(def.deniedImpact.length).toBeGreaterThan(0)
      expect(def.enables.length).toBeGreaterThan(0)
      expect(def.platforms.length).toBeGreaterThan(0)
      // Manual permissions must have manual grant steps; promptable ones may rely on the OS dialog.
      if (!def.canRequest) {
        for (const platform of def.platforms) {
          expect(def.grantSteps[platform]?.length ?? 0).toBeGreaterThan(0)
        }
      }
    }
  })

  it('reports notifications as promptable everywhere and battery as manual-only', () => {
    expect(PERMISSION_CATALOG.notifications.canQuery).toBe(true)
    expect(PERMISSION_CATALOG.notifications.canRequest).toBe(true)
    expect(PERMISSION_CATALOG.battery_optimization.canRequest).toBe(false)
    expect(PERMISSION_CATALOG.battery_optimization.canQuery).toBe(false)
    expect(PERMISSION_CATALOG.exact_alarms.platforms).toEqual(['android'])
    expect(PERMISSION_CATALOG.push.platforms).toEqual(['web'])
  })

  it('impact values match the display order (calm onboarding invariant)', () => {
    const impacts = PERMISSION_IDS.map((id) => PERMISSION_CATALOG[id].impact)
    for (let i = 1; i < impacts.length; i++) {
      expect(impacts[i]).toBeGreaterThanOrEqual(impacts[i - 1]!)
    }
  })
})

describe('isSettled / isActionable', () => {
  it('granted and unsupported are settled; denied, manual and undetermined are actionable', () => {
    expect(isSettled('granted')).toBe(true)
    expect(isSettled('unsupported')).toBe(true)
    expect(isSettled('denied')).toBe(false)
    expect(isSettled('undetermined')).toBe(false)

    expect(isActionable('notifications', 'denied')).toBe(true)
    expect(isActionable('notifications', 'manual')).toBe(true)
    expect(isActionable('notifications', 'granted')).toBe(false)
    // exact_alarms is manual-only: actionable only on its platform vocabulary
    expect(isActionable('exact_alarms', 'manual')).toBe(true)
  })
})

describe('shouldOfferPrompt (3-day throttle + decision record)', () => {
  const NOW = new Date('2026-01-10T12:00:00Z')

  it('offers undetermined promptable permissions by default', () => {
    expect(shouldOfferPrompt('notifications', 'undetermined', FRESH, NOW)).toBe(true)
  })

  it('never offers for granted, denied, unsupported or manual statuses', () => {
    for (const status of PERMISSION_STATUSES) {
      if (status === 'undetermined') continue
      expect(shouldOfferPrompt('notifications', status, FRESH, NOW)).toBe(false)
    }
  })

  it('respects "later" and "never" decisions', () => {
    expect(
      shouldOfferPrompt(
        'notifications',
        'undetermined',
        withDecision(FRESH, 'notifications', 'later'),
        NOW,
      ),
    ).toBe(false)
    expect(
      shouldOfferPrompt(
        'notifications',
        'undetermined',
        withDecision(FRESH, 'notifications', 'never'),
        NOW,
      ),
    ).toBe(false)
  })

  it('re-offers "ask_now" only after the 3-day throttle', () => {
    const asked = withDecision(FRESH, 'notifications', 'ask_now', new Date('2026-01-09T12:00:00Z'))
    expect(shouldOfferPrompt('notifications', 'undetermined', asked, NOW)).toBe(false)
    const later = new Date('2026-01-13T12:00:01Z')
    expect(shouldOfferPrompt('notifications', 'undetermined', asked, later)).toBe(true)
  })

  it('never offers manual capabilities (no OS dialog exists)', () => {
    expect(shouldOfferPrompt('battery_optimization', 'undetermined', FRESH, NOW)).toBe(false)
  })
})

describe('nextPermissionToAsk — one ask at a time, impact order', () => {
  it('picks the highest-impact promptable permission first (notifications)', () => {
    expect(nextPermissionToAsk(emptySnapshot(), FRESH, new Date('2026-01-10T12:00:00Z'))).toBe(
      'notifications',
    )
  })

  it('returns null when everything is granted', () => {
    const granted: PermissionSnapshot = {
      notifications: 'granted',
      push: 'granted',
      exact_alarms: 'granted',
      battery_optimization: 'granted',
      local_network: 'granted',
      nearby_devices: 'granted',
    }
    expect(nextPermissionToAsk(granted, FRESH)).toBeNull()
  })

  it('returns null when the only candidate was dismissed', () => {
    const webSnapshot: PermissionSnapshot = {
      notifications: 'undetermined',
      push: 'undetermined',
      exact_alarms: 'unsupported',
      battery_optimization: 'unsupported',
      local_network: 'unsupported',
      nearby_devices: 'unsupported',
    }
    const dismissed = withDecision(FRESH, 'notifications', 'never')
    dismissed.decisions.push = 'never'
    expect(nextPermissionToAsk(webSnapshot, dismissed, new Date('2026-01-10T12:00:00Z'))).toBeNull()
  })

  it('falls through to the next candidate when the first is denied', () => {
    const webSnapshot: PermissionSnapshot = {
      notifications: 'denied',
      push: 'undetermined',
      exact_alarms: 'unsupported',
      battery_optimization: 'unsupported',
    }
    expect(nextPermissionToAsk(webSnapshot, FRESH, new Date('2026-01-10T12:00:00Z'))).toBe('push')
  })

  it('never asks for unsupported platform capabilities', () => {
    const androidSnapshot: PermissionSnapshot = {
      notifications: 'granted',
      push: 'unsupported',
      exact_alarms: 'manual',
      battery_optimization: 'manual',
      local_network: 'unsupported',
      nearby_devices: 'manual',
    }
    expect(nextPermissionToAsk(androidSnapshot, FRESH)).toBeNull()
  })
})

describe('permissionReadiness + summary line', () => {
  it('counts granted/applicable and lists blocked features', () => {
    const webSnapshot: PermissionSnapshot = {
      notifications: 'granted',
      push: 'denied',
      exact_alarms: 'unsupported',
      battery_optimization: 'unsupported',
      local_network: 'unsupported',
      nearby_devices: 'unsupported',
    }
    const r = permissionReadiness(webSnapshot)
    expect(r.grantedCount).toBe(1)
    expect(r.applicableCount).toBe(2)
    expect(r.actionable).toContain('push')
    expect(r.blockedFeatures).toContain('Offline reminder delivery')
  })

  it('summary line is honest in every state', () => {
    const all: PermissionSnapshot = {
      notifications: 'granted',
      push: 'granted',
      exact_alarms: 'granted',
      battery_optimization: 'granted',
      local_network: 'granted',
      nearby_devices: 'granted',
    }
    expect(permissionSummaryLine(all)).toBe('All permissions granted')
    expect(permissionSummaryLine(emptySnapshot())).toContain('of 6 granted')
    const bare = permissionSummaryLine({})
    expect(bare).toContain('0 of 6 granted')
    expect(bare).toContain('pending')
  })
})

describe('snapshot merge & prefs parsing hardening', () => {
  it('mergeSnapshot fills unknown ids and drops foreign ones', () => {
    const merged = mergeSnapshot({ notifications: 'granted' }, { push: 'denied' })
    expect(merged.notifications).toBe('granted')
    expect(merged.push).toBe('denied')
    expect(merged.exact_alarms).toBe('undetermined')
    expect(merged.battery_optimization).toBe('undetermined')
    // Foreign ids (a newer/older catalog version) never enter the snapshot.
    const cleaned = mergeSnapshot(emptySnapshot(), {
      foreign: 'granted',
    } as unknown as PermissionSnapshot)
    expect(Object.keys(cleaned).every((k) => PERMISSION_IDS.includes(k as never))).toBe(true)
  })

  it('parsePermissionPrefs survives corrupt storage', () => {
    expect(parsePermissionPrefs(null)).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
    expect(parsePermissionPrefs('garbage')).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
    expect(
      parsePermissionPrefs({ decisions: { notifications: 'never' } }).decisions.notifications,
    ).toBe('never')
    // Unknown ids / bad values are rejected wholesale (zod), not partially applied
    expect(parsePermissionPrefs({ decisions: { weird_id: 'never' } }).decisions).toEqual({})
  })

  it('withDecision dates an ask and a "later", and leaves "never" undated', () => {
    const now = new Date('2026-01-10T12:00:00Z')
    // "later" carries its own date: without one the three days it promises could never start.
    expect(withDecision(FRESH, 'notifications', 'later', now).lastAskedAt).toEqual({
      notifications: now.toISOString(),
    })
    const asked = withDecision(FRESH, 'notifications', 'ask_now', now)
    expect(asked.decisions.notifications).toBe('ask_now')
    expect(asked.lastAskedAt.notifications).toBe(now.toISOString())
    // never does not overwrite an existing ask stamp
    const then = withDecision(asked, 'notifications', 'never', new Date('2026-01-11T00:00:00Z'))
    expect(then.lastAskedAt.notifications).toBe(now.toISOString())
  })

  it('"later" comes back after three days and not before', () => {
    const now = new Date('2026-01-10T12:00:00Z')
    const later = withDecision(FRESH, 'notifications', 'later', now)
    expect(shouldOfferPrompt('notifications', 'undetermined', later, now)).toBe(false)
    const twoDays = new Date('2026-01-12T12:00:00Z')
    expect(shouldOfferPrompt('notifications', 'undetermined', later, twoDays)).toBe(false)
    const threeDays = new Date('2026-01-13T12:00:01Z')
    expect(shouldOfferPrompt('notifications', 'undetermined', later, threeDays)).toBe(true)
  })

  it('a second "later" after the wait becomes "never"', () => {
    const now = new Date('2026-01-10T12:00:00Z')
    const first = withDecision(FRESH, 'notifications', 'later', now)
    const again = withDecision(first, 'notifications', 'later', new Date('2026-01-14T12:00:00Z'))
    expect(again.decisions.notifications).toBe('never')
    const muchLater = new Date('2026-06-01T00:00:00Z')
    expect(shouldOfferPrompt('notifications', 'undetermined', again, muchLater)).toBe(false)
  })

  it('a second "later" before the wait is still just "later"', () => {
    const now = new Date('2026-01-10T12:00:00Z')
    const first = withDecision(FRESH, 'notifications', 'later', now)
    const again = withDecision(first, 'notifications', 'later', new Date('2026-01-11T12:00:00Z'))
    expect(again.decisions.notifications).toBe('later')
    expect(again.lastAskedAt.notifications).toBe('2026-01-11T12:00:00.000Z')
  })

  it('keeps a stored manual claim when a decision is recorded', () => {
    const now = new Date('2026-01-10T12:00:00Z')
    const claimed: PermissionPromptPrefs = {
      decisions: {},
      lastAskedAt: {},
      claims: { exact_alarms: '2026-01-01T00:00:00.000Z' },
    }
    const after = withDecision(claimed, 'notifications', 'never', now)
    // A decision is not a statement about any other permission's claim.
    expect(after.claims).toEqual({ exact_alarms: '2026-01-01T00:00:00.000Z' })
    expect(manualClaimAt(after, 'exact_alarms')).toBe('2026-01-01T00:00:00.000Z')
  })

  it('keeps a claim on the path where a second "later" becomes "never"', () => {
    const claimed: PermissionPromptPrefs = {
      decisions: {},
      lastAskedAt: {},
      claims: { exact_alarms: '2026-01-01T00:00:00.000Z' },
    }
    const first = withDecision(claimed, 'notifications', 'later', new Date('2026-01-10T12:00:00Z'))
    const again = withDecision(first, 'notifications', 'later', new Date('2026-01-14T12:00:00Z'))
    expect(again.decisions.notifications).toBe('never')
    expect(again.claims).toEqual({ exact_alarms: '2026-01-01T00:00:00.000Z' })
  })

  it('a "later" with no date on it is offered once more instead of hiding forever', () => {
    const legacy = { decisions: { notifications: 'later' as const }, lastAskedAt: {} }
    expect(shouldOfferPrompt('notifications', 'undetermined', legacy, new Date())).toBe(true)
  })
})

describe('public surface parity', () => {
  it('is re-exported from the package root', () => {
    expect(core.PERMISSION_CATALOG).toBe(PERMISSION_CATALOG)
    expect(typeof core.nextPermissionToAsk).toBe('function')
    expect(typeof core.permissionReadiness).toBe('function')
  })
})
