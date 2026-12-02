import { describe, expect, it } from 'vitest'
import {
  checkRunbooks,
  closeInvalid,
  incidentNotice,
  shouldNotice,
  transition,
  type Incident,
  type JobSpec,
  type Runbook,
} from '../src/admin/runbooks'

const now = 1_766_000_000_000
const job: JobSpec = {
  name: 'retention-run',
  schedule: 'daily 03:00',
  expectedDurationMinutes: 5,
  staleAfterMinutes: 60,
  mustNotRunTwice: true,
}
const runbook: Runbook = {
  jobName: 'retention-run',
  schedule: 'daily 03:00',
  expectedDurationMinutes: 5,
  staleAfterMinutes: 60,
  userVisibleEffectIfLate: 'Deleted items stay visible one more day.',
  firstChecks: ['lock row', 'last run row', 'job log'],
  lock: 'job_locks:retention-run',
  safeRetry: 'Clear the lock only after the previous process is gone, then run by hand.',
  healthRow: 'health.retention',
}

describe('every job has a complete runbook (OPS-001)', () => {
  it('passes when the runbook matches the registry', () => {
    expect(checkRunbooks([job], [runbook])).toEqual({ ok: true })
  })

  it('fails a job without a runbook', () => {
    const r = checkRunbooks([job], [])
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.missing[0]).toContain('no runbook')
  })

  it('fails a runbook that drifts from the registry or omits its lock', () => {
    const r = checkRunbooks(
      [job],
      [{ ...runbook, schedule: 'hourly', lock: null, staleAfterMinutes: 5 }],
    )
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.missing.join(' ')).toContain('schedule differs')
    expect(r.missing.join(' ')).toContain('must name its lock')
    expect(r.missing.join(' ')).toContain('stale age differs')
  })
})

const incident = (over: Partial<Incident> = {}): Incident => ({
  severity: 'hosted-writes-refused',
  affectedSurface: 'retention-run',
  workspaceId: null,
  openedAtMs: now,
  transitions: [{ state: 'open', atMs: now }],
  resolutionCheck: null,
  escalatedTo: null,
  invalidReason: null,
  ...over,
})

describe('an incident has states and times (OPS-002)', () => {
  it('moves forward and records the transition time', () => {
    const r = transition({ incident: incident(), to: 'mitigated', atMs: now + 60_000 })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.incident.transitions.at(-1)).toEqual({ state: 'mitigated', atMs: now + 60_000 })
  })

  it('refuses a backwards move and a resolution without a check', () => {
    const mitigated = transition({ incident: incident(), to: 'mitigated', atMs: now + 1 })
    if (!mitigated.ok) throw new Error('failed')
    expect(transition({ incident: mitigated.incident, to: 'open', atMs: now + 2 })).toMatchObject({
      ok: false,
      reason: 'backwards',
    })
    expect(
      transition({ incident: mitigated.incident, to: 'resolved', atMs: now + 3 }),
    ).toMatchObject({ ok: false, reason: 'no-resolution-check' })
    const resolved = transition({
      incident: mitigated.incident,
      to: 'resolved',
      atMs: now + 3,
      resolutionCheck: 'writes accepted again',
    })
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    expect(resolved.incident.resolutionCheck).toBe('writes accepted again')
  })

  it('requires a workspace for a single-workspace incident and an escalation for money', () => {
    expect(
      transition({
        incident: incident({ severity: 'single-workspace' }),
        to: 'mitigated',
        atMs: now + 1,
      }),
    ).toMatchObject({ ok: false, reason: 'needs-workspace' })
    expect(
      transition({
        incident: incident({ workspaceId: 'w1', severity: 'single-workspace' }),
        to: 'mitigated',
        atMs: now + 1,
        escalatesMoney: true,
      }),
    ).toMatchObject({ ok: false, reason: 'needs-escalation' })
  })

  it('closes a mistaken incident as invalid with a reason, not deleted', () => {
    const closed = closeInvalid(incident(), 'false alarm', now + 5)
    expect(closed.invalidReason).toBe('false alarm')
    expect(closed.transitions.at(-1)?.state).toBe('resolved')
  })
})

describe('the customer notice (OPS-003)', () => {
  it('states the feature, what still works and that nothing was deleted, in that order', () => {
    const n = incidentNotice({
      feature: 'Retention runs',
      readingWorks: true,
      localWorks: true,
      affectedWorkspaceIds: ['w1'],
    })
    expect(n.body.indexOf('not working')).toBeLessThan(n.body.indexOf('reading still works'))
    expect(n.body.indexOf('reading still works')).toBeLessThan(
      n.body.indexOf('Nothing has been deleted'),
    )
    expect(n.recipients).toEqual(['w1'])
  })

  it('sends once on open, once on resolution, and not for a repeated open', () => {
    expect(shouldNotice({ lastNotifiedState: null, nextState: 'open' })).toBe(true)
    expect(shouldNotice({ lastNotifiedState: 'open', nextState: 'open' })).toBe(false)
    expect(shouldNotice({ lastNotifiedState: 'open', nextState: 'resolved' })).toBe(true)
    expect(
      shouldNotice({ lastNotifiedState: 'open', nextState: 'mitigated', situationChanged: true }),
    ).toBe(true)
  })
})
