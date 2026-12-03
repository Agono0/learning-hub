import { describe, expect, it } from 'vitest'
import {
  BADGE_CAP,
  BURST_THRESHOLD,
  NOTIFICATION_CHANNELS,
  PER_CLASS_HOURLY_CAP,
  REASK_WINDOW_MS,
  SYNC_THROTTLE_MS,
  alarmScheduleMode,
  applyInlineAction,
  badgeConsistent,
  badgeSupported,
  channelImportance,
  computeBadge,
  coordinateCrossDevice,
  countsAsDelivered,
  decideDelivery,
  detectRevocation,
  deviceOnlyMarker,
  fallbackChannel,
  groupKey,
  isTimeSensitiveClass,
  lockScreenContent,
  mayAskPermission,
  mayBypassQuietHours,
  mayPromiseDelivery,
  payloadCarriesContent,
  reconcileChannel,
  recoverPush,
  routeTap,
  runtimePermissionRequired,
  shouldCollapseBurst,
  summaryCount,
  suppressedSurface,
} from '../src/platform-notifications'

describe('channels', () => {
  it('has the four mirrored groups with stable English ids (PLAT-180 rules 1, 2, 4)', () => {
    expect(NOTIFICATION_CHANNELS).toEqual(['reminders', 'sync', 'sharing', 'account'])
  })

  it('keeps sync silent by default (PLAT-180 rule 3)', () => {
    expect(channelImportance('sync')).toBe('low')
    expect(channelImportance('reminders')).toBe('default')
    expect(channelImportance('account')).toBe('default')
  })

  it('recreates missing channels and respects user changes forever (PLAT-722, PLAT-907)', () => {
    expect(reconcileChannel('reminders', null)).toEqual({ kind: 'recreate', channel: 'reminders' })
    expect(reconcileChannel('sync', { id: 'other' })).toEqual({ kind: 'recreate', channel: 'sync' })
    expect(reconcileChannel('reminders', { id: 'reminders' })).toEqual({ kind: 'keep' })
    expect(reconcileChannel('reminders', { id: 'reminders', userImportance: 'low' })).toEqual({
      kind: 'keep-user-importance',
    })
    expect(reconcileChannel('sync', { id: 'sync', userImportance: 'low' })).toEqual({
      kind: 'keep',
    })
  })

  it('routes deleted channels to a fallback, never silence (PLAT-907 rule 4)', () => {
    expect(fallbackChannel('sync')).toBe('reminders')
    expect(fallbackChannel('account')).toBe('account')
  })
})

describe('permission', () => {
  const base = {
    firstLaunch: false,
    hasReminderOrNotifyingFeature: true,
    lastAskedAt: null,
    deniedAt: null,
    skippedThisSession: false,
    now: 1_000_000_000,
  }

  it('never asks at first launch and only after a notifying feature exists (PLAT-181 rule 1)', () => {
    expect(mayAskPermission({ ...base, firstLaunch: true })).toBe(false)
    expect(mayAskPermission({ ...base, hasReminderOrNotifyingFeature: false })).toBe(false)
    expect(mayAskPermission(base)).toBe(true)
  })

  it('respects the 30-day re-ask window and the per-session skip (PLAT-181 rules 2 and 4)', () => {
    expect(mayAskPermission({ ...base, deniedAt: base.now - REASK_WINDOW_MS + 1 })).toBe(false)
    expect(mayAskPermission({ ...base, deniedAt: base.now - REASK_WINDOW_MS })).toBe(true)
    expect(mayAskPermission({ ...base, skippedThisSession: true })).toBe(false)
  })

  it('requires the runtime ask only on Android 13+ (PLAT-181 rule 3)', () => {
    expect(runtimePermissionRequired('android', 33)).toBe(true)
    expect(runtimePermissionRequired('android', 28)).toBe(false)
    expect(runtimePermissionRequired('ios')).toBe(true)
    expect(runtimePermissionRequired('web')).toBe(true)
  })

  it('promises delivery only when granted; denial never blocks features (PLAT-727)', () => {
    expect(mayPromiseDelivery('granted')).toBe(true)
    expect(mayPromiseDelivery('denied')).toBe(false)
    expect(mayPromiseDelivery('not-asked')).toBe(false)
  })

  it('detects revocation from events, never polling (PLAT-906 rule 1)', () => {
    expect(detectRevocation('denied', 'granted')).toEqual({ state: 'denied', revoked: true })
    expect(detectRevocation('granted', 'granted')).toEqual({ state: 'granted', revoked: false })
    expect(detectRevocation('denied', 'denied')).toEqual({ state: 'denied', revoked: false })
  })
})

describe('badge', () => {
  it('counts due and overdue only, capped at 99+ (PLAT-183 rules 1 and 4)', () => {
    expect(computeBadge(0)).toEqual({ count: 0, display: null, clamped: false })
    expect(computeBadge(7)).toEqual({ count: 7, display: '7', clamped: false })
    expect(computeBadge(150)).toEqual({ count: 99, display: '99+', clamped: false })
    expect(BADGE_CAP).toBe(99)
  })

  it('clamps out-of-range values and flags the log (PLAT-723 rule 2)', () => {
    expect(computeBadge(-3)).toEqual({ count: 0, display: null, clamped: true })
    expect(computeBadge(Number.NaN).clamped).toBe(true)
    expect(computeBadge(2.5).clamped).toBe(true)
  })

  it('degrades silently without badge support and treats mismatches as bugs (PLAT-517)', () => {
    expect(badgeSupported(false)).toBe(false)
    expect(badgeConsistent(4, 4)).toBe(true)
    expect(badgeConsistent(4, 5)).toBe(false)
  })
})

describe('delivery', () => {
  it('classifies only due reminders as time-sensitive (PLAT-182 rule 2, PLAT-515 rule 3)', () => {
    expect(isTimeSensitiveClass('reminder')).toBe(true)
    expect(isTimeSensitiveClass('sync')).toBe(false)
    expect(isTimeSensitiveClass('sharing')).toBe(false)
  })

  it('bypasses quiet hours only with per-class opt-in (PLAT-729 rule 3)', () => {
    expect(mayBypassQuietHours(['reminder'], 'reminder')).toBe(true)
    expect(mayBypassQuietHours([], 'reminder')).toBe(false)
    expect(mayBypassQuietHours(['sync'], 'reminder')).toBe(false)
  })

  it('throttles sync hourly and never caps reminders or critical classes', () => {
    const now = 10_000_000
    expect(decideDelivery('reminder', 99, now - 1, now)).toBe('post')
    expect(decideDelivery('security', 99, now - 1, now)).toBe('post')
    expect(decideDelivery('pairing', 99, now - 1, now)).toBe('post')
    expect(decideDelivery('sync', 0, now - SYNC_THROTTLE_MS + 1, now)).toBe('throttle')
    expect(decideDelivery('sync', 0, now - SYNC_THROTTLE_MS, now)).toBe('post')
    expect(decideDelivery('sync', 0, null, now)).toBe('post')
  })

  it('caps other classes per hour with logged drops (PLAT-726 rule 2)', () => {
    const now = 10_000_000
    expect(decideDelivery('sharing', PER_CLASS_HOURLY_CAP - 1, null, now)).toBe('post')
    expect(decideDelivery('sharing', PER_CLASS_HOURLY_CAP, null, now)).toBe('drop-logged')
  })

  it('collapses bursts into one summary (PLAT-726 rule 1)', () => {
    expect(shouldCollapseBurst(BURST_THRESHOLD)).toBe(false)
    expect(shouldCollapseBurst(BURST_THRESHOLD + 1)).toBe(true)
  })

  it('uses stable content-free group keys and honest summary counts (PLAT-516, PLAT-725)', () => {
    expect(groupKey('sync')).toBe('lh.sync')
    expect(summaryCount(3)).toBe(3)
    expect(summaryCount(-1)).toBe(0)
    expect(summaryCount(2.7)).toBe(2)
  })

  it('surfaces suppressed notifications in a catch-up view (PLAT-910 rule 4, PLAT-912 rule 4)', () => {
    expect(suppressedSurface()).toBe('catch-up-view')
  })

  it('degrades exact alarms to inexact windows with honest copy (PLAT-910 rule 1)', () => {
    expect(alarmScheduleMode(true)).toBe('exact')
    expect(alarmScheduleMode(false)).toBe('inexact-explained')
  })

  it('counts only shown deliveries, never OS handoffs or tests (PLAT-908)', () => {
    expect(countsAsDelivered('shown')).toBe(true)
    for (const notShown of [
      'focus-filtered',
      'battery-deferred',
      'handed-to-os',
      'test',
    ] as const) {
      expect(countsAsDelivered(notShown)).toBe(false)
    }
  })
})

describe('privacy', () => {
  it('sync never carries content in any mode (PLAT-520 rule 3)', () => {
    for (const setting of ['full', 'sender-only', 'hidden'] as const) {
      expect(lockScreenContent('sync', false, setting, false)).toBe('generic-count')
    }
  })

  it('follows the setting and defaults to hidden with app lock (PLAT-728 rule 2, PLAT-911)', () => {
    expect(lockScreenContent('reminder', false, 'full', false)).toBe('content')
    expect(lockScreenContent('reminder', false, 'full', true)).toBe('generic-count')
    expect(lockScreenContent('reminder', false, 'hidden', false)).toBe('generic-count')
    expect(lockScreenContent('reminder', false, 'sender-only', false)).toBe('sender-only')
  })

  it('redacts sensitive content by default (PLAT-911 rule 2)', () => {
    expect(lockScreenContent('reminder', true, 'full', false)).toBe('generic-count')
  })

  it('carries ids only where the platform allows (PLAT-911 rule 4)', () => {
    expect(payloadCarriesContent(true)).toBe(false)
    expect(payloadCarriesContent(false)).toBe(true)
  })

  it('marks device-only notifications clearly (PLAT-913 rule 3)', () => {
    expect(deviceOnlyMarker(true)).toBe('this-device-only')
    expect(deviceOnlyMarker(false)).toBe('coordinated')
  })
})

describe('actions', () => {
  it('routes taps to deep links, fallbacks or unlock (PLAT-518)', () => {
    expect(routeTap({ exists: true, deepLink: 'lh://deck/1' }, false)).toEqual({
      kind: 'deep-link',
      target: 'lh://deck/1',
    })
    expect(routeTap({ exists: false, deepLink: 'lh://deck/1' }, false)).toEqual({
      kind: 'fallback-view',
    })
    expect(routeTap({ exists: true, deepLink: 'lh://deck/1' }, true)).toEqual({
      kind: 'unlock-first',
      target: 'lh://deck/1',
    })
  })

  it('no-ops stale inline actions with a log (PLAT-724 rule 2)', () => {
    expect(applyInlineAction(true)).toBe('applied')
    expect(applyInlineAction(false)).toBe('stale-noop-logged')
  })

  it('coordinates across devices and never silences (PLAT-913)', () => {
    const base = {
      actioned: false,
      duplicate: false,
      platformAllowsDedupe: true,
      coordinationReachable: true,
    }
    expect(coordinateCrossDevice({ ...base, actioned: true })).toBe('dismiss-on-peers')
    expect(coordinateCrossDevice({ ...base, duplicate: true })).toBe('dedupe')
    expect(coordinateCrossDevice({ ...base, duplicate: true, platformAllowsDedupe: false })).toBe(
      'post-independently',
    )
    expect(coordinateCrossDevice({ ...base, coordinationReachable: false })).toBe(
      'post-independently',
    )
    expect(coordinateCrossDevice(base)).toBe('post-independently')
  })

  it('recovers push failures with consent or in-app fallback (PLAT-909)', () => {
    expect(recoverPush({ sendFailed: false, expired: false })).toBe('healthy')
    expect(recoverPush({ sendFailed: true, expired: false })).toBe('in-app-fallback')
    expect(recoverPush({ sendFailed: true, expired: true })).toBe('resubscribe-with-consent')
  })
})
