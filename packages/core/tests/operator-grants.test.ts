import { describe, expect, it } from 'vitest'
import {
  GRANT_MAX_HOURS,
  GRANT_REASONS,
  editGrantLog,
  extendGrant,
  grantSummary,
  openGrant,
  readThroughGrant,
  writeThroughGrant,
  type Grant,
} from '../src/operator/grants'

const base = {
  id: 'g1',
  workspaceId: 'w1',
  operatorId: 'op1',
  operatorUnderInvestigation: false,
  reason: 'customer_reported_data_fault',
  hours: 2,
  openedAt: '2026-06-01T09:00:00Z',
  approverId: 'op2',
}

function opened(over: Partial<typeof base> = {}): Grant {
  const result = openGrant({ ...base, ...over })
  if (!result.ok) throw new Error(result.reason)
  return result.grant
}

describe('break-glass access (BGL-001 and BGL-002)', () => {
  it('opens a read-only grant for one workspace, one reason and one window', () => {
    const grant = opened()
    expect(grant.workspaceId).toBe('w1')
    expect(grant.reason).toBe('customer_reported_data_fault')
    expect(grant.expiresAt).toBe('2026-06-01T11:00:00.000Z')
    expect(grant.readOnly).toBe(true)
    expect(GRANT_REASONS).toHaveLength(4)
  })

  it('refuses a reason outside the closed list and an open-ended window', () => {
    const badReason = openGrant({ ...base, reason: 'curiosity' })
    expect(badReason.ok).toBe(false)
    if (badReason.ok) throw new Error('expected a refusal')
    expect(badReason.record?.action).toBe('operator.grant.refused')
    expect(openGrant({ ...base, hours: GRANT_MAX_HOURS + 1 }).ok).toBe(false)
    expect(openGrant({ ...base, hours: 0 }).ok).toBe(false)
  })

  it('refuses self-approval and an operator under investigation', () => {
    expect(openGrant({ ...base, approverId: 'op1' }).ok).toBe(false)
    expect(openGrant({ ...base, operatorUnderInvestigation: true }).ok).toBe(false)
  })

  it('refuses a read after expiry and records the attempt', () => {
    const grant = opened()
    const late = readThroughGrant({
      grant,
      at: '2026-06-01T11:00:01Z',
      targetWorkspaceId: 'w1',
      kind: 'content',
      count: 3,
    })
    expect(late.ok).toBe(false)
    if (late.ok) throw new Error('expected a refusal')
    expect(late.log.action).toBe('operator.grant.attempt')
    expect(late.reason).toContain('expired')
  })

  it('refuses another workspace and any secret, and records a normal read by kind and count', () => {
    const grant = opened()
    expect(
      readThroughGrant({
        grant,
        at: '2026-06-01T09:30:00Z',
        targetWorkspaceId: 'w2',
        kind: 'content',
        count: 1,
      }).ok,
    ).toBe(false)
    expect(
      readThroughGrant({
        grant,
        at: '2026-06-01T09:30:00Z',
        targetWorkspaceId: 'w1',
        kind: 'secret',
        count: 1,
      }).ok,
    ).toBe(false)
    const read = readThroughGrant({
      grant,
      at: '2026-06-01T09:30:00Z',
      targetWorkspaceId: 'w1',
      kind: 'member',
      count: 12,
    })
    if (!read.ok) throw new Error(read.reason)
    expect(read).toMatchObject({ kind: 'member', count: 12 })
    expect(read.log.action).toBe('operator.grant.read')
  })

  it('has no write path and no way to edit the log', () => {
    expect(writeThroughGrant().ok).toBe(false)
    expect(writeThroughGrant().reason).toContain('read-only')
    expect(editGrantLog().ok).toBe(false)
    expect(editGrantLog().reason).toContain('append-only')
  })

  it('treats an extension as a new grant and records an unused grant as unused', () => {
    const grant = opened()
    const extended = extendGrant(grant, {
      newGrantId: 'g2',
      reason: 'security_investigation',
      hours: 1,
      openedAt: '2026-06-01T11:05:00Z',
      approverId: 'op3',
      operatorUnderInvestigation: false,
    })
    if (!extended.ok) throw new Error(extended.reason)
    expect(extended.grant.id).toBe('g2')
    expect(extended.grant.reason).toBe('security_investigation')
    const summary = grantSummary(grant, [])
    expect(summary.used).toBe(false)
    expect(summary.contentRecorded).toBe(false)
  })
})
