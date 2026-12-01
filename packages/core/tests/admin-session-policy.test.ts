import { describe, expect, it } from 'vitest'
import {
  TIMEOUT_OPTIONS_HOURS,
  loosenPolicy,
  perWorkspaceLine,
  policyStatement,
  returnAfterTimeout,
  setSessionPolicy,
  timeoutEnding,
  type PolicySession,
  type SessionPolicy,
} from '../src/admin/session-policy'

const off: SessionPolicy = {
  maxAgeHours: 0,
  updatedBy: 'owner-1',
  updatedAt: '2026-06-01T00:00:00Z',
}

function session(over: Partial<PolicySession> = {}): PolicySession {
  return {
    id: 's1',
    memberId: 'm1',
    signedInAt: '2026-06-01T00:00:00Z',
    endedAt: null,
    ...over,
  }
}

describe('session timeout policy (STO-001 to STO-003)', () => {
  it('is off by default and takes its value from the stated set', () => {
    expect(TIMEOUT_OPTIONS_HOURS[0]).toBe(0)
    const refused = setSessionPolicy({
      actorRole: 'owner',
      actorId: 'owner-1',
      current: off,
      nextHours: 5,
      sessions: [],
      now: '2026-06-02T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toContain('0, 8, 24, 168')
  })

  it('is owner-only', () => {
    const refused = setSessionPolicy({
      actorRole: 'admin',
      actorId: 'a1',
      current: off,
      nextHours: 24,
      sessions: [],
      now: '2026-06-02T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
  })

  it('states how many sessions will end before it ends them, owners included', () => {
    const change = setSessionPolicy({
      actorRole: 'owner',
      actorId: 'owner-1',
      current: off,
      nextHours: 24,
      sessions: [
        session({ id: 'old', signedInAt: '2026-05-30T00:00:00Z' }),
        session({ id: 'fresh', signedInAt: '2026-06-01T20:00:00Z' }),
        session({
          id: 'gone',
          signedInAt: '2026-05-01T00:00:00Z',
          endedAt: '2026-05-02T00:00:00Z',
        }),
      ],
      now: '2026-06-02T00:00:00Z',
    })
    expect(change.ok).toBe(true)
    if (!change.ok) throw new Error('expected success')
    expect(change.preChangeCount).toBe(1)
    expect(change.endsIds).toEqual(['old'])
    expect(change.line).toContain('owners included')
    expect(change.audit.oldHours).toBe(0)
    expect(change.audit.newHours).toBe(24)
    expect(change.audit.affectedCount).toBe(1)
  })

  it('never resurrects an ended session when loosened or turned off', () => {
    const loosened = loosenPolicy({ endsIds: ['old', 'older'] })
    expect(loosened.appliesTo).toBe('future sessions')
    expect(loosened.resurrected).toEqual([])
    expect(loosened.line).toContain('cannot come back')

    const turnedOff = setSessionPolicy({
      actorRole: 'owner',
      actorId: 'owner-1',
      current: { maxAgeHours: 8, updatedBy: 'owner-1', updatedAt: '2026-06-01T00:00:00Z' },
      nextHours: 0,
      sessions: [session({ signedInAt: '2026-05-01T00:00:00Z' })],
      now: '2026-06-02T00:00:00Z',
    })
    expect(turnedOff.ok).toBe(true)
    if (!turnedOff.ok) throw new Error('expected success')
    expect(turnedOff.endsIds).toEqual([])
    expect(turnedOff.line).toContain('stay ended')
  })

  it('names the policy in the ending message and records its own history kind', () => {
    const ending = timeoutEnding({ workspaceName: 'Nile Study', maxAgeHours: 24 })
    expect(ending.message).toContain('Nile Study requires signing in again every 24 hours')
    expect(ending.historyKind).toBe('policy_timeout')
  })

  it('returns the member to where they were with drafts intact, and lets a confirmation finish', () => {
    const back = returnAfterTimeout({
      page: '/courses/algebra/lesson-3',
      draftsHeld: ['essay draft'],
    })
    expect(back.page).toBe('/courses/algebra/lesson-3')
    expect(back.draftsSurvive).toBe(true)
    expect(back.drafts).toEqual(['essay draft'])
    expect(back.midConfirmRule).toContain('not interrupted')
  })

  it('keeps policies per workspace', () => {
    expect(perWorkspaceLine({ workspaceNames: ['Nile Study', 'Home Study'] }).line).toContain(
      'each follow that workspace',
    )
  })

  it('audits changes, admits no exceptions, and shows the value to every member', () => {
    const statement = policyStatement({
      maxAgeHours: 8,
      updatedBy: 'owner-1',
      updatedAt: '2026-06-02T00:00:00Z',
    })
    expect(statement.auditLine).toContain('owner-1')
    expect(statement.auditLine).toContain('the sessions it ends')
    expect(statement.exceptions.exists).toBe(false)
    expect(statement.exceptions.why).toContain('backdoor with a settings page')
    expect(statement.memberLine).toBe('Sessions in this workspace end 8 hours after sign-in.')
    expect(
      policyStatement({ maxAgeHours: 0, updatedBy: 'owner-1', updatedAt: '2026-06-02T00:00:00Z' })
        .memberLine,
    ).toContain('not ended by age')
  })
})
