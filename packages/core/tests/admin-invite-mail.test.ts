import { describe, expect, it } from 'vitest'
import {
  RESEND_MIN_INTERVAL_MINUTES,
  acceptedKeepsHistory,
  addressMark,
  advanceMailState,
  canResend,
  failureGuidance,
  invitationExpiry,
  invitationMailRow,
  repeatFailureLine,
  type InviteMail,
  type MailEvent,
} from '../src/admin/invite-mail'

const base: InviteMail = {
  invitationId: 'inv_1',
  address: 'sam@example.com',
  state: 'sending',
  stateAt: '2026-06-01T09:00:00Z',
  sendCount: 1,
  bounceKind: null,
}

function step(mail: InviteMail, event: MailEvent): InviteMail {
  const next = advanceMailState(mail, event, 'u1')
  if (!next.ok) throw new Error(next.reason)
  return next.mail
}

describe('invitation mail delivery status (MLG-001 to MLG-003)', () => {
  it('advances sending to sent to delivered, and says delivery is not reading', () => {
    const sent = step(base, { kind: 'sent', at: '2026-06-01T09:01:00Z' })
    expect(sent.state).toBe('sent')
    expect(sent.stateAt).toBe('2026-06-01T09:01:00Z')
    const delivered = step(sent, { kind: 'delivered', at: '2026-06-01T09:02:00Z' })
    const row = invitationMailRow(delivered)
    expect(row.state).toBe('delivered')
    expect(row.stateAt).toBe('2026-06-01T09:02:00Z')
    expect(row.sendCount).toBe(1)
    expect(row.note).toContain('not proof anyone read it')
  })

  it('starts a fresh state line on a resend and counts the send', () => {
    const delivered = step(base, { kind: 'delivered', at: '2026-06-01T09:02:00Z' })
    const resent = advanceMailState(delivered, { kind: 'resent', at: '2026-06-01T10:00:00Z' }, 'u1')
    if (!resent.ok) throw new Error(resent.reason)
    expect(resent.freshSendLine).toBe(true)
    expect(resent.mail.state).toBe('sending')
    expect(resent.mail.sendCount).toBe(2)
    expect(resent.history).toMatchObject({ invitationId: 'inv_1', actorId: 'u1', state: 'sending' })
  })

  it('refuses an event that cannot follow the current state', () => {
    const bounced = step(base, {
      kind: 'bounced',
      at: '2026-06-01T09:05:00Z',
      bounceKind: 'mailbox_full',
    })
    const late = advanceMailState(bounced, { kind: 'delivered', at: '2026-06-01T09:06:00Z' })
    expect(late.ok).toBe(false)
    if (late.ok) throw new Error('expected a refusal')
    expect(late.reason).toContain('bounced')
  })

  it('names the bounce kind and offers only the actions that fit it', () => {
    const rejected = step(base, {
      kind: 'bounced',
      at: '2026-06-01T09:05:00Z',
      bounceKind: 'address_rejected',
    })
    const rejectedGuidance = failureGuidance(rejected)
    if (rejectedGuidance.kind !== 'bounce') throw new Error('expected a bounce')
    expect(rejectedGuidance.plainWords).toContain('no such mailbox')
    expect(rejectedGuidance.actions.map((a) => a.action)).toEqual(['fix_address', 'revoke'])

    const full = step(base, {
      kind: 'bounced',
      at: '2026-06-01T09:05:00Z',
      bounceKind: 'mailbox_full',
    })
    const fullGuidance = failureGuidance(full)
    if (fullGuidance.kind !== 'bounce') throw new Error('expected a bounce')
    expect(fullGuidance.plainWords).toContain('full')
    expect(fullGuidance.actions.map((a) => a.action)).toContain('resend')
  })

  it('offers no resend after a complaint, and refuses one', () => {
    const complained = step(base, { kind: 'complained', at: '2026-06-01T09:07:00Z' })
    const guidance = failureGuidance(complained)
    if (guidance.kind !== 'complaint') throw new Error('expected a complaint')
    expect(guidance.resendOffered).toBe(false)
    expect(guidance.actions.map((a) => a.action)).toEqual(['revoke'])
    const attempt = advanceMailState(complained, { kind: 'resent', at: '2026-06-01T10:00:00Z' })
    expect(attempt.ok).toBe(false)
    if (attempt.ok) throw new Error('expected a refusal')
    expect(attempt.reason).toContain('junk')
  })

  it('marks an address after two bounces, and flags a complaint', () => {
    const twice = addressMark([
      {
        address: 'sam@example.com',
        kind: 'bounced',
        at: '2026-05-01T09:00:00Z',
        workspaceName: 'Atlas',
      },
      {
        address: 'sam@example.com',
        kind: 'bounced',
        at: '2026-05-02T09:00:00Z',
        workspaceName: 'Atlas',
      },
    ])
    expect(twice).toMatchObject({ flagged: true, bounces: 2, complained: false })
    expect(twice.line).toContain('bounced 2 times')
    const complained = addressMark([
      {
        address: 'sam@example.com',
        kind: 'complained',
        at: '2026-05-01T09:00:00Z',
        workspaceName: 'Atlas',
      },
    ])
    expect(complained.flagged).toBe(true)
    expect(complained.line).toContain('junk')
  })

  it('rate limits a resend and states when it is possible again', () => {
    expect(RESEND_MIN_INTERVAL_MINUTES).toBe(10)
    const delivered = step(base, { kind: 'delivered', at: '2026-06-01T09:00:00Z' })
    const blocked = canResend(delivered, '2026-06-01T09:00:00Z', '2026-06-01T09:05:00Z')
    expect(blocked.allowed).toBe(false)
    expect(blocked.nextAllowedAt).toBe('2026-06-01T09:10:00.000Z')
    const allowed = canResend(delivered, '2026-06-01T09:00:00Z', '2026-06-01T09:11:00Z')
    expect(allowed.allowed).toBe(true)
    expect(allowed.nextAllowedAt).toBeNull()
  })

  it('leaves the invitation expiry exactly as it was', () => {
    const bounced = step(base, {
      kind: 'bounced',
      at: '2026-06-01T09:05:00Z',
      bounceKind: 'server_refused',
    })
    const expiry = invitationExpiry(bounced, '2026-06-08T09:00:00Z')
    expect(expiry).toMatchObject({ expiresAt: '2026-06-08T09:00:00Z', unchanged: true })
    expect(expiry.note).toContain('never extends')
  })

  it('keeps the mail story of an accepted invitation', () => {
    const sent = step(base, { kind: 'sent', at: '2026-06-01T09:01:00Z' })
    const history = advanceMailState(sent, { kind: 'delivered', at: '2026-06-01T09:02:00Z' })
    if (!history.ok) throw new Error(history.reason)
    const kept = acceptedKeepsHistory(sent, [history.history])
    expect(kept).toMatchObject({ kept: true, markedAccepted: true })
    expect(kept.rows).toHaveLength(1)
  })

  it('notes a repeated failure across the owner workspaces in one line', () => {
    const line = repeatFailureLine([
      {
        address: 'sam@example.com',
        kind: 'bounced',
        at: '2026-05-01T09:00:00Z',
        workspaceName: 'Atlas',
      },
      {
        address: 'sam@example.com',
        kind: 'bounced',
        at: '2026-05-02T09:00:00Z',
        workspaceName: 'Beacon',
      },
      {
        address: 'sam@example.com',
        kind: 'bounced',
        at: '2026-05-03T09:00:00Z',
        workspaceName: 'Atlas',
      },
    ])
    expect(line).toContain('failed 3 times')
    expect(line).toContain('Atlas')
    expect(line).toContain('Beacon')
    expect(line).toContain('2026-05-01T09:00:00Z')
  })
})
