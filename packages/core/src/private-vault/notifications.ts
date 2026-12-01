/**
 * Notifications about encrypted things (ENC-400 to ENC-405, ENC-408, ENC-409). Pure policy:
 * what a vault notification may carry, what the push provider sees, what the locked screen
 * shows, which surface each event uses, and what the settings page and the limits say.
 * Nothing here holds or returns key material, and no text ever names an item or a person.
 */

const ok = <T>(value: T): Verdict<T> => ({ ok: true, value })
const no = <T = never>(denial: NotificationDenial): Verdict<T> => ({ ok: false, denial })

export type NotificationDenial =
  'field_not_allowed' | 'kind_not_allowed' | 'no_wake_when_off' | 'item_reference'

export type Verdict<T> = { ok: true; value: T } | { ok: false; denial: NotificationDenial }

// ---------------------------------------------------------------------------------------
// What a notification may carry (ENC-400)
// ---------------------------------------------------------------------------------------

export type VaultNotificationKind =
  | 'sync'
  | 'conflict'
  | 'share'
  | 'key-change'
  | 'device-removal'
  | 'sign-in-needed'
  | 'recovery-request'

/** ENC-400 rule 1: the event kind, a count and a timestamp, and nothing else. */
export const VAULT_NOTIFICATION_FIELDS = ['kind', 'count', 'at'] as const

export type VaultNotificationField = (typeof VAULT_NOTIFICATION_FIELDS)[number]

export interface VaultNotification {
  kind: VaultNotificationKind
  /** How many items need attention; a count is the most a notification may say. */
  count: number
  /** When the event happened on the device. */
  at: number
}

/** A payload holding anything outside the allow list is refused, not trimmed (rule 1). */
export function buildVaultNotification(input: Record<string, unknown>): Verdict<VaultNotification> {
  for (const key of Object.keys(input))
    if (!(VAULT_NOTIFICATION_FIELDS as readonly string[]).includes(key))
      return no('field_not_allowed')
  const kind = input.kind
  if (typeof kind !== 'string' || !isVaultNotificationKind(kind)) return no('kind_not_allowed')
  const count = input.count
  const at = input.at
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0)
    return no('field_not_allowed')
  if (typeof at !== 'number' || !Number.isFinite(at)) return no('field_not_allowed')
  return ok({ kind, count, at })
}

export function isVaultNotificationKind(value: string): value is VaultNotificationKind {
  return (
    value === 'sync' ||
    value === 'conflict' ||
    value === 'share' ||
    value === 'key-change' ||
    value === 'device-removal' ||
    value === 'sign-in-needed' ||
    value === 'recovery-request'
  )
}

/**
 * ENC-400 rules 2 and 6: the payload is built on the device and the text is a local
 * template key, so the server never needs the person's language or the shown text.
 */
export const NOTIFICATION_TEXT_SOURCE = 'device' as const

export function templateKey(kind: VaultNotificationKind, count: number): string {
  return count > 1 ? `vault.notify.${kind}.many` : `vault.notify.${kind}.one`
}

/** ENC-400 rule 5: the server learns that a wake was sent, and nothing about the text. */
export function serverLearns(kind: VaultNotificationKind): {
  wake: true
  text: false
  count: false
} {
  void kind
  return { wake: true, text: false, count: false }
}

/** ENC-400 rule 3: a sync notification says the vault updated and references no item. */
export function syncNotification(at: number): VaultNotification {
  return { kind: 'sync', count: 0, at }
}

/** ENC-400 rule 4: a conflict notification carries the number of items, never titles. */
export function conflictNotification(itemsNeedingAttention: number, at: number): VaultNotification {
  return { kind: 'conflict', count: Math.max(0, Math.trunc(itemsNeedingAttention)), at }
}

// ---------------------------------------------------------------------------------------
// The push payload and the provider (ENC-401)
// ---------------------------------------------------------------------------------------

/** ENC-401 rule 1: the provider sees a wake signal with no text. */
export const PROVIDER_WAKE_BODY = '{}'

/** ENC-401 rule 2: where the platform demands text, one generic string for every event. */
export const PROVIDER_FALLBACK_TEXT = 'Learning Hub'

export interface ProviderPayload {
  body: string
  text?: string
}

/** The exact bytes the provider receives; a field added later changes this and fails a test. */
export function providerPayload(platformRequiresText: boolean): ProviderPayload {
  return platformRequiresText
    ? { body: PROVIDER_WAKE_BODY, text: PROVIDER_FALLBACK_TEXT }
    : { body: PROVIDER_WAKE_BODY }
}

/** ENC-401 rule 5: the provider's message id is never stored beside the event. */
export function storesProviderMessageId(): false {
  return false
}

/** ENC-401 rule 3 and 4: no id and no size field ever reaches the payload. */
export function payloadForbiddenFields(): readonly string[] {
  return ['itemId', 'workspaceId', 'personId', 'size', 'title', 'body', 'sharer']
}

/** ENC-401 rule 6: notifications off means no wake, and the vault still syncs when opened. */
export function shouldWakeDevice(notificationsOff: boolean): boolean {
  return !notificationsOff
}

export function syncsWhenOpened(notificationsOff: boolean): true {
  void notificationsOff
  return true
}

// ---------------------------------------------------------------------------------------
// What shows on a locked screen (ENC-402)
// ---------------------------------------------------------------------------------------

/** ENC-402: three levels, from the default down to the app name alone. */
export type LockScreenLevel = 'full' | 'kind-only' | 'app-name-only'

export const LOCK_SCREEN_DEFAULT: LockScreenLevel = 'full'

/** ENC-402 rule 1: the default names the app and the event kind, with no count. */
export function lockedScreenText(
  kind: VaultNotificationKind,
  level: LockScreenLevel,
): string | null {
  // ENC-402 rule 6: a key change never appears on the locked screen.
  if (kind === 'key-change') return null
  if (level === 'app-name-only') return 'vault.lock.app-name'
  if (level === 'kind-only') return `vault.lock.${kind}`
  return `vault.lock.${kind}.with-app`
}

/** ENC-402 rule 4: a count never reaches the locked screen, whatever the level. */
export function lockedScreenShowsCount(): false {
  return false
}

/** ENC-402 rule 3: the level is per device and stored locally. */
export const LOCK_SCREEN_SETTING_SCOPE = 'device' as const

/** ENC-402 rule 5: the platform preview is outside the app's control, and the text says so. */
export function platformPreviewOutOfControl(): true {
  return true
}

/** ENC-402 rule 7: the choice is kept across an app update. */
export function lockScreenSettingSurvivesUpdate(level: LockScreenLevel): LockScreenLevel {
  return level
}

// ---------------------------------------------------------------------------------------
// A shared vault (ENC-404)
// ---------------------------------------------------------------------------------------

/** ENC-404 rule 2: the vault name is opt in, so the default hides it. */
export const SHOW_VAULT_NAMES_DEFAULT = false

export interface SharedVaultNotice {
  showVaultName: boolean
  vaultName?: string
}

/** ENC-404 rule 1: the notice names the vault only when the person asked for that. */
export function sharedVaultNotice(notice: SharedVaultNotice): {
  template: string
  vaultName?: string
} {
  if (!notice.showVaultName || !notice.vaultName) return { template: 'vault.notify.shared-vault' }
  return { template: 'vault.notify.shared-vault.named', vaultName: notice.vaultName }
}

/** ENC-404 rule 3: the person who made the change is never named in a notification. */
export function noticeNamesPerson(): false {
  return false
}

/** ENC-404 rule 4: an item the person lost access to produces no notification. */
export function noticeForItem(lostAccess: boolean): Verdict<true> {
  return lostAccess ? no('item_reference') : ok(true)
}

/** ENC-404 rule 5: a new share says an item is available, with no title and no sharer. */
export function newShareNotice(): { template: string; title: null; sharer: null } {
  return { template: 'vault.notify.new-item', title: null, sharer: null }
}

/** ENC-404 rule 6: the in app list is behind the lock, so it may show names. */
export function inAppListMayShowNames(): true {
  return true
}

// ---------------------------------------------------------------------------------------
// Key changes, removals and lockout (ENC-405)
// ---------------------------------------------------------------------------------------

export type VaultNoticeSurface = 'lock-screen' | 'in-app' | 'full-screen' | 'none'

/** Where each event may appear, per ENC-405 rules 1 to 4. */
export function noticeSurface(kind: VaultNotificationKind): VaultNoticeSurface {
  switch (kind) {
    case 'key-change':
      // ENC-405 rule 1: in app after unlock, never on the locked screen.
      return 'in-app'
    case 'device-removal':
      // ENC-405 rule 2: a full screen state on the next open.
      return 'full-screen'
    case 'sign-in-needed':
      // ENC-405 rule 4: sent, because the person must act, and it carries no reason.
      return 'lock-screen'
    case 'recovery-request':
      return 'lock-screen'
    default:
      return 'lock-screen'
  }
}

/** ENC-405 rule 3: a failed unlock attempt count never produces a notification. */
export function failedUnlockNotice(): VaultNoticeSurface {
  return 'none'
}

/** ENC-405 rule 4: the sign in notification carries no reason. */
export function signInNotice(): { kind: 'sign-in-needed'; reason: null } {
  return { kind: 'sign-in-needed', reason: null }
}

/** ENC-405 rule 5: the security message path is separate, and cannot be turned off. */
export const SECURITY_MESSAGE_PATH = 'security-message' as const

export function securityMessagesCanBeDisabled(): false {
  return false
}

/** ENC-405 rule 6: a device is named by its label, never by location. */
export function deviceLabel(label: string | null | undefined): string {
  const trimmed = typeof label === 'string' ? label.trim() : ''
  return trimmed.length > 0 ? trimmed : 'vault.device.generic-label'
}

export function deviceNoticeIncludesLocation(): false {
  return false
}

/** ENC-405 rule 7: a removed device is never notified about its own removal. */
export function notifySelfAboutRemoval(deviceIsTheTarget: boolean): boolean {
  return !deviceIsTheTarget
}

// ---------------------------------------------------------------------------------------
// Turning notifications off (ENC-408)
// ---------------------------------------------------------------------------------------

export interface VaultNotificationPrefs {
  /** ENC-408 rule 1: off stops every vault wake on this device and nothing else. */
  enabled: boolean
  /** ENC-408 rule 4: the choice is per device. */
  scope: 'device'
  lockScreen: LockScreenLevel
  /** ENC-404 rule 1: whether the vault name may appear. */
  showVaultNames: boolean
  /** ENC-403 rule 2: quiet hours are on unless the person turns them off. */
  quietHoursOff: boolean
  /** ENC-403 rule 4: an optional fixed delivery hour, 0 to 23. */
  deliveryHour: number | null
}

export const DEFAULT_NOTIFICATION_PREFS: VaultNotificationPrefs = {
  enabled: true,
  scope: 'device',
  lockScreen: LOCK_SCREEN_DEFAULT,
  showVaultNames: SHOW_VAULT_NAMES_DEFAULT,
  quietHoursOff: false,
  deliveryHour: null,
}

/** ENC-408 rule 6: in app notices still appear after unlock when wakes are off. */
export function inAppNoticesStillShow(): true {
  return true
}

/** ENC-408 rule 7: the server learns nothing about the choice beyond the absence of wakes. */
export function serverLearnsChoice(): false {
  return false
}

/** ENC-408 rule 2: security email is unaffected by the off switch. */
export function securityMailUnaffected(enabled: boolean): true {
  void enabled
  return true
}

/** ENC-408 rule 3: the one sentence names the conflict case. */
export const OFF_SENTENCE_TEMPLATE = 'vault.notify.off.sentence'

// ---------------------------------------------------------------------------------------
// What notifications cannot protect (ENC-409)
// ---------------------------------------------------------------------------------------

export type NotificationLimit =
  | 'silence-is-ambiguous'
  | 'platform-preview'
  | 'wake-timing'
  | 'email-delivery'
  | 'removed-device'
  | 'forwarded-or-captured'
  | 'security-wins'

/** ENC-409: the seven limits the settings page shows at the bottom. */
export const VAULT_NOTIFICATION_LIMITS: readonly NotificationLimit[] = [
  'silence-is-ambiguous',
  'platform-preview',
  'wake-timing',
  'email-delivery',
  'removed-device',
  'forwarded-or-captured',
  'security-wins',
]

/**
 * ENC-409 rule 7: no notification setting weakens encryption, so a conflict between a
 * convenience request and a security rule resolves for the security rule.
 */
export function resolvesForSecurity(): 'security' {
  return 'security'
}
