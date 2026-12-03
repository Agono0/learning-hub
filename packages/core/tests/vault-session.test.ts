/** The vault session: unlock states, locking, signing out and the browser tab (ENC-031 to ENC-079, ENC-390 to ENC-399, ENC-521 to ENC-529). */
import { describe, expect, it } from 'vitest'
import {
  ALWAYS_OPEN_ROUTES,
  AUTO_LOCK_CHOICES,
  AUTO_LOCK_DEFAULT,
  AUTO_LOCK_GRACE_MS,
  BROWSER_TAB_LIMITS,
  CAPTURE_RULES,
  CHOICE_SENTENCES,
  FORBIDDEN_KEY_SINKS,
  LOCK_CLEARS,
  LOCK_SCREEN_ACTIONS,
  QUICK_LOCK_CLEARS,
  REMOVAL_DELETES,
  RESET_CONFIRM_WORD,
  SIGN_OUT_LIMITS,
  SIGN_OUT_STEPS,
  VAULT_CACHE_HEADERS,
  WEB_HIDDEN_LOCK_MS,
  WEB_LOCK_CHOICES,
  accountSignOutEndsVault,
  assertKeyNotStored,
  attemptsAfterHiddenLock,
  autoLockMs,
  backForwardView,
  browserTabLimits,
  canReadField,
  closingOneTabLocksTheOther,
  contentOnLock,
  crossTabDecryption,
  deepLinkSurvivesLock,
  elapsedMs,
  emptyHidden,
  encryptedContentMayStay,
  initialSession,
  keepAliveForKey,
  lockClears,
  lockDismissesModal,
  lockIsEncryption,
  lockScreenActions,
  lockedItemView,
  nextUnlockNeedsPin,
  normalizeAppLockScope,
  normalizeAutoLock,
  onReturn,
  onVisibility,
  quickLockAvailability,
  quickLockFromAnyRoute,
  quickLockShortcut,
  quickLockWithOpenForm,
  reduceUnlock,
  reloadDuringUnlock,
  reloadState,
  remainingCopies,
  removalDeletesAccount,
  removalWithUnsentWrites,
  remoteRemovalSteps,
  removedDeviceCanEnrolAgain,
  requiresUnlock,
  resetsAutoLock,
  resetConfirmed,
  recoveryEmailExists,
  runSignOut,
  scopeChangeNeedsPin,
  secureFlagWhileUnlocked,
  serverSignOutUsesSameSteps,
  serviceWorkerReceivesKey,
  shouldAutoLock,
  signOutKeepsDeviceKey,
  signOutLimits,
  supportCanDecrypt,
  tabCloseLosesKey,
  tabRestore,
  tabWriteConflictRule,
  webRememberDeviceOffered,
  webRestoredPageState,
  webTabCloseEndsSession,
} from '../src/private-vault/session'

const at = (mono: number | null, wall = 0) => ({ mono, wall })

describe('unlock states (ENC-031)', () => {
  it('starts locked with no attempt', () => {
    expect(initialSession()).toEqual({ state: 'locked', attempt: 0, coolDownMs: 0 })
    expect(canReadField('locked')).toBe(false)
  })

  it('walks locked to unlocking to unlocked, and back to locked', () => {
    let s = reduceUnlock(initialSession(), { type: 'unlock_requested' })
    expect(s.state).toBe('unlocking')
    s = reduceUnlock(s, { type: 'unlock_succeeded' })
    expect(s.state).toBe('unlocked')
    expect(canReadField(s.state)).toBe(true)
    s = reduceUnlock(s, { type: 'lock' })
    expect(s.state).toBe('locked')
  })

  it('ignores a second request while unlocking, so a double tap starts one derivation', () => {
    const first = reduceUnlock(initialSession(), { type: 'unlock_requested' })
    const second = reduceUnlock(first, { type: 'unlock_requested' })
    expect(second).toBe(first)
  })

  it('returns to locked on cancel and shows the attempt counter on failure', () => {
    const unlocking = reduceUnlock(initialSession(), { type: 'unlock_requested' })
    expect(reduceUnlock(unlocking, { type: 'cancel' }).state).toBe('locked')
    const failed = reduceUnlock(unlocking, { type: 'unlock_failed', attempt: 2, coolDownMs: 5000 })
    expect(failed).toEqual({ state: 'failed', attempt: 2, coolDownMs: 5000 })
    expect(reduceUnlock(failed, { type: 'unlock_requested' }).state).toBe('unlocking')
  })

  it('shows only a title and a kind while locked', () => {
    expect(lockedItemView({ title: 'Bank', kind: 'login', body: 'secret' })).toEqual({
      title: 'Bank',
      kind: 'login',
    })
  })

  it('returns to locked after a reload, keeping the attempt counter', () => {
    expect(reloadState(3)).toEqual({ state: 'locked', attempt: 3, coolDownMs: 0 })
  })
})

describe('the auto lock (ENC-041)', () => {
  it('offers the four choices with a default of five minutes', () => {
    expect([...AUTO_LOCK_CHOICES]).toEqual([1, 5, 15, 'immediately'])
    expect(AUTO_LOCK_DEFAULT).toBe(5)
    expect(normalizeAutoLock('15')).toBe(5)
    expect(normalizeAutoLock(15)).toBe(15)
    // There is no 60 minute choice: the native policy clamps the idle period to 30 minutes.
    expect(normalizeAutoLock(60)).toBe(5)
    expect(autoLockMs(5)).toBe(5 * 60_000)
    expect(autoLockMs('immediately')).toBe(0)
  })

  it('locks after the choice, and only a vault interaction resets the timer', () => {
    expect(resetsAutoLock('vault')).toBe(true)
    expect(resetsAutoLock('app')).toBe(false)
    expect(resetsAutoLock('none')).toBe(false)
    expect(shouldAutoLock(1, at(1_000), at(61_000))).toBe(true)
    expect(shouldAutoLock(5, at(1_000), at(61_000))).toBe(false)
    expect(shouldAutoLock('immediately', at(1_000), at(1_001))).toBe(true)
  })

  it('cannot be extended by a clock change', () => {
    // Monotonic time is authoritative, so a wall clock jump backwards buys nothing.
    expect(elapsedMs({ fromMono: 0, nowMono: 300_000, fromWall: 10_000_000, nowWall: 1_000 })).toBe(
      300_000,
    )
    expect(shouldAutoLock(1, at(0, 10_000_000), at(300_000, 1_000))).toBe(true)
    // Without a monotonic counter the wall fallback never goes negative.
    expect(elapsedMs({ fromMono: 0, nowMono: null, fromWall: 10_000, nowWall: 1_000 })).toBe(0)
  })

  it('clears the key and the search index on lock', () => {
    expect([...LOCK_CLEARS]).toEqual(['data_key', 'search_index'])
    expect(lockClears()).toEqual(['data_key', 'search_index'])
  })
})

describe('hidden and backgrounded (ENC-042)', () => {
  it('keeps the vault open for a background period inside the grace period', () => {
    const hidden = onVisibility(emptyHidden(), false, 1_000)
    expect(hidden.hiddenSinceMono).toBe(1_000)
    expect(AUTO_LOCK_GRACE_MS).toBe(30_000)
    expect(onReturn(hidden, 1_000 + 29_999)).toBe('stay_unlocked')
    expect(onReturn(hidden, 1_000 + 30_000)).toBe('lock')
  })

  it('starts the grace timer once and clears it on return', () => {
    let s = onVisibility(emptyHidden(), false, 1_000)
    s = onVisibility(s, false, 5_000)
    expect(s.hiddenSinceMono).toBe(1_000)
    expect(onVisibility(s, true, 6_000).hiddenSinceMono).toBeNull()
  })

  it('unmounts content, dismisses a modal and resets the attempt counter at lock', () => {
    expect(contentOnLock()).toBe('unmount')
    expect(lockDismissesModal()).toBe(true)
    expect(attemptsAfterHiddenLock()).toBe(0)
  })

  it('sets the secure flag on Android only, and states what it cannot stop', () => {
    expect(secureFlagWhileUnlocked('android')).toBe(true)
    expect(secureFlagWhileUnlocked('ios')).toBe(false)
    expect(secureFlagWhileUnlocked('web')).toBe(false)
    expect(CAPTURE_RULES).toEqual({ screenshot: 'allowed', recording: 'not_detected' })
  })
})

describe('what the app lock protects (ENC-047)', () => {
  it('always gates the vault and gates every route in whole app mode', () => {
    expect(normalizeAppLockScope(undefined)).toBe('vault')
    expect(normalizeAppLockScope('app')).toBe('app')
    expect(requiresUnlock('vault', 'vault')).toBe(true)
    expect(requiresUnlock('vault', 'pages/abc')).toBe(false)
    expect(requiresUnlock('app', 'pages/abc')).toBe(true)
    expect(requiresUnlock('app', 'vault/item/1')).toBe(true)
    for (const route of ALWAYS_OPEN_ROUTES) expect(requiresUnlock('app', route)).toBe(false)
  })

  it('needs the PIN to change scope and is not encryption', () => {
    expect(scopeChangeNeedsPin()).toBe(true)
    expect(lockIsEncryption()).toBe(false)
  })
})

describe('when every key is lost (ENC-064)', () => {
  it('offers exactly two actions and no support path', () => {
    expect([...LOCK_SCREEN_ACTIONS]).toEqual(['use_recovery_key', 'forgot_everything'])
    expect(lockScreenActions()).toEqual(['use_recovery_key', 'forgot_everything'])
    expect(supportCanDecrypt()).toBe(false)
    expect(recoveryEmailExists()).toBe(false)
  })

  it('names the earlier export as the only remaining copy', () => {
    expect(remainingCopies()).toEqual(['an_export_made_earlier'])
  })

  it('needs the typed confirmation to reset', () => {
    expect(RESET_CONFIRM_WORD).toBe('DELETE')
    expect(resetConfirmed('DELETE')).toBe(true)
    expect(resetConfirmed(' DELETE ')).toBe(true)
    expect(resetConfirmed(' delete ')).toBe(false)
    expect(resetConfirmed('delete')).toBe(false)
    expect(resetConfirmed('')).toBe(false)
  })
})

describe('quick lock (ENC-076)', () => {
  it('uses the platform shortcut and works from any route', () => {
    expect(quickLockShortcut('windows')).toBe('Ctrl+Shift+L')
    expect(quickLockShortcut('linux')).toBe('Ctrl+Shift+L')
    expect(quickLockShortcut('macos')).toBe('Cmd+Shift+L')
    expect(quickLockFromAnyRoute()).toBe(true)
    expect([...QUICK_LOCK_CLEARS]).toEqual(['data_key', 'search_index', 'clipboard_if_vault_value'])
  })

  it('shows the menu action only where the platform reserves the shortcut', () => {
    expect(quickLockAvailability(false)).toEqual({ menu: true, shortcut: true, note: null })
    expect(quickLockAvailability(true)).toEqual({
      menu: true,
      shortcut: false,
      note: 'shortcut_unavailable_on_this_platform',
    })
  })

  it('warns once before discarding an open form', () => {
    expect(quickLockWithOpenForm(false, false)).toEqual({ discard: false, warnFirst: false })
    expect(quickLockWithOpenForm(true, false)).toEqual({ discard: true, warnFirst: true })
    expect(quickLockWithOpenForm(true, true)).toEqual({ discard: true, warnFirst: false })
  })
})

describe('key material in the browser build (ENC-079)', () => {
  it('refuses every storage sink', () => {
    for (const sink of FORBIDDEN_KEY_SINKS)
      expect(() => assertKeyNotStored(sink)).toThrow(/storage_api/)
    expect(() => assertKeyNotStored('memory')).not.toThrow()
    expect(tabCloseLosesKey()).toBe(true)
    expect(serviceWorkerReceivesKey()).toBe(false)
  })

  it('keeps the attempt counter across a reload during an unlock', () => {
    expect(reloadDuringUnlock(4)).toEqual({ state: 'locked', attempt: 4, coolDownMs: 0 })
  })
})

describe('signing out (ENC-390, ENC-394)', () => {
  const ok = SIGN_OUT_STEPS.map((step) => ({ step, ok: true }))

  it('runs the four steps in the stated order and completes', () => {
    const result = runSignOut(ok, 1_700_000)
    expect([...SIGN_OUT_STEPS]).toEqual([
      'end_session',
      'zero_keys',
      'delete_decrypted_cache',
      'clear_ui_state',
    ])
    expect(result.complete).toBe(true)
    expect(result.signedOut).toBe(true)
    expect(result.ran.map((s) => s.step)).toEqual([...SIGN_OUT_STEPS])
    expect(result.record?.at).toBe(1_700_000)
  })

  it('keeps the person signed in when any step fails, and stops there', () => {
    for (let i = 0; i < SIGN_OUT_STEPS.length; i++) {
      const steps = ok.map((s, j) => ({ ...s, ok: j !== i }))
      const result = runSignOut(steps)
      expect(result.complete).toBe(false)
      expect(result.signedOut).toBe(false)
      expect(result.failedStep).toBe(SIGN_OUT_STEPS[i])
      expect(result.ran).toHaveLength(i + 1)
      expect(result.record).toBeNull()
    }
  })

  it('refuses a step list out of order rather than reordering it', () => {
    const swapped = [ok[1], ok[0], ok[2], ok[3]]
    expect(() => runSignOut(swapped)).toThrow(/bad_step_order/)
  })

  it('does not count a partial list as complete', () => {
    expect(runSignOut(ok.slice(0, 2)).complete).toBe(false)
  })

  it('keeps the device key, may keep ciphertext, and ends the vault with the account', () => {
    expect(signOutKeepsDeviceKey()).toBe(true)
    expect(encryptedContentMayStay()).toBe(true)
    expect(accountSignOutEndsVault()).toBe(true)
    expect(serverSignOutUsesSameSteps()).toBe(true)
    expect(nextUnlockNeedsPin()).toBe(true)
  })

  it('deletes the key, the store and the queue on removal, and never the account', () => {
    expect([...REMOVAL_DELETES]).toEqual(['wrapped_device_key', 'encrypted_store', 'write_queue'])
    expect(remoteRemovalSteps()).toEqual([...SIGN_OUT_STEPS, 'delete'])
    expect(removalDeletesAccount()).toBe(false)
    expect(removedDeviceCanEnrolAgain()).toBe(true)
    expect(removalWithUnsentWrites(2)).toEqual({ warn: true, offerRecovery: true })
    expect(removalWithUnsentWrites(0)).toEqual({ warn: false, offerRecovery: false })
    expect([...CHOICE_SENTENCES]).toHaveLength(2)
  })

  it('states the seven limits of a sign out', () => {
    expect(signOutLimits()).toHaveLength(7)
    expect(SIGN_OUT_LIMITS).toContain('cannot_clear_every_back_forward_cache')
    expect(SIGN_OUT_LIMITS).toContain('a_security_rule_beats_a_faster_sign_out')
  })
})

describe('the web client (ENC-395, ENC-521 to ENC-529)', () => {
  it('sends no-store and never offers to remember the device', () => {
    expect(VAULT_CACHE_HEADERS).toEqual({ 'Cache-Control': 'no-store' })
    expect(webRememberDeviceOffered()).toBe(false)
    expect(webTabCloseEndsSession()).toBe(true)
    expect(webRestoredPageState()).toBe('locked')
    expect(WEB_HIDDEN_LOCK_MS).toBe(15 * 60_000)
    expect(WEB_LOCK_CHOICES).toContain(2)
  })

  it('comes back locked after a reload and offers draft recovery first', () => {
    const reload = tabRestore('reload', { hasDraft: true })
    expect(reload.state).toBe('locked')
    expect(reload.handleRestored).toBe(false)
    expect(reload.offerDraftRecovery).toBe(true)
    expect(reload.lockScreenBeforeContent).toBe(true)
  })

  it('treats a discarded tab as a lock and reports work in flight honestly', () => {
    const discard = tabRestore('discard', { inFlight: true, pendingWrites: true })
    expect(discard.state).toBe('locked')
    expect(discard.inFlight).toBe('not_completed')
    expect(discard.pendingWrites).toBe('reconcile_on_unlock')
    expect(tabRestore('tab_close').inFlight).toBeNull()
    expect(keepAliveForKey()).toBe(false)
  })

  it('checks the back and forward cache in the three cases', () => {
    expect(backForwardView({ handlePresent: true, withinTimeout: true })).toEqual({
      view: 'content',
      reason: 'within_timeout',
    })
    expect(backForwardView({ handlePresent: true, withinTimeout: false })).toEqual({
      view: 'lock_screen',
      reason: 'past_timeout',
    })
    expect(backForwardView({ handlePresent: false, withinTimeout: true })).toEqual({
      view: 'lock_screen',
      reason: 'no_handle',
    })
  })

  it('keeps tabs independent and follows the sync rules on a conflict', () => {
    expect(crossTabDecryption()).toBe(false)
    expect(closingOneTabLocksTheOther()).toBe(false)
    expect(deepLinkSurvivesLock()).toBe(true)
    expect(tabWriteConflictRule()).toBe('sync_conflict_rules')
  })

  it('states the seven limits of the browser client', () => {
    expect(browserTabLimits()).toHaveLength(7)
    expect(BROWSER_TAB_LIMITS).toContain('cannot_stay_unlocked_across_a_reload')
    expect(BROWSER_TAB_LIMITS).toContain('a_security_rule_beats_a_smoother_web_session')
  })
})
