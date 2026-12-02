/**
 * Operator runbooks and incidents (spec 15.11, OPS-001 to OPS-003).
 *
 * Every background job has a runbook, and the list is checked against the job registry so a job cannot ship
 * without one. An incident has a severity stated by user effect, three states with recorded times, and a
 * resolution that requires a stated check. The customer notice is short, dated and not repeated.
 */

export interface JobSpec {
  name: string
  schedule: string
  expectedDurationMinutes: number
  /** Age past which a missing run is a problem. */
  staleAfterMinutes: number
  mustNotRunTwice: boolean
}

export interface Runbook {
  jobName: string
  schedule: string
  expectedDurationMinutes: number
  staleAfterMinutes: number
  userVisibleEffectIfLate: string
  firstChecks: readonly [string, string, string]
  lock: string | null
  safeRetry: string
  healthRow: string
}

export type RunbookCheck = { ok: true } | { ok: false; missing: readonly string[]; message: string }

/** A job without a runbook fails the check, which is what fails the build (OPS-001 rule 1). */
export function checkRunbooks(
  jobs: readonly JobSpec[],
  runbooks: readonly Runbook[],
): RunbookCheck {
  const byName = new Map(runbooks.map((r) => [r.jobName, r]))
  const missing: string[] = []
  for (const job of jobs) {
    const r = byName.get(job.name)
    if (!r) {
      missing.push(`${job.name}: no runbook`)
      continue
    }
    if (r.firstChecks.length !== 3) missing.push(`${job.name}: needs exactly three first checks`)
    if (job.mustNotRunTwice && !r.lock) missing.push(`${job.name}: must name its lock`)
    if (r.schedule !== job.schedule) missing.push(`${job.name}: schedule differs from the registry`)
    if (r.staleAfterMinutes !== job.staleAfterMinutes) {
      missing.push(`${job.name}: stale age differs from the registry`)
    }
    if (r.userVisibleEffectIfLate.trim() === '') {
      missing.push(`${job.name}: must state the user-visible effect of being late`)
    }
    if (r.healthRow.trim() === '') missing.push(`${job.name}: must link the health row`)
  }
  return missing.length === 0
    ? { ok: true }
    : { ok: false, missing, message: `${missing.length} runbook problems.` }
}

/** Severities are stated by user effect, not by internal alarm level (OPS-002 rule 1). */
export const INCIDENT_SEVERITIES = [
  'total-outage',
  'hosted-writes-refused',
  'degraded-performance',
  'single-workspace',
] as const

export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number]

export const INCIDENT_STATES = ['open', 'mitigated', 'resolved'] as const

export type IncidentState = (typeof INCIDENT_STATES)[number]

export interface Incident {
  severity: IncidentSeverity
  affectedSurface: string
  workspaceId: string | null
  openedAtMs: number
  transitions: readonly { state: IncidentState; atMs: number }[]
  resolutionCheck: string | null
  escalatedTo: string | null
  invalidReason: string | null
}

export type TransitionResult =
  | { ok: true; incident: Incident }
  | {
      ok: false
      reason: 'no-resolution-check' | 'backwards' | 'needs-workspace' | 'needs-escalation'
      message: string
    }

/**
 * Move an incident. Resolution requires a stated check that the user-visible effect is gone (rule 6); a
 * single-workspace incident records the workspace id and never its content (rule 5); an incident touching
 * money is escalated to a named role (rule 7).
 */
export function transition(input: {
  incident: Incident
  to: IncidentState
  atMs: number
  resolutionCheck?: string
  escalatesMoney?: boolean
  escalatedTo?: string
}): TransitionResult {
  const { incident, to, atMs } = input
  const last = incident.transitions[incident.transitions.length - 1]
  if (last && INCIDENT_STATES.indexOf(to) < INCIDENT_STATES.indexOf(last.state)) {
    return { ok: false, reason: 'backwards', message: 'An incident does not move backwards.' }
  }
  if (to === 'resolved' && !input.resolutionCheck?.trim()) {
    return {
      ok: false,
      reason: 'no-resolution-check',
      message: 'Resolving needs the check that the user-visible effect is gone.',
    }
  }
  if (incident.severity === 'single-workspace' && !incident.workspaceId) {
    return { ok: false, reason: 'needs-workspace', message: 'Name the affected workspace.' }
  }
  if (input.escalatesMoney && !input.escalatedTo) {
    return { ok: false, reason: 'needs-escalation', message: 'Money incidents go to a named role.' }
  }
  return {
    ok: true,
    incident: {
      ...incident,
      transitions: [...incident.transitions, { state: to, atMs }],
      resolutionCheck:
        to === 'resolved' ? (input.resolutionCheck ?? null) : incident.resolutionCheck,
      escalatedTo: input.escalatedTo ?? incident.escalatedTo,
    },
  }
}

/** An incident opened by mistake is closed as invalid with a reason, never deleted (rule 8). */
export function closeInvalid(incident: Incident, reason: string, atMs: number): Incident {
  return {
    ...incident,
    invalidReason: reason,
    transitions: [...incident.transitions, { state: 'resolved', atMs }],
  }
}

/**
 * The customer notice: the feature, whether reading and local work still function, and that nothing was
 * deleted, in that order (OPS-003 rule 1). It goes only to the affected set the health data names.
 */
export function incidentNotice(input: {
  feature: string
  readingWorks: boolean
  localWorks: boolean
  affectedWorkspaceIds: readonly string[]
}): { body: string; recipients: readonly string[] } {
  const still = [
    input.readingWorks ? 'reading still works' : null,
    input.localWorks ? 'work on your own device still works' : null,
  ]
    .filter((s): s is string => s !== null)
    .join(' and ')
  const safety = still ? `Your data is safe, and ${still}.` : 'Your data is safe.'
  return {
    body: `${input.feature} is not working right now. ${safety} Nothing has been deleted.`,
    recipients: input.affectedWorkspaceIds,
  }
}

/**
 * One notice when the incident opens, and one more only when it resolves or the situation materially changes
 * (OPS-003 rule 3). A repeated "still broken" is not sent.
 */
export function shouldNotice(input: {
  lastNotifiedState: IncidentState | null
  nextState: IncidentState
  situationChanged?: boolean
}): boolean {
  if (input.lastNotifiedState === null) return true
  if (input.situationChanged) return true
  if (input.nextState === 'resolved') return input.lastNotifiedState !== 'resolved'
  return false
}
