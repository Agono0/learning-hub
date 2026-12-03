/**
 * Shared devices and kiosk sessions (spec 27.14 and 27.89, ENC-130 to ENC-139 and ENC-880 to ENC-889).
 *
 * A shared device belongs to nobody, so the vault keeps nothing there after the session: no unlock
 * record, no PIN, no key in browser storage, no remembered device. The setting is per device and off
 * by default, can be forced by a workspace policy, and leaving it needs a sign-out so a person cannot
 * turn it off mid-session and start persisting keys.
 *
 * This module holds the rules only. Storage and the surface are the caller's job; every function here
 * is pure so the behaviour can be tested in node.
 */

/** Idle time that ends a shared session (ENC-880 rule 2: five minutes of no input). */
export const SHARED_IDLE_MS = 5 * 60 * 1000

/** A hidden tab locks sooner than idle, because a hidden tab is a walked-away tab (ENC-882 rule 2). */
export const SHARED_HIDDEN_LOCK_MS = 30 * 1000

/** A focus loss shorter than this does not lock, so a quick window switch is not punished (ENC-134). */
export const FOCUS_LOSS_LOCK_MS = 60 * 1000

export interface SharedDeviceInput {
  /** What the person chose on the sign-in screen. Off by default. */
  chosen?: boolean
  /** A workspace policy forces the mode (ENC-130 rule 1). */
  forcedByPolicy?: boolean
}

export interface SharedSettings {
  /** True when the person chose it or a policy forces it. */
  enabled: boolean
  /** True when the person cannot turn it off themselves. */
  forced: boolean
  /** The unlock lifetime while shared. */
  idleMs: number
  /** How long a hidden tab may stay hidden before the vault locks. */
  hiddenLockMs: number
  /** Remembering the device for later joins is off and cannot be turned on (ENC-880 rule 3). */
  rememberDevice: boolean
  /** Copying a secret is refused while shared (ENC-881 rule 1). */
  copyAllowed: boolean
  /** The quick view that shows a secret without opening its item is off (ENC-881 rule 2). */
  quickView: boolean
  /** Losing window focus masks every revealed secret (ENC-888 rule 1). */
  maskOnFocusLoss: boolean
  /** Download, export and print of vault surfaces are refused (ENC-133). */
  exportAllowed: boolean
}

/** Resolve the setting for a session. */
export function sharedSettings(input: SharedDeviceInput = {}): SharedSettings {
  const enabled = Boolean(input.chosen) || Boolean(input.forcedByPolicy)
  return {
    enabled,
    forced: Boolean(input.forcedByPolicy),
    idleMs: enabled ? SHARED_IDLE_MS : Number.POSITIVE_INFINITY,
    hiddenLockMs: enabled ? SHARED_HIDDEN_LOCK_MS : Number.POSITIVE_INFINITY,
    rememberDevice: false,
    copyAllowed: !enabled,
    quickView: !enabled,
    maskOnFocusLoss: enabled,
    exportAllowed: !enabled,
  }
}

/** Turning the mode off is not offered mid-session (ENC-130 rule 6). */
export function canLeaveModeMidSession(): boolean {
  return false
}

export type SessionEndReason = 'sign_out' | 'tab_close' | 'reload' | 'idle' | 'screen_lock'

/** Every one of these ends a shared session rather than merely locking it (ENC-130 rule 4). */
export const SHARED_END_REASONS: readonly SessionEndReason[] = [
  'sign_out',
  'tab_close',
  'reload',
  'idle',
  'screen_lock',
]

export function endsSharedSession(reason: SessionEndReason): boolean {
  return SHARED_END_REASONS.includes(reason)
}

export interface LockInput {
  /** Milliseconds since the last input in the vault. */
  idleMs: number
  /** Milliseconds the tab has been hidden, or null when it is visible. */
  hiddenMs?: number | null
  /** Milliseconds since window focus was lost, or null when it has focus. */
  focusLostMs?: number | null
}

export type LockReason = 'idle' | 'hidden' | 'focus_lost' | null

/** What, if anything, locks the vault now (ENC-134, ENC-882). */
export function lockReasonFor(input: LockInput, settings: SharedSettings): LockReason {
  if (!settings.enabled) return null
  if (typeof input.hiddenMs === 'number' && input.hiddenMs >= settings.hiddenLockMs) return 'hidden'
  if (typeof input.focusLostMs === 'number' && input.focusLostMs >= FOCUS_LOSS_LOCK_MS)
    return 'focus_lost'
  if (input.idleMs >= settings.idleMs) return 'idle'
  return null
}

/**
 * The generation counter that discards a decryption that resolves after a lock (ENC-132 rule 5).
 * A lock bumps the counter, so any result carrying the old one is dropped.
 */
export function bumpGeneration(generation: number): number {
  return generation + 1
}

export function isStaleResult(resultGeneration: number, currentGeneration: number): boolean {
  return resultGeneration !== currentGeneration
}

/** What an end of session removes, and what it cannot (ENC-136). */
export const CLEARED_ON_END = [
  'vault_key',
  'decrypted_cache',
  'unlock_record',
  'session_storage_marker',
  'service_worker_vault_responses',
  'temporary_downloads',
] as const

export const LEFT_ON_DEVICE = [
  'browser_history',
  'browser_cache_of_other_pages',
  'operating_system_logs',
  'encrypted_local_copy',
] as const

export function clearedOnEnd(): readonly string[] {
  return CLEARED_ON_END
}

export function leftOnDevice(): readonly string[] {
  return LEFT_ON_DEVICE
}

/** One unlocked account at a time: a second unlock locks the first (ENC-138 rule 3, ENC-883 rule 1). */
export type AccountSwitch = 'same_account' | 'lock_first'

export function accountSwitchDecision(
  unlockedAccountId: string | null,
  requestedAccountId: string,
): AccountSwitch {
  if (unlockedAccountId === null || unlockedAccountId === requestedAccountId) return 'same_account'
  return 'lock_first'
}

/** A shared session is shown with its own label and a chip, never with an address (ENC-139 rule 1). */
export interface DeviceRowLabel {
  label: string
  shared: boolean
  addressShown: boolean
}

export function deviceRowLabel(label: string, shared: boolean): DeviceRowLabel {
  return { label, shared, addressShown: false }
}

/** A shared session can never be approved as a device for later joins (ENC-139 rule 4). */
export function canApproveAsDevice(shared: boolean): boolean {
  return !shared
}

/** A recovery on a shared device shows one warning and does not block (ENC-887). */
export interface SharedRecoveryWarning {
  shown: boolean
  blocking: boolean
  remedies: readonly string[]
}

export function recoveryWarning(shared: boolean): SharedRecoveryWarning {
  return shared
    ? { shown: true, blocking: false, remedies: ['print_the_new_key', 'remove_the_device_after'] }
    : { shown: false, blocking: false, remedies: [] }
}

/** What the setting cannot promise, stated rather than implied (ENC-889). */
export const SHARED_LIMITS = [
  'cannot_detect_a_shared_device',
  'cannot_keep_a_key_out_of_running_memory',
  'cannot_reach_browser_cache_history_or_platform_logs',
  'cannot_stop_a_screen_recorder',
  'cannot_erase_the_encrypted_copy_on_removal',
] as const

export function sharedLimits(): readonly string[] {
  return SHARED_LIMITS
}

/** The sign-in field is never pre-filled from the last session on a shared device (ENC-137). */
export function signInPrefill(shared: boolean, lastAccountHint: string | null): string | null {
  return shared ? null : lastAccountHint
}
