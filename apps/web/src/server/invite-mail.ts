/**
 * Invitation mail delivery state for the admin screen (WS-2, MLG-001 to MLG-003). Reads the
 * append-only events, hands the last one to `core/admin/invite-mail` for the words and the allowed
 * actions, and states what the mail system reported. Nothing here invents a state: an invitation
 * with no event has just been sent, so it reads as sending.
 */
import * as inviteMailRepo from '@learning-hub/db/repos/invite-mail'
import {
  addressMark,
  canResend,
  failureGuidance,
  repeatFailureLine,
  type ActionOffer,
  type BounceKind,
  type InviteAction,
  type InviteMail,
  type MailState,
} from '@learning-hub/core/admin/invite-mail'

export interface InviteMailRow {
  inviteId: string
  address: string
  role: string
  expiresAt: string
  state: MailState
  stateAt: string
  sendCount: number
  bounceKind: BounceKind | null
  actions: InviteAction[]
  resend: { allowed: boolean; nextAllowedAt: string | null; reason: string }
  addressMarked: boolean
  addressLine: string
  repeatLine: string
}

export function readInviteMail(input: { workspaceId: string; now: string }): InviteMailRow[] {
  const events = inviteMailRepo.listMailEvents(input.workspaceId)
  const invites = inviteMailRepo.listOpenInvites(input.workspaceId, input.now)
  const name = inviteMailRepo.workspaceName(input.workspaceId)

  const byInvite = new Map<string, typeof events>()
  for (const event of events) {
    const list = byInvite.get(event.inviteId) ?? []
    list.push(event)
    byInvite.set(event.inviteId, list)
  }

  return invites.map((invite) => {
    const own = byInvite.get(invite.id) ?? []
    const last = own[own.length - 1]
    const mail: InviteMail = {
      invitationId: invite.id,
      address: invite.email,
      state: last?.state ?? 'sending',
      stateAt: last?.at ?? invite.lastSentAt ?? invite.createdAt,
      sendCount: 1 + own.filter((e) => e.source === 'owner').length,
      bounceKind: last?.bounceKind ?? null,
    }
    const guidance = failureGuidance(mail)
    const actions: ActionOffer[] = guidance.kind === 'none' ? [] : guidance.actions
    const failures = events
      .filter(
        (e) => e.address === invite.email && (e.state === 'bounced' || e.state === 'complained'),
      )
      .map((e) => ({
        address: e.address,
        kind: (e.state === 'complained' ? 'complained' : 'bounced') as 'bounced' | 'complained',
        at: e.at,
        workspaceName: name,
      }))
    const mark = addressMark(failures)
    return {
      inviteId: invite.id,
      address: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
      state: mail.state,
      stateAt: mail.stateAt,
      sendCount: mail.sendCount,
      bounceKind: mail.bounceKind,
      actions: actions.map((a) => a.action),
      resend: canResend(mail, invite.lastSentAt ?? invite.createdAt, input.now),
      addressMarked: mark.flagged,
      addressLine: mark.line,
      repeatLine: repeatFailureLine(failures),
    }
  })
}
