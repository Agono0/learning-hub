/**
 * The vault session: unlock states, the auto lock, the app lock, quick lock, signing out, and what a
 * browser tab can and cannot keep (spec 27.04, 27.05, 27.07, 27.08, 27.40, 27.53 and 27.89,
 * ENC-031, ENC-041, ENC-042, ENC-047, ENC-064, ENC-076, ENC-079, ENC-390, ENC-394 to ENC-399,
 * ENC-521, ENC-523, ENC-524, ENC-525 and ENC-529).
 *
 * The key is a module scoped value that is never written anywhere. Everything here is the rule for
 * when it is dropped and what the person sees afterwards; the timers, the storage and the screens are
 * the caller's job, so the behaviour can be tested in node.
 *
 * The choices here are the spec's per device choices and stop at 15 minutes, inside the 30 minute range
 * that `relock.ts` clamps the idle period to, so a choice taken here can be passed to the native policy
 * without being silently shortened.
 */

export class SessionError extends Error {
  constructor(public readonly code: SessionErrorCode) {
    super(code)
    this.name = 'SessionError'
  }
}

export type SessionErrorCode = 'bad_step_order' | 'key_reached_a_storage_api' | 'bad_lock_choice'

// ---------------------------------------------------------------------------------------------
// Unlock states (ENC-031)
// ---------------------------------------------------------------------------------------------

export type UnlockState = 'locked' | 'unlocking' | 'unlocked' | 'failed'

export interface SessionSnapshot {
  state: UnlockState
  /** The attempt counter the failed screen shows (ENC-031 rule 4). */
  attempt: number
  /** The cool-down the failed screen counts down, from ENC-044. */
  coolDownMs: number
}

export type UnlockEvent =
  | { type: 'unlock_requested' }
  | { type: 'unlock_succeeded' }
  | { type: 'unlock_failed'; attempt: number; coolDownMs: number }
  | { type: 'cancel' }
  | { type: 'lock' }

/** Every app start is locked, and a reload is an app start (ENC-031 rules 1 and 5). */
export function initialSession(): SessionSnapshot {
  return { state: 'locked', attempt: 0, coolDownMs: 0 }
}

/**
 * The state machine. A second request while unlocking is ignored rather than queued, so a double tap
 * cannot start two derivations (ENC-031 rule 6).
 */
export function reduceUnlock(snapshot: SessionSnapshot, event: UnlockEvent): SessionSnapshot {
  switch (event.type) {
    case 'unlock_requested':
      return snapshot.state === 'unlocking' || snapshot.state === 'unlocked'
        ? snapshot
        : { ...snapshot, state: 'unlocking', coolDownMs: 0 }
    case 'cancel':
      return snapshot.state === 'unlocking' ? { ...snapshot, state: 'locked' } : snapshot
    case 'unlock_succeeded':
      return snapshot.state === 'unlocking' ? { ...snapshot, state: 'unlocked' } : snapshot
    case 'unlock_failed':
      return snapshot.state === 'unlocking'
        ? { state: 'failed', attempt: event.attempt, coolDownMs: event.coolDownMs }
        : snapshot
    case 'lock':
      return { state: 'locked', attempt: snapshot.attempt, coolDownMs: 0 }
    default:
      return snapshot
  }
}

/** Only an unlocked vault reads a field value (ENC-031 rule 1). */
export function canReadField(state: UnlockState): boolean {
  return state === 'unlocked'
}

/** While locked, an item shows its title and its kind and nothing else (ENC-031 rule 1). */
export function lockedItemView(item: { title: string; kind: string; body: string }): {
  title: string
  kind: string
} {
  return { title: item.title, kind: item.kind }
}

/** A reload returns to locked, because the key was never persisted (ENC-031 rule 5, ENC-521 rule 1). */
export function reloadState(attempt = 0): SessionSnapshot {
  return { state: 'locked', attempt, coolDownMs: 0 }
}

// ---------------------------------------------------------------------------------------------
// The auto lock (ENC-041)
// ---------------------------------------------------------------------------------------------

/**
 * The four spec choices, plus the web client's shorter 2 minute option (ENC-395 rule 5). There is no 60
 * minute choice: the shipped native policy clamps the idle period to 30 minutes, so a longer choice
 * would be silently shortened.
 */
export type AutoLockChoice = 1 | 2 | 5 | 15 | 'immediately'

export const AUTO_LOCK_CHOICES: readonly AutoLockChoice[] = [1, 5, 15, 'immediately']
export const AUTO_LOCK_DEFAULT: AutoLockChoice = 5

/** A background period shorter than this does not lock, so copying a value costs no re-unlock (ENC-041 rule 2). */
export const AUTO_LOCK_GRACE_MS = 30_000

export function normalizeAutoLock(raw: unknown): AutoLockChoice {
  return (AUTO_LOCK_CHOICES as readonly unknown[]).includes(raw)
    ? (raw as AutoLockChoice)
    : AUTO_LOCK_DEFAULT
}

/** The idle period for a choice. `immediately` locks as soon as the vault view closes (ENC-041 rule 3). */
export function autoLockMs(choice: AutoLockChoice): number {
  if (choice === 'immediately') return 0
  if (!(AUTO_LOCK_CHOICES as readonly unknown[]).includes(choice))
    throw new SessionError('bad_lock_choice')
  return choice * 60_000
}

/** Only a vault interaction resets the timer; reading a page does not keep the vault open (ENC-041 rule 1). */
export function resetsAutoLock(interaction: 'vault' | 'app' | 'none'): boolean {
  return interaction === 'vault'
}

/**
 * Elapsed time that a clock change cannot extend: the monotonic counter wins where there is one, and
 * the wall clock fallback is clamped at zero so a backward jump cannot buy time (ENC-041 rule 5).
 */
export function elapsedMs(input: {
  fromMono: number | null
  nowMono: number | null
  fromWall: number
  nowWall: number
}): number {
  if (input.nowMono !== null && input.fromMono !== null) {
    return Math.max(0, input.nowMono - input.fromMono)
  }
  return Math.max(0, input.nowWall - input.fromWall)
}

export function shouldAutoLock(
  choice: AutoLockChoice,
  lastVaultInteraction: { mono: number | null; wall: number },
  now: { mono: number | null; wall: number },
): boolean {
  const limit = autoLockMs(choice)
  if (limit === 0) return true
  const elapsed = elapsedMs({
    fromMono: lastVaultInteraction.mono,
    nowMono: now.mono,
    fromWall: lastVaultInteraction.wall,
    nowWall: now.wall,
  })
  return elapsed >= limit
}

/** Locking clears the data key and the search index (ENC-041 rule 6). */
export const LOCK_CLEARS = ['data_key', 'search_index'] as const

export function lockClears(): readonly string[] {
  return LOCK_CLEARS
}

// ---------------------------------------------------------------------------------------------
// Hidden, backgrounded and focus loss (ENC-042)
// ---------------------------------------------------------------------------------------------

export interface HiddenState {
  hiddenSinceMono: number | null
}

export function emptyHidden(): HiddenState {
  return { hiddenSinceMono: null }
}

/** A visibility change to hidden starts the grace timer (ENC-042 rule 1). */
export function onVisibility(state: HiddenState, visible: boolean, nowMono: number): HiddenState {
  if (visible) return { hiddenSinceMono: null }
  return state.hiddenSinceMono === null ? { hiddenSinceMono: nowMono } : state
}

export type HiddenDecision = 'stay_unlocked' | 'lock'

/** Within the grace period the view comes back unlocked; beyond it the vault locks (ENC-042 rules 1 and 5). */
export function onReturn(
  state: HiddenState,
  nowMono: number,
  graceMs = AUTO_LOCK_GRACE_MS,
): HiddenDecision {
  if (state.hiddenSinceMono === null) return 'stay_unlocked'
  return nowMono - state.hiddenSinceMono >= graceMs ? 'lock' : 'stay_unlocked'
}

/** The attempt counter is reset by a hidden lock, so the next failure starts from a clean count (ENC-042 rule 5). */
export function attemptsAfterHiddenLock(): number {
  return 0
}

/** A modal open at lock time is dismissed, so a half filled form does not sit behind the lock (ENC-042 rule 6). */
export function lockDismissesModal(): true {
  return true
}

/** Content is unmounted on lock, never hidden with CSS (ENC-042 rule 3). */
export function contentOnLock(): 'unmount' {
  return 'unmount'
}

/** Android sets the secure flag while unlocked so the task switcher shows a blank card (ENC-042 rule 2). */
export function secureFlagWhileUnlocked(platform: 'android' | 'ios' | 'web'): boolean {
  return platform === 'android'
}

/** A screenshot by the person is allowed; a screen recording is not detected and the settings say so (ENC-042 rule 4). */
export const CAPTURE_RULES = { screenshot: 'allowed', recording: 'not_detected' } as const

// ---------------------------------------------------------------------------------------------
// What the app lock protects (ENC-047)
// ---------------------------------------------------------------------------------------------

export type AppLockScope = 'vault' | 'app'

export function normalizeAppLockScope(raw: unknown): AppLockScope {
  return raw === 'app' ? 'app' : 'vault'
}

/** The two routes that stay open in whole app mode: the lock screen and the settings recovery path. */
export const ALWAYS_OPEN_ROUTES = ['lock', 'settings/recovery'] as const

/** The vault is always gated; whole app mode gates every other route too (ENC-047 rules 1 and 2). */
export function requiresUnlock(scope: AppLockScope, route: string): boolean {
  if (route === 'vault' || route.startsWith('vault/')) return true
  if (scope !== 'app') return false
  return !(ALWAYS_OPEN_ROUTES as readonly string[]).includes(route)
}

/** Turning the whole app lock on or off needs the PIN (ENC-047 rule 4). */
export function scopeChangeNeedsPin(): true {
  return true
}

/** A lock gates the interface and is not encryption, and the settings text says so (ENC-047 rule 5). */
export function lockIsEncryption(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// When every key is lost (ENC-064)
// ---------------------------------------------------------------------------------------------

export const LOCK_SCREEN_ACTIONS = ['use_recovery_key', 'forgot_everything'] as const

export function lockScreenActions(): readonly string[] {
  return LOCK_SCREEN_ACTIONS
}

/** No support action, server key or admin role decrypts a vault (ENC-064 rule 3). */
export function supportCanDecrypt(): false {
  return false
}

/** No recovery email exists, because a link would be a second way in (ENC-064 rule 6). */
export function recoveryEmailExists(): false {
  return false
}

/** The only remaining copy is an export made earlier, read with its own passphrase (ENC-064 rule 5). */
export function remainingCopies(): readonly string[] {
  return ['an_export_made_earlier']
}

export const RESET_CONFIRM_WORD = 'DELETE'

/** A reset needs the typed confirmation, because the data is gone afterwards (ENC-064 rule 4). */
export function resetConfirmed(typed: string): boolean {
  return typed.trim() === RESET_CONFIRM_WORD
}

// ---------------------------------------------------------------------------------------------
// Quick lock (ENC-076)
// ---------------------------------------------------------------------------------------------

/** The shortcut, shown in the menu item (ENC-076 rule 1). */
export function quickLockShortcut(platform: 'windows' | 'linux' | 'macos'): string {
  return platform === 'macos' ? 'Cmd+Shift+L' : 'Ctrl+Shift+L'
}

/** The action works from any route, including settings (ENC-076 rule 5). */
export function quickLockFromAnyRoute(): true {
  return true
}

/** Quick lock clears the key, the search index and a clipboard that still holds a vault value (ENC-076 rule 3). */
export const QUICK_LOCK_CLEARS = ['data_key', 'search_index', 'clipboard_if_vault_value'] as const

export interface QuickLockAvailability {
  menu: true
  shortcut: boolean
  note: string | null
}

/** A platform that reserves the shortcut shows the menu action only and says so (ENC-076 rule 6). */
export function quickLockAvailability(shortcutReserved: boolean): QuickLockAvailability {
  return shortcutReserved
    ? { menu: true, shortcut: false, note: 'shortcut_unavailable_on_this_platform' }
    : { menu: true, shortcut: true, note: null }
}

/** Locking with an open vault form discards its unsaved values and warns once, before the first time (ENC-076 rule 4). */
export function quickLockWithOpenForm(
  hasUnsavedValues: boolean,
  warnedBefore: boolean,
): {
  discard: boolean
  warnFirst: boolean
} {
  if (!hasUnsavedValues) return { discard: false, warnFirst: false }
  return { discard: true, warnFirst: !warnedBefore }
}

// ---------------------------------------------------------------------------------------------
// Key material in the browser build (ENC-079)
// ---------------------------------------------------------------------------------------------

/** Every sink the key may never reach (ENC-079 rules 1, 3 and 4). */
export const FORBIDDEN_KEY_SINKS = [
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'cookie',
  'url',
  'postMessage',
  'BroadcastChannel',
  'serviceWorker',
] as const

export function assertKeyNotStored(sink: string): void {
  if ((FORBIDDEN_KEY_SINKS as readonly string[]).includes(sink)) {
    throw new SessionError('key_reached_a_storage_api')
  }
}

/** Closing the tab loses the key, and the UI does not try to restore it (ENC-079 rule 2). */
export function tabCloseLosesKey(): true {
  return true
}

/** A service worker handles sync payloads only and never receives the key (ENC-079 rule 3). */
export function serviceWorkerReceivesKey(): false {
  return false
}

/** A reload during an unlock shows the lock screen and leaves the attempt counter unchanged (ENC-079 rule 5). */
export function reloadDuringUnlock(attempt: number): SessionSnapshot {
  return { state: 'locked', attempt, coolDownMs: 0 }
}

// ---------------------------------------------------------------------------------------------
// Signing out (ENC-390)
// ---------------------------------------------------------------------------------------------

/** The fixed order (ENC-390 rule 1). */
export const SIGN_OUT_STEPS = [
  'end_session',
  'zero_keys',
  'delete_decrypted_cache',
  'clear_ui_state',
] as const

export type SignOutStep = (typeof SIGN_OUT_STEPS)[number]

export interface StepOutcome {
  step: SignOutStep
  ok: boolean
}

export interface SignOutResult {
  /** True only when all four steps reported success (ENC-390 rule 2). */
  complete: boolean
  /** The steps that ran, in order, up to and including the first failure. */
  ran: StepOutcome[]
  failedStep: SignOutStep | null
  /** A failure keeps the person signed in with an error rather than half out. */
  signedOut: boolean
  /** The debug log record, kept for seven days (ENC-390 Data). */
  record: { at: number; steps: StepOutcome[] } | null
}

/**
 * Run the four steps in their fixed order and stop at the first failure.
 *
 * The caller supplies what each step did; this decides whether the sign out counts as done. A step
 * list out of order is refused rather than reordered, so a caller cannot accidentally zero keys before
 * the session ended.
 */
export function runSignOut(outcomes: readonly StepOutcome[], at = 0): SignOutResult {
  const order = outcomes.map((o) => o.step)
  for (let i = 0; i < order.length; i++) {
    if (order[i] !== SIGN_OUT_STEPS[i]) throw new SessionError('bad_step_order')
  }
  const ran: StepOutcome[] = []
  for (const outcome of outcomes) {
    ran.push(outcome)
    if (!outcome.ok) {
      return {
        complete: false,
        ran,
        failedStep: outcome.step,
        signedOut: false,
        record: null,
      }
    }
  }
  const complete = ran.length === SIGN_OUT_STEPS.length
  return {
    complete,
    ran,
    failedStep: null,
    signedOut: complete,
    record: complete ? { at, steps: ran } : null,
  }
}

/** The device key stays on the device, wrapped, because a sign out is not a removal (ENC-390 rule 3). */
export function signOutKeepsDeviceKey(): true {
  return true
}

/** Encrypted content may stay, because without the key it is unreadable, and the vault says so (ENC-390 rule 4). */
export function encryptedContentMayStay(): true {
  return true
}

/** Signing out of the account signs out of the vault in the same action (ENC-390 rule 5). */
export function accountSignOutEndsVault(): true {
  return true
}

/** A server triggered sign out, such as a revoked session, runs the same four steps (ENC-390 rule 6). */
export function serverSignOutUsesSameSteps(): true {
  return true
}

/** The next unlock needs the PIN or the platform authentication, with no remembered shortcut (ENC-390 rule 7). */
export function nextUnlockNeedsPin(): true {
  return true
}

// ---------------------------------------------------------------------------------------------
// Removing the device versus signing out (ENC-394)
// ---------------------------------------------------------------------------------------------

/** Removal deletes the wrapped key, the encrypted store and the write queue (ENC-394 rule 2). */
export const REMOVAL_DELETES = ['wrapped_device_key', 'encrypted_store', 'write_queue'] as const

/** A removal from another device runs the four sign out steps and then the delete (ENC-394 rule 3). */
export function remoteRemovalSteps(): readonly string[] {
  return [...SIGN_OUT_STEPS, 'delete']
}

/** The difference is one sentence at the point of choice, not in a help page (ENC-394 rule 4). */
export const CHOICE_SENTENCES = [
  'device.signout.keeps_device',
  'device.remove.deletes_everything',
] as const

/** A removed device can enrol again, starting a new key ceremony (ENC-394 rule 5). */
export function removedDeviceCanEnrolAgain(): true {
  return true
}

/** A device with unsent writes warns before removal and offers the recovery view (ENC-394 rule 6). */
export function removalWithUnsentWrites(count: number): { warn: boolean; offerRecovery: boolean } {
  return { warn: count > 0, offerRecovery: count > 0 }
}

/** Neither action deletes the account or the vault on the server (ENC-394 rule 7). */
export function removalDeletesAccount(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// The web client (ENC-395, ENC-521, ENC-523, ENC-524, ENC-525)
// ---------------------------------------------------------------------------------------------

/** Vault pages are never cached (ENC-395 rule 1). */
export const VAULT_CACHE_HEADERS = { 'Cache-Control': 'no-store' } as const

/** A tab hidden this long locks the vault (ENC-395 rule 3). */
export const WEB_HIDDEN_LOCK_MS = 15 * 60_000

/** The web client offers a shorter 2 minute timeout as well (ENC-395 rule 5). */
export const WEB_LOCK_CHOICES: readonly AutoLockChoice[] = [2, 5, 15, 'immediately']

/** Closing the tab ends the session and the keys go with the page (ENC-395 rule 4). */
export function webTabCloseEndsSession(): true {
  return true
}

/** A page restored by the browser's own session restore comes back locked (ENC-395 rule 6). */
export function webRestoredPageState(): 'locked' {
  return 'locked'
}

/** The web client never offers a remember this device option for the vault (ENC-395 rule 7). */
export function webRememberDeviceOffered(): false {
  return false
}

export type TabEvent = 'reload' | 'discard' | 'tab_close' | 'back_forward' | 'tab_show'

export interface TabRestore {
  state: UnlockState
  /** No handle is ever reconstructed, so nothing is restored from storage (ENC-521 rule 1, ENC-523 rule 2). */
  handleRestored: false
  /** Work in flight when the tab went away is reported as not completed (ENC-523 rule 3). */
  inFlight: 'not_completed' | null
  /** A pending write stays pending and is reconciled on the next unlock (ENC-523 rule 4). */
  pendingWrites: 'reconcile_on_unlock' | null
  /** A reload during an unsaved edit offers draft recovery before the lock screen (ENC-521 rule 4). */
  offerDraftRecovery: boolean
  /** The lock screen renders before any item content, so no plaintext flashes (ENC-521 rule 5). */
  lockScreenBeforeContent: true
}

export function tabRestore(
  event: TabEvent,
  opts: { attempt?: number; hasDraft?: boolean; inFlight?: boolean; pendingWrites?: boolean } = {},
): TabRestore {
  const base: TabRestore = {
    state: 'locked',
    handleRestored: false,
    inFlight: null,
    pendingWrites: null,
    offerDraftRecovery: false,
    lockScreenBeforeContent: true,
  }
  if (event === 'tab_close') return base
  if (event === 'reload' || event === 'back_forward' || event === 'tab_show') {
    return { ...base, offerDraftRecovery: Boolean(opts.hasDraft) }
  }
  return {
    ...base,
    inFlight: opts.inFlight ? 'not_completed' : null,
    pendingWrites: opts.pendingWrites ? 'reconcile_on_unlock' : null,
  }
}

/**
 * A page restored from the back and forward cache is treated as a new load: content only when the
 * handle is still there and the timeout has not passed (ENC-525 rules 1, 2 and 3).
 */
export function backForwardView(input: { handlePresent: boolean; withinTimeout: boolean }): {
  view: 'content' | 'lock_screen'
  reason: 'within_timeout' | 'past_timeout' | 'no_handle'
} {
  if (!input.handlePresent) return { view: 'lock_screen', reason: 'no_handle' }
  if (!input.withinTimeout) return { view: 'lock_screen', reason: 'past_timeout' }
  return { view: 'content', reason: 'within_timeout' }
}

/** The check runs before the first paint of item content (ENC-525 rule 4). */
export function restoreCheckBeforePaint(): true {
  return true
}

/** The app never keeps a tab alive to protect the key, because a browser may discard it anyway (ENC-523 rule 7). */
export function keepAliveForKey(): false {
  return false
}

/** A tab never asks another tab to decrypt, so no cross tab message carries plaintext (ENC-524 rule 2). */
export function crossTabDecryption(): false {
  return false
}

/** Closing one tab leaves the other unlocked (ENC-524 rule 3). */
export function closingOneTabLocksTheOther(): false {
  return false
}

/** A deep link into an item survives the lock screen and keeps its destination (ENC-524 rule 5). */
export function deepLinkSurvivesLock(): true {
  return true
}

/** Two tabs writing the same item follow the normal conflict rules rather than a silent overwrite (ENC-524 rule 6). */
export function tabWriteConflictRule(): 'sync_conflict_rules' {
  return 'sync_conflict_rules'
}

/** What signing out cannot do (ENC-399). */
export const SIGN_OUT_LIMITS = [
  'cannot_reach_a_copy_someone_already_saw',
  'cannot_clear_every_back_forward_cache',
  'cannot_delete_files_already_downloaded',
  'cannot_zero_a_key_the_platform_copied',
  'cannot_undo_an_unlocked_compromised_device',
  'cannot_help_a_forgotten_pin',
  'a_security_rule_beats_a_faster_sign_out',
] as const

export function signOutLimits(): readonly string[] {
  return SIGN_OUT_LIMITS
}

/** What the browser client cannot promise (ENC-529). */
export const BROWSER_TAB_LIMITS = [
  'cannot_protect_from_an_extension_or_injected_script',
  'cannot_stay_unlocked_across_a_reload',
  'cannot_block_a_screenshot_or_a_copy',
  'cannot_decrypt_offline_without_an_unlocked_tab',
  'cannot_promise_a_non_extractable_key_is_unreachable_by_a_browser_flaw',
  'cannot_protect_against_a_compromised_browser_build',
  'a_security_rule_beats_a_smoother_web_session',
] as const

export function browserTabLimits(): readonly string[] {
  return BROWSER_TAB_LIMITS
}
