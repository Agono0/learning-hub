/**
 * Update checking (VTB-521). Decides when a device looks for template updates, so they arrive
 * without wasting battery or data: one conditional manifest request per check (a 304 downloads
 * nothing, rule 2), at most once per six hours per template automatically (rule 1), no automatic
 * check on a metered connection when the learner asked to save data (rule 3), no background
 * polling in the first wave (rule 4), backoff after failures (rule 5), and a host that has not
 * answered for thirty days marked stale once (rule 6).
 */
/** What the device knows about the check it just made, kept per installed template. */
export interface CheckState {
  /** When the last check ran, whatever it returned. */
  lastCheckedAt: number | null
  /** When the host last answered, which is what staleness is measured from (rule 6). */
  lastSuccessAt: number | null
  lastResult: 'unchanged' | 'available' | 'failed' | null
  /** Consecutive failures, reset by any answer (rule 5). */
  failureCount: number
  /** When the learner was told the host looks stale, so they are told once (rule 6). */
  staleNotifiedAt: number | null
}

export type CheckTrigger = 'page-open' | 'app-start' | 'manual' | 'background'

export interface CheckConditions {
  now: number
  metered?: boolean
  saveData?: boolean
  offline?: boolean
}

export type CheckDecision =
  | {
      check: true
      conditional: true
      reason: 'manual' | 'first-check' | 'interval-elapsed' | 'retry-due'
    }
  | {
      check: false
      reason: 'offline' | 'save-data' | 'too-soon' | 'backoff' | 'background-not-supported'
      retryAt?: number
    }

/** Rule 1: at most one automatic check per six hours per template. */
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000
/** Rule 6: thirty days without an answer marks the subscription stale. */
/** Rule 6: thirty days without a successful answer is stale. */
export const STALE_AFTER_DAYS = 30
export const STALE_AFTER_MS = STALE_AFTER_DAYS * 24 * 60 * 60 * 1000
/** Rule 5: the first retry after a failure waits this long. */
export const BACKOFF_BASE_MS = 5 * 60 * 1000
/** Rule 5: retries never stretch past this, so a fixed host is noticed within a few hours. */
export const BACKOFF_MAX_MS = 6 * 60 * 60 * 1000

export const EMPTY_CHECK_STATE: CheckState = {
  lastCheckedAt: null,
  lastSuccessAt: null,
  lastResult: null,
  failureCount: 0,
  staleNotifiedAt: null,
}

/** Rule 5: exponential from the base, capped, so a broken host is not hammered. */
export function backoffDelayMs(failureCount: number): number {
  if (failureCount <= 0) return 0
  const delay = BACKOFF_BASE_MS * 2 ** Math.min(failureCount - 1, 10)
  return Math.min(delay, BACKOFF_MAX_MS)
}

/** When the next automatic check is allowed, or null when only a manual check will run. */
export function nextCheckAt(state: CheckState): number | null {
  if (state.lastCheckedAt === null) return null
  const wait = state.failureCount > 0 ? backoffDelayMs(state.failureCount) : CHECK_INTERVAL_MS
  return state.lastCheckedAt + wait
}

/**
 * Rules 1 to 4 in one decision. The caller passes what it knows about the device; this function
 * never touches the network itself, so the same rules hold on every platform.
 */
export function shouldCheck(
  state: CheckState,
  trigger: CheckTrigger,
  conditions: CheckConditions,
): CheckDecision {
  if (conditions.offline) return { check: false, reason: 'offline' }
  // Rule 4: no background polling in the first wave.
  if (trigger === 'background') return { check: false, reason: 'background-not-supported' }
  // Rule 3: an automatic check waits when the learner is saving data on a metered link.
  const automatic = trigger !== 'manual'
  if (automatic && conditions.saveData && conditions.metered) {
    return { check: false, reason: 'save-data' }
  }
  if (trigger === 'manual') return { check: true, conditional: true, reason: 'manual' }
  if (state.lastCheckedAt === null) {
    return { check: true, conditional: true, reason: 'first-check' }
  }
  const due = nextCheckAt(state) as number
  if (conditions.now < due) {
    return {
      check: false,
      reason: state.failureCount > 0 ? 'backoff' : 'too-soon',
      retryAt: due,
    }
  }
  return {
    check: true,
    conditional: true,
    reason: state.failureCount > 0 ? 'retry-due' : 'interval-elapsed',
  }
}

/**
 * Rule 2 and rule 5: records what the check returned. A 304 counts as a success, because the host
 * answered; a failure increments the backoff counter and keeps the last success time for staleness.
 */
export function recordCheck(
  state: CheckState,
  result: { status: 'unchanged' | 'available' | 'failed' },
  now: number,
): CheckState {
  if (result.status === 'failed') {
    return {
      ...state,
      lastCheckedAt: now,
      lastResult: 'failed',
      failureCount: state.failureCount + 1,
    }
  }
  return {
    ...state,
    lastCheckedAt: now,
    lastSuccessAt: now,
    lastResult: result.status,
    failureCount: 0,
  }
}

/** Rule 6: stale means no successful answer for thirty days, measured from the last success. */
export function isStale(state: CheckState, now: number): boolean {
  const anchor = state.lastSuccessAt ?? state.lastCheckedAt
  if (anchor === null) return false
  return now - anchor >= STALE_AFTER_MS
}

/** Rule 6: the learner is told once, not on every open. */
export function staleNoticeDue(state: CheckState, now: number): boolean {
  if (!isStale(state, now)) return false
  return state.staleNotifiedAt === null
}

export function markStaleNotified(state: CheckState, now: number): CheckState {
  return { ...state, staleNotifiedAt: now }
}

/**
 * What the learner sees for one installed template (VTB-520 rule 4 and rule 7): the pending
 * version, its level, the note, whether it touches their data, and the states the sheet renders.
 * Kept here so the banner and the sheet cannot disagree about which state they are in.
 */
export type UpdateAvailability = 'none' | 'checking' | 'available' | 'paused' | 'stale'

export interface UpdateBannerState {
  state: UpdateAvailability
  version: string | null
  level: 'patch' | 'minor' | 'major' | null
  /** Rule 5: a major update always needs a tap, whatever the auto-apply setting says. */
  requiresTap: boolean
  /** Rule 6: an update never applies while the template is open and in use. */
  deferredWhileOpen: boolean
  note: string | null
  touchesLearnerData: boolean
}

export function updateBannerState(input: {
  pending?: {
    version: string
    level: 'patch' | 'minor' | 'major'
    note?: string | null
    touchesLearnerData?: boolean
  } | null
  checking?: boolean
  paused?: boolean
  stale?: boolean
  autoApplySmall?: boolean
  templateOpen?: boolean
}): UpdateBannerState {
  const base = {
    version: input.pending?.version ?? null,
    level: input.pending?.level ?? null,
    note: input.pending?.note ?? null,
    touchesLearnerData: input.pending?.touchesLearnerData ?? false,
    requiresTap: true,
    deferredWhileOpen: false,
  }
  if (input.checking) return { ...base, state: 'checking' }
  if (input.paused) return { ...base, state: 'paused' }
  if (!input.pending) return { ...base, state: input.stale ? 'stale' : 'none' }
  const level = input.pending.level
  const auto = input.autoApplySmall === true && level !== 'major'
  return {
    ...base,
    state: 'available',
    requiresTap: !auto,
    deferredWhileOpen: input.templateOpen === true,
  }
}
