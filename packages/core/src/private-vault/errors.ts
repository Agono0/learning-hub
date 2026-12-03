/**
 * Telling an outage from an error (ENC-433). Pure policy: three cases with three copies,
 * each naming exactly one next step, a status line taken from the health state, and a
 * spinner that never runs without a message.
 */

/** ENC-433 rule 1: the three cases, because the person's next step differs. */
export type OutageKind = 'network' | 'service' | 'refused'

export type NextStep = 'wait' | 'retry' | 'contact-support'

export interface ErrorCopy {
  kind: OutageKind
  template: string
  /** ENC-433 rule 2: exactly one next step, never all three. */
  nextStep: NextStep
}

/** ENC-433 rule 2: one next step per case. */
export function errorCopy(kind: OutageKind): ErrorCopy {
  switch (kind) {
    case 'network':
      return { kind, template: 'privatevault.error.network', nextStep: 'wait' }
    case 'service':
      return { kind, template: 'privatevault.error.service', nextStep: 'retry' }
    case 'refused':
      return { kind, template: 'privatevault.error.refused', nextStep: 'contact-support' }
  }
}

/** ENC-433 rule 5: a refusal is never described as a network problem. */
export function refusalIsNetworkProblem(): false {
  return false
}

/** ENC-433 rule 3: a persistent service error shows the health state, not a guess. */
export const SERVICE_TROUBLE_AFTER_ATTEMPTS = 3

/** ENC-433 rule 4: the health state is cached for a minute, so failures do not hammer it. */
export const HEALTH_CACHE_MS = 60_000

export type HealthState = 'ok' | 'trouble' | 'unknown'

export interface StatusLine {
  template: 'privatevault.status.serviceTrouble'
  source: 'health'
  state: HealthState
}

/** ENC-433 rule 3: the status line is sourced from the health endpoint's own state. */
export function statusLine(state: HealthState): StatusLine | null {
  return state === 'trouble'
    ? { template: 'privatevault.status.serviceTrouble', source: 'health', state }
    : null
}

export function healthCacheFresh(fetchedAt: number, now: number): boolean {
  return now - fetchedAt < HEALTH_CACHE_MS
}

/** ENC-433 rule 6: no spinner past ten seconds without a message and a way out. */
export const SPINNER_MAX_MS = 10_000

export function spinnerNeedsMessage(elapsedMs: number): boolean {
  return elapsedMs > SPINNER_MAX_MS
}

/** ENC-433 rule 7: the three copies are reviewed together, so they live in one table. */
export function copyTable(): ErrorCopy[] {
  return (['network', 'service', 'refused'] as const).map(errorCopy)
}
