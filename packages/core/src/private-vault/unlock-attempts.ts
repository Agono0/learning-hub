/**
 * Wrong passphrase attempts (ENC-1044 to ENC-1051). Pure state machine: the
 * caller stores the state on the device and passes a MONOTONIC reading plus the
 * boot id, never the wall clock, so setting the clock forward cannot skip a wait.
 *
 * All numbers are our proposals (marked in the spec): three free tries, a 5 second
 * wait on the fourth, doubling to a 15 minute cap, a device wipe option at 15, and
 * three biometric tries before the passphrase is required.
 *
 * Honest limit (stated in the vault limits entry): this counter lives on the device,
 * so someone holding a COPY of the vault can guess without it. The slow key
 * derivation (`DEFAULT_PBKDF2_ITERATIONS`) is what protects a copy.
 */

export const FREE_TRIES = 3
export const FIRST_WAIT_MS = 5_000
export const MAX_WAIT_MS = 15 * 60_000
export const WIPE_THRESHOLD = 15
export const BIOMETRIC_MAX_TRIES = 3

export interface AttemptState {
  wrongCount: number
  /** Monotonic ms reading at the last wrong try. */
  lastWrongMono: number | null
  /** Wait that applied at the last wrong try, in ms. */
  waitMs: number
  bootId: string
  biometricFailures: number
  biometricEnabled: boolean
  /** Wrong tries since the last success, shown once after the next success (ENC-1049). */
  lastWrongWallMs: number | null
}

export function initialAttemptState(bootId: string): AttemptState {
  return {
    wrongCount: 0,
    lastWrongMono: null,
    waitMs: 0,
    bootId,
    biometricFailures: 0,
    biometricEnabled: true,
    lastWrongWallMs: null,
  }
}

/** The wait after the n-th wrong try: 0 for the first three, 5 s on the fourth, doubling to 15 min. */
export function waitAfterWrong(wrongCount: number): number {
  if (wrongCount <= FREE_TRIES) return 0
  const doublings = wrongCount - FREE_TRIES - 1
  // Guard the shift: past 20 doublings the cap has long been reached.
  if (doublings >= 20) return MAX_WAIT_MS
  return Math.min(FIRST_WAIT_MS * 2 ** doublings, MAX_WAIT_MS)
}

export interface Reading {
  mono: number
  bootId: string
}

/**
 * Ms still to wait. A reboot keeps the wait using the saved remainder; when the boot id
 * differs the monotonic clock restarted, so the full wait applies (ENC-1045 rule 4).
 */
export function remainingWaitMs(state: AttemptState, now: Reading): number {
  if (state.waitMs <= 0 || state.lastWrongMono === null) return 0
  if (state.bootId !== now.bootId) return state.waitMs
  const elapsed = now.mono - state.lastWrongMono
  // A monotonic clock never runs backwards; a negative reading is treated as no time passed.
  const left = state.waitMs - Math.max(0, elapsed)
  return Math.min(Math.max(0, left), MAX_WAIT_MS)
}

export type GateDecision = { allowed: true } | { allowed: false; waitMs: number }

/**
 * The gate runs BEFORE any key derivation (ENC-1051 rule 2), so a guess during the wait
 * costs the attacker nothing and the device nothing.
 */
export function gateAttempt(state: AttemptState, now: Reading): GateDecision {
  const w = remainingWaitMs(state, now)
  return w > 0 ? { allowed: false, waitMs: w } : { allowed: true }
}

export interface WrongResult {
  state: AttemptState
  /** True when the optional device wipe is turned on and the threshold was just reached. */
  wipe: boolean
  waitMs: number
}

export function recordWrong(
  state: AttemptState,
  now: Reading,
  wallMs: number,
  opts: { wipeEnabled: boolean },
): WrongResult {
  const wrongCount = state.wrongCount + 1
  const waitMs = waitAfterWrong(wrongCount)
  const next: AttemptState = {
    ...state,
    wrongCount,
    lastWrongMono: now.mono,
    bootId: now.bootId,
    waitMs,
    lastWrongWallMs: wallMs,
  }
  return { state: next, wipe: opts.wipeEnabled && wrongCount >= WIPE_THRESHOLD, waitMs }
}

export interface SuccessResult {
  state: AttemptState
  /** The notice shown once after success: a count and a time, never the input (ENC-1049). */
  notice: { wrongCount: number; lastWrongWallMs: number } | null
}

export function recordSuccess(state: AttemptState, now: Reading): SuccessResult {
  const notice =
    state.wrongCount > 0 && state.lastWrongWallMs !== null
      ? { wrongCount: state.wrongCount, lastWrongWallMs: state.lastWrongWallMs }
      : null
  // A right passphrase resets the counter and re-enables biometrics (ENC-1047 rule 4).
  return {
    state: {
      ...initialAttemptState(now.bootId),
      biometricEnabled: true,
    },
    notice,
  }
}

/** Biometric failures are counted apart and never count as wrong passphrases (ENC-1047 rule 2). */
export function recordBiometricFailure(state: AttemptState): AttemptState {
  const biometricFailures = state.biometricFailures + 1
  return {
    ...state,
    biometricFailures,
    biometricEnabled: biometricFailures < BIOMETRIC_MAX_TRIES ? state.biometricEnabled : false,
  }
}

/** A changed enrolled set disables biometrics until the passphrase is entered (ENC-1047 rule 5). */
export function onBiometricSetChanged(state: AttemptState): AttemptState {
  return { ...state, biometricEnabled: false }
}

/** No server call can unlock a vault (ENC-1048). A remote request is refused without a verdict. */
export function refuseRemoteUnlock(): { ok: false; error: 'unlock_not_remote' } {
  return { ok: false, error: 'unlock_not_remote' }
}

/** ENC-1046: the wipe is offered at 10 to 14 wrong tries, before it can happen. */
export const WIPE_NOTICE_FROM = 10

export function wipeNotice(input: { wrongCount: number; wipeEnabled: boolean }): {
  shown: boolean
  remaining: number
} {
  const shown = input.wipeEnabled && input.wrongCount >= WIPE_NOTICE_FROM
  return { shown, remaining: Math.max(0, WIPE_THRESHOLD - input.wrongCount) }
}

/** ENC-1046: what a wipe removes and what it leaves alone. */
export function wipeResult(): {
  removesLocalKeys: true
  removesLocalCiphertext: true
  keepsTheServerCopy: true
  restoreNeedsThePassphrase: true
  logLineHoldsTheTimeOnly: true
  logFields: readonly string[]
} {
  return {
    removesLocalKeys: true,
    removesLocalCiphertext: true,
    keepsTheServerCopy: true,
    restoreNeedsThePassphrase: true,
    logLineHoldsTheTimeOnly: true,
    logFields: ['at', 'action'],
  }
}

/** ENC-1050: the wait gate runs before the derivation, and the derivation itself is slow. */
export const UNLOCK_WORK_MS = 1_000

export function unlockWork(input: {
  gateOpen: boolean
  pasted: boolean
  pasteForbidden: boolean
  automationSignal: boolean
}): {
  runsDerivation: boolean
  refusesThePaste: boolean
  trustsTheInputAsAPerson: boolean
  workMs: number
} {
  const refusesThePaste = input.pasted && input.pasteForbidden
  const trusted = !input.automationSignal
  return {
    runsDerivation: input.gateOpen && !refusesThePaste,
    refusesThePaste,
    trustsTheInputAsAPerson: trusted,
    workMs: input.gateOpen && !refusesThePaste ? UNLOCK_WORK_MS : 0,
  }
}

/** ENC-1051: what failed tries cannot promise. */
export const UNLOCK_ATTEMPT_LIMITS = [
  'cannotStopAGuessAgainstACopyOfTheVault',
  'cannotTellAChildFromAnAttacker',
  'cannotProtectAWeakPassphrase',
  'cannotHoldAgainstRootAccess',
  'cannotRecoverAForgottenPassphrase',
  'cannotTellThePersonWhoTried',
] as const

export function unlockAttemptLimits(): readonly string[] {
  return UNLOCK_ATTEMPT_LIMITS
}
