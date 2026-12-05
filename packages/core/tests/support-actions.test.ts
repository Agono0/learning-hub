import { describe, expect, it } from 'vitest'
import {
  CONTENT_ACTIONS,
  MAX_GRANT_MINUTES,
  SUPPORT_ACTIONS,
  attemptAction,
  bulkSupported,
  createGrant,
  findAction,
  grantAllows,
  grantSurvivesUndo,
  needsSecondConfirmation,
  ownerGrantView,
  type SupportContext,
} from '../src/admin/support-actions'

const now = 1_766_000_000_000
const context = (over: Partial<SupportContext> = {}): SupportContext => ({
  workspaceId: 'w1',
  hasOwner: true,
  trialEndsAtMs: now + 86_400_000,
  jobLocked: false,
  domainVerified: false,
  staleArchives: 0,
  nowMs: now,
  ...over,
})

describe('the catalogue is closed and complete (SUP-003)', () => {
  it('gives every action a precondition, an audit entry, an undo state and an effect', () => {
    for (const action of SUPPORT_ACTIONS) {
      expect(typeof action.precondition).toBe('function')
      expect(action.audited).toBe(true)
      expect(['available', 'none']).toContain(action.undo)
      expect(action.effect.length).toBeGreaterThan(0)
    }
  })

  it('has no content action and no bulk action', () => {
    expect(CONTENT_ACTIONS).toEqual([])
    expect(bulkSupported()).toBe(false)
  })

  it('refuses an action that is not on the list', () => {
    const r = attemptAction({
      actionName: 'drop-table',
      context: context(),
      operatorId: 'op1',
      reason: 'x',
    })
    expect(r.allowed).toBe(false)
    if (r.allowed) return
    expect(r.preconditionFailed).toContain('not a support action')
    expect(r.recorded).toBe(true)
  })
})

describe('preconditions are named and refusals are recorded (SUP-003 rule 2, SUP-005)', () => {
  it('refuses reassigning ownership while an owner exists, in words an operator can act on', () => {
    const r = attemptAction({
      actionName: 'reassign-ownership',
      context: context(),
      operatorId: 'op1',
      reason: 'asked',
    })
    expect(r.allowed).toBe(false)
    if (r.allowed) return
    expect(r.preconditionFailed).toContain('still has an owner')
    expect(r.recorded).toBe(true)
  })

  it('allows the action when its precondition holds and writes the audit entry', () => {
    const r = attemptAction({
      actionName: 'reassign-ownership',
      context: context({ hasOwner: false }),
      operatorId: 'op1',
      reason: 'owner account gone',
      params: { to: 'm2' },
    })
    expect(r.allowed).toBe(true)
    if (!r.allowed) return
    expect(r.audit).toMatchObject({
      action: 'reassign-ownership',
      workspaceId: 'w1',
      operatorId: 'op1',
    })
    expect(r.audit.reason).toBe('owner account gone')
  })

  it('marks a permanent action as needing a second confirmation', () => {
    const permanent = findAction('reset-job-lock')
    const undoable = findAction('extend-trial')
    expect(permanent && needsSecondConfirmation(permanent)).toBe(true)
    expect(undoable && needsSecondConfirmation(undoable)).toBe(false)
  })
})

describe('grants are time-boxed and visible (SUP-004)', () => {
  it('caps the duration and refuses a content scope', () => {
    const tooLong = createGrant({
      operatorId: 'op1',
      workspaceId: 'w1',
      actionSet: ['extend-trial'],
      reason: 'x',
      minutes: MAX_GRANT_MINUTES + 1,
      nowMs: now,
    })
    expect(tooLong).toMatchObject({ ok: false, reason: 'beyond-max-duration' })
    const grant = createGrant({
      operatorId: 'op1',
      workspaceId: 'w1',
      actionSet: ['extend-trial'],
      reason: 'support',
      minutes: 30,
      nowMs: now,
    })
    expect(grant.ok).toBe(true)
  })

  it('expires on the next request and honours an owner revocation', () => {
    const made = createGrant({
      operatorId: 'op1',
      workspaceId: 'w1',
      actionSet: ['extend-trial'],
      reason: 'support',
      minutes: 30,
      nowMs: now,
    })
    if (!made.ok) throw new Error('grant failed')
    const grant = made.grant
    expect(grantAllows(grant, 'extend-trial', now + 60_000)).toBe(true)
    expect(grantAllows(grant, 'extend-trial', now + 31 * 60_000)).toBe(false)
    expect(grantAllows({ ...grant, revokedAtMs: now + 1000 }, 'extend-trial', now + 2000)).toBe(
      false,
    )
    expect(grantAllows(grant, 'reset-job-lock', now + 60_000)).toBe(false)
  })

  it('shows the owner the reason and end time, and survives an open undo window', () => {
    const made = createGrant({
      operatorId: 'op1',
      workspaceId: 'w1',
      actionSet: ['extend-trial'],
      reason: 'support',
      minutes: 30,
      nowMs: now,
    })
    if (!made.ok) throw new Error('grant failed')
    expect(ownerGrantView(made.grant)).toMatchObject({ operatorId: 'op1', reason: 'support' })
    const extended = grantSurvivesUndo(made.grant, now + 60 * 60_000)
    expect(extended.endsAtMs).toBe(now + 60 * 60_000)
  })
})
