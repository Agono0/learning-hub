import { describe, expect, it } from 'vitest'
import {
  DEFAULT_NOTIFICATION_PREFS,
  LOCK_SCREEN_DEFAULT,
  NOTIFICATION_TEXT_SOURCE,
  OFF_SENTENCE_TEMPLATE,
  PROVIDER_FALLBACK_TEXT,
  PROVIDER_WAKE_BODY,
  SECURITY_MESSAGE_PATH,
  SHOW_VAULT_NAMES_DEFAULT,
  VAULT_NOTIFICATION_FIELDS,
  VAULT_NOTIFICATION_LIMITS,
  buildVaultNotification,
  conflictNotification,
  deviceLabel,
  deviceNoticeIncludesLocation,
  failedUnlockNotice,
  inAppListMayShowNames,
  inAppNoticesStillShow,
  lockedScreenShowsCount,
  lockedScreenText,
  lockScreenSettingSurvivesUpdate,
  newShareNotice,
  noticeForItem,
  noticeNamesPerson,
  noticeSurface,
  notifySelfAboutRemoval,
  payloadForbiddenFields,
  platformPreviewOutOfControl,
  providerPayload,
  resolvesForSecurity,
  securityMailUnaffected,
  securityMessagesCanBeDisabled,
  serverLearns,
  serverLearnsChoice,
  sharedVaultNotice,
  shouldWakeDevice,
  signInNotice,
  storesProviderMessageId,
  syncNotification,
  syncsWhenOpened,
  templateKey,
} from '../src/private-vault/notifications'
import {
  BATCH_CLOCK_SOURCE,
  NOTIFICATION_BATCH_MS,
  QUIET_END_HOUR,
  QUIET_START_HOUR,
  batchingRemovesTimingSignal,
  inQuietHours,
  roundedLabel,
  sendsEmptyWake,
  shouldSendWake,
  wakeCarriesSaveTime,
  withinDeliveryWindow,
} from '../src/private-vault/notification-timing'
import {
  SECURITY_MAIL_EVENTS,
  SECURITY_MAIL_FIELDS,
  SECURITY_MAIL_LINK,
  addressChangeNeedsConfirmation,
  bodyIsPersonalised,
  bounceSurfacedInApp,
  buildSecurityMail,
  mailContainsSignInLink,
  mailDigestAllowed,
  mailForbiddenFields,
  mailLinkRequiresFreshSignIn,
  mailMayNameItems,
  mailsPerEvent,
  securityMailCanBeDisabled,
  templateKeyFor,
} from '../src/private-vault/security-mail'

describe('what a notification may carry (ENC-400)', () => {
  it('allows only the kind, a count and a time', () => {
    expect([...VAULT_NOTIFICATION_FIELDS]).toEqual(['kind', 'count', 'at'])
    expect(buildVaultNotification({ kind: 'conflict', count: 2, at: 1 })).toEqual({
      ok: true,
      value: { kind: 'conflict', count: 2, at: 1 },
    })
  })

  it('refuses a title, a body or a person name', () => {
    for (const extra of ['title', 'body', 'personName', 'itemId'])
      expect(buildVaultNotification({ kind: 'sync', count: 0, at: 1, [extra]: 'x' })).toEqual({
        ok: false,
        denial: 'field_not_allowed',
      })
  })

  it('refuses an unknown kind and a bad count', () => {
    expect(buildVaultNotification({ kind: 'party', count: 0, at: 1 })).toEqual({
      ok: false,
      denial: 'kind_not_allowed',
    })
    expect(buildVaultNotification({ kind: 'sync', count: -1, at: 1 })).toEqual({
      ok: false,
      denial: 'field_not_allowed',
    })
  })

  it('builds on the device and keeps the text local', () => {
    expect(NOTIFICATION_TEXT_SOURCE).toBe('device')
    expect(templateKey('conflict', 1)).toBe('vault.notify.conflict.one')
    expect(templateKey('conflict', 4)).toBe('vault.notify.conflict.many')
  })

  it('tells the server only that a wake was sent', () => {
    expect(serverLearns('conflict')).toEqual({ wake: true, text: false, count: false })
  })

  it('says a sync happened and counts conflicts without titles', () => {
    expect(syncNotification(5)).toEqual({ kind: 'sync', count: 0, at: 5 })
    expect(conflictNotification(3, 5)).toEqual({ kind: 'conflict', count: 3, at: 5 })
    expect(conflictNotification(-2, 5).count).toBe(0)
  })
})

describe('the push payload and the provider (ENC-401)', () => {
  it('sends a wake signal with no text', () => {
    expect(PROVIDER_WAKE_BODY).toBe('{}')
    expect(providerPayload(false)).toEqual({ body: '{}' })
  })

  it('uses one generic string where the platform demands text', () => {
    expect(providerPayload(true)).toEqual({ body: '{}', text: PROVIDER_FALLBACK_TEXT })
  })

  it('never carries an id or a size', () => {
    expect(payloadForbiddenFields()).toContain('itemId')
    expect(payloadForbiddenFields()).toContain('size')
  })

  it('does not store the provider message id', () => {
    expect(storesProviderMessageId()).toBe(false)
  })

  it('stops the wake when notifications are off, and still syncs on open', () => {
    expect(shouldWakeDevice(true)).toBe(false)
    expect(shouldWakeDevice(false)).toBe(true)
    expect(syncsWhenOpened(true)).toBe(true)
  })
})

describe('what shows on a locked screen (ENC-402)', () => {
  it('defaults to the app name and the kind', () => {
    expect(LOCK_SCREEN_DEFAULT).toBe('full')
    expect(lockedScreenText('conflict', 'full')).toBe('vault.lock.conflict.with-app')
  })

  it('can be reduced to the kind alone or the app name alone', () => {
    expect(lockedScreenText('sync', 'kind-only')).toBe('vault.lock.sync')
    expect(lockedScreenText('sync', 'app-name-only')).toBe('vault.lock.app-name')
  })

  it('never shows a count and never shows a key change', () => {
    expect(lockedScreenShowsCount()).toBe(false)
    for (const level of ['full', 'kind-only', 'app-name-only'] as const)
      expect(lockedScreenText('key-change', level)).toBeNull()
  })

  it('states that the platform preview is outside the app and keeps the choice', () => {
    expect(platformPreviewOutOfControl()).toBe(true)
    expect(lockScreenSettingSurvivesUpdate('app-name-only')).toBe('app-name-only')
  })
})

describe('a shared vault (ENC-404)', () => {
  it('hides the vault name unless the person asked for it', () => {
    expect(SHOW_VAULT_NAMES_DEFAULT).toBe(false)
    expect(sharedVaultNotice({ showVaultName: false, vaultName: 'Family' })).toEqual({
      template: 'vault.notify.shared-vault',
    })
    expect(sharedVaultNotice({ showVaultName: true, vaultName: 'Family' })).toEqual({
      template: 'vault.notify.shared-vault.named',
      vaultName: 'Family',
    })
  })

  it('never names a person and never announces a lost item', () => {
    expect(noticeNamesPerson()).toBe(false)
    expect(noticeForItem(true)).toEqual({ ok: false, denial: 'item_reference' })
    expect(noticeForItem(false)).toEqual({ ok: true, value: true })
  })

  it('says only that a new item is available', () => {
    expect(newShareNotice()).toEqual({
      template: 'vault.notify.new-item',
      title: null,
      sharer: null,
    })
  })

  it('may show names in the in app list, which sits behind the lock', () => {
    expect(inAppListMayShowNames()).toBe(true)
  })
})

describe('key changes, removals and lockout (ENC-405)', () => {
  it('keeps a key change in app and a removal as a full screen state', () => {
    expect(noticeSurface('key-change')).toBe('in-app')
    expect(noticeSurface('device-removal')).toBe('full-screen')
    expect(noticeSurface('sync')).toBe('lock-screen')
  })

  it('sends nothing for a failed unlock attempt', () => {
    expect(failedUnlockNotice()).toBe('none')
  })

  it('sends a sign in notice with no reason', () => {
    expect(signInNotice()).toEqual({ kind: 'sign-in-needed', reason: null })
  })

  it('keeps the security message path separate and unswitchable', () => {
    expect(SECURITY_MESSAGE_PATH).toBe('security-message')
    expect(securityMessagesCanBeDisabled()).toBe(false)
    expect(securityMailUnaffected(false)).toBe(true)
  })

  it('names a device by its label, never by location', () => {
    expect(deviceLabel('Ahmed laptop')).toBe('Ahmed laptop')
    expect(deviceLabel('  ')).toBe('vault.device.generic-label')
    expect(deviceLabel(null)).toBe('vault.device.generic-label')
    expect(deviceNoticeIncludesLocation()).toBe(false)
  })

  it('never notifies a device about its own removal', () => {
    expect(notifySelfAboutRemoval(true)).toBe(false)
    expect(notifySelfAboutRemoval(false)).toBe(true)
  })
})

describe('turning notifications off (ENC-408)', () => {
  it('starts on, per device, with the vault name hidden', () => {
    expect(DEFAULT_NOTIFICATION_PREFS).toEqual({
      enabled: true,
      scope: 'device',
      lockScreen: 'full',
      showVaultNames: false,
      quietHoursOff: false,
      deliveryHour: null,
    })
  })

  it('keeps in app notices and leaves the server uninformed', () => {
    expect(inAppNoticesStillShow()).toBe(true)
    expect(serverLearnsChoice()).toBe(false)
    expect(OFF_SENTENCE_TEMPLATE).toBe('vault.notify.off.sentence')
  })
})

describe('timing is metadata too (ENC-403)', () => {
  const base = {
    now: 1_000_000,
    localHour: 12,
    lastWakeAt: null,
    enabled: true,
    quietHoursOff: false,
    deliveryHour: null,
  }

  it('batches to one wake per five minutes', () => {
    expect(NOTIFICATION_BATCH_MS).toBe(300_000)
    expect(shouldSendWake({ ...base, lastWakeAt: base.now - 60_000 })).toEqual({
      send: false,
      reason: 'batched',
      label: 'minutes-ago',
    })
    expect(shouldSendWake({ ...base, lastWakeAt: base.now - 300_000 }).send).toBe(true)
  })

  it('holds wakes in quiet hours unless the person turned them off', () => {
    expect(QUIET_START_HOUR).toBe(22)
    expect(QUIET_END_HOUR).toBe(7)
    expect(inQuietHours(23, false)).toBe(true)
    expect(inQuietHours(3, false)).toBe(true)
    expect(inQuietHours(7, false)).toBe(false)
    expect(inQuietHours(23, true)).toBe(false)
    expect(shouldSendWake({ ...base, localHour: 23 })).toEqual({
      send: false,
      reason: 'quiet-hours',
      label: 'just-now',
    })
  })

  it('collapses into a fixed delivery window', () => {
    expect(shouldSendWake({ ...base, localHour: 9, deliveryHour: 8 }).reason).toBe('window-pending')
    expect(shouldSendWake({ ...base, localHour: 8, deliveryHour: 8 }).send).toBe(true)
    expect(withinDeliveryWindow(9, null)).toBe(true)
    expect(withinDeliveryWindow(9, 8)).toBe(false)
  })

  it('stops everything when notifications are off', () => {
    expect(shouldSendWake({ ...base, enabled: false })).toEqual({
      send: false,
      reason: 'off',
      label: 'just-now',
    })
  })

  it('rounds the label and never carries a save time', () => {
    expect(roundedLabel(30_000)).toBe('just-now')
    expect(roundedLabel(5 * 60_000)).toBe('minutes-ago')
    expect(roundedLabel(3 * 3_600_000)).toBe('hours-ago')
    expect(wakeCarriesSaveTime()).toBe(false)
    expect(sendsEmptyWake()).toBe(false)
    expect(batchingRemovesTimingSignal()).toBe(false)
    expect(BATCH_CLOCK_SOURCE).toBe('device')
  })
})

describe('email about vault events (ENC-406)', () => {
  it('uses email only for four security events', () => {
    expect([...SECURITY_MAIL_EVENTS]).toEqual([
      'new-device',
      'device-removal',
      'key-rotation',
      'recovery-request',
    ])
    expect([...SECURITY_MAIL_FIELDS]).toEqual(['event', 'deviceLabel', 'at'])
    expect(buildSecurityMail({ event: 'new-device', deviceLabel: 'Ahmed laptop', at: 1 })).toEqual({
      ok: true,
      value: { event: 'new-device', deviceLabel: 'Ahmed laptop', at: 1 },
    })
  })

  it('refuses an item, a title or a count', () => {
    for (const extra of ['itemId', 'title', 'count', 'actorName'])
      expect(
        buildSecurityMail({ event: 'key-rotation', deviceLabel: 'Phone', at: 1, [extra]: 'x' }),
      ).toEqual({ ok: false, denial: 'field_not_allowed' })
    expect(buildSecurityMail({ event: 'party', deviceLabel: 'Phone', at: 1 })).toEqual({
      ok: false,
      denial: 'event_not_allowed',
    })
    expect(mailMayNameItems()).toBe(false)
    expect(mailForbiddenFields()).toContain('count')
  })

  it('links to the account page, which needs a fresh sign in', () => {
    expect(SECURITY_MAIL_LINK).toBe('/account')
    expect(mailContainsSignInLink()).toBe(false)
    expect(mailLinkRequiresFreshSignIn()).toBe(true)
  })

  it('sends one message per event with no digest', () => {
    expect(mailsPerEvent()).toBe(1)
    expect(mailDigestAllowed()).toBe(false)
  })

  it('cannot be turned off, but the address can change with confirmation', () => {
    expect(securityMailCanBeDisabled()).toBe(false)
    expect(addressChangeNeedsConfirmation()).toBe(true)
  })

  it('uses one template per event and adds nothing personal', () => {
    expect(templateKeyFor('device-removal')).toBe('vault.mail.device-removal')
    expect(bodyIsPersonalised()).toBe(false)
  })

  it('surfaces a bounce in app', () => {
    expect(bounceSurfacedInApp(true)).toBe(true)
    expect(bounceSurfacedInApp(false)).toBe(false)
  })
})

describe('what notifications cannot protect (ENC-409)', () => {
  it('states the seven limits', () => {
    expect(VAULT_NOTIFICATION_LIMITS).toEqual([
      'silence-is-ambiguous',
      'platform-preview',
      'wake-timing',
      'email-delivery',
      'removed-device',
      'forwarded-or-captured',
      'security-wins',
    ])
  })

  it('resolves a conflict for the security rule', () => {
    expect(resolvesForSecurity()).toBe('security')
  })
})
