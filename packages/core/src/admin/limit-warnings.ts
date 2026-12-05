/**
 * Approaching a plan limit (spec 15.77, ALW-001 to ALW-003).
 *
 * The warning that arrives before the refusal. It reads the same numbers the enforcement reads, states one
 * threshold for every limit, names the limit and both numbers, tells the owner once per continuous approach,
 * and changes nothing about what works (ALW-003: no soft limits, no pressure copy).
 */

/**
 * The one stated fraction every limit shares (ALW-001 rule 2). It lives here rather than per limit because a
 * per-limit threshold nobody documented is a knob that drifts.
 */
export const APPROACHING_FRACTION = 0.9

/** Words the copy must never use (ALW-003 rule 2: honest numbers inform, pressure copy sells). */
export const FORBIDDEN_WARNING_WORDS = [
  'only',
  'hurry',
  'last chance',
  'running out',
  'act now',
  'before it is too late',
] as const

/** The honest ways forward, in the order the copy lists them (ALW-002 rule 2). */
export const WAYS_FORWARD = ['upgrade', 'reduce', 'wait-for-reset'] as const

export type WayForward = (typeof WAYS_FORWARD)[number]

export type LimitState = 'ok' | 'approaching' | 'at-limit'

export interface LimitReading {
  limitKey: string
  /** Human name of the limit in the workspace's language. */
  limitLabel: string
  used: number
  /** Null means the limit is not capped on this plan; the row then never enters a warning state. */
  limit: number | null
  /** Whether the limit resets each period, which decides whether "wait for the reset" is offered. */
  resetsEachPeriod: boolean
}

export interface LimitWarning {
  limitKey: string
  limitLabel: string
  state: LimitState
  used: number
  limit: number | null
  /** Fraction used, rounded to three places; null when the limit is uncapped. */
  fraction: number | null
  message: string
  waysForward: readonly WayForward[]
}

function stateOf(reading: LimitReading): LimitState {
  if (reading.limit === null) return 'ok'
  if (reading.limit <= 0) return 'at-limit'
  if (reading.used >= reading.limit) return 'at-limit'
  if (reading.used >= reading.limit * APPROACHING_FRACTION) return 'approaching'
  return 'ok'
}

function waysFor(reading: LimitReading): readonly WayForward[] {
  return reading.resetsEachPeriod
    ? WAYS_FORWARD
    : WAYS_FORWARD.filter((w) => w !== 'wait-for-reset')
}

/**
 * Read one limit. The numbers are the enforcement's own numbers (ALW-001 rule 1); this function only decides
 * the state and the words, so a warning can never disagree with the refusal.
 */
export function readLimit(reading: LimitReading): LimitWarning {
  const state = stateOf(reading)
  const fraction =
    reading.limit === null || reading.limit <= 0
      ? null
      : Math.round((reading.used / reading.limit) * 1000) / 1000
  const message =
    state === 'at-limit'
      ? `${reading.limitLabel}: ${reading.used} of ${reading.limit}. New work is refused at this limit.`
      : state === 'approaching'
        ? `${reading.limitLabel}: ${reading.used} of ${reading.limit}.`
        : `${reading.limitLabel}: ${reading.used} of ${reading.limit ?? 'no limit'}.`
  return {
    limitKey: reading.limitKey,
    limitLabel: reading.limitLabel,
    state,
    used: reading.used,
    limit: reading.limit,
    fraction,
    message,
    waysForward: state === 'ok' ? [] : waysFor(reading),
  }
}

export interface WarningLedgerEntry {
  limitKey: string
  /** The state the owner was last told about. */
  lastNotifiedState: LimitState
  /** True once the owner dismissed the notice for the current approach (ALW-003 rule 4). */
  dismissedForApproach: boolean
}

export interface NotifyDecision {
  notify: boolean
  /** True when the notice is in-product, true in the same call when a mail also goes. */
  sendMail: boolean
  nextLedger: WarningLedgerEntry
  reason: 'entered-approach' | 're-crossed' | 'already-told' | 'not-approaching'
}

/**
 * Decide whether to tell the owner. One notice per limit per continuous approach; a dismissal survives until
 * the state clears, and a fresh approach after clearing notifies again (ALW-002 rules 1 and 6).
 */
export function decideNotice(
  warning: LimitWarning,
  ledger: WarningLedgerEntry | undefined,
): NotifyDecision {
  const previous = ledger ?? {
    limitKey: warning.limitKey,
    lastNotifiedState: 'ok' as LimitState,
    dismissedForApproach: false,
  }
  if (warning.state === 'ok') {
    return {
      notify: false,
      sendMail: false,
      reason: 'not-approaching',
      nextLedger: { ...previous, lastNotifiedState: 'ok', dismissedForApproach: false },
    }
  }
  const entering = previous.lastNotifiedState === 'ok'
  if (!entering) {
    return {
      notify: false,
      sendMail: false,
      reason: 'already-told',
      nextLedger: previous,
    }
  }
  return {
    notify: !previous.dismissedForApproach,
    sendMail: !previous.dismissedForApproach,
    reason: 'entered-approach',
    nextLedger: {
      limitKey: warning.limitKey,
      lastNotifiedState: warning.state,
      dismissedForApproach: false,
    },
  }
}

/** Dismissal is per approach, so it is stored with the state it dismissed (ALW-003 rule 4). */
export function dismissWarning(warning: LimitWarning): WarningLedgerEntry {
  return {
    limitKey: warning.limitKey,
    lastNotifiedState: warning.state,
    dismissedForApproach: true,
  }
}

/** Nothing is blocked before the real limit: no soft limits, no throttling (ALW-003 rule 1). */
export function isBlocked(warning: LimitWarning): boolean {
  return warning.state === 'at-limit'
}

/**
 * Who receives the mail: the owner, and the billing contact only for a billing limit (ALW-002 rule 3).
 * Members receive nothing; they meet the refusal when it happens (rule 4).
 */
export function mailRecipients(input: {
  warning: LimitWarning
  ownerEmail: string
  billingContactEmail: string | null
  isBillingLimit: boolean
}): string[] {
  if (input.warning.state === 'ok') return []
  const out = [input.ownerEmail]
  if (
    input.isBillingLimit &&
    input.billingContactEmail &&
    input.billingContactEmail !== input.ownerEmail
  ) {
    out.push(input.billingContactEmail)
  }
  return out
}

/** A copy check the tests assert against: no pressure language reaches the screen (ALW-003 rule 2). */
export function hasPressureCopy(text: string): boolean {
  const lower = text.toLowerCase()
  return FORBIDDEN_WARNING_WORDS.some((w) => lower.includes(w))
}
