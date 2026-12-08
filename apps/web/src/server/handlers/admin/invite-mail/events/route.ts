/**
 * POST /api/admin/invite-mail/events — the mail system reports what happened to an invitation's
 * mail (WS-2, MLG-001 rule 2). There is no mailer in this repo, so this endpoint is the only source
 * of a delivery state: the screen never guesses one.
 *
 * Authenticated by a shared secret, not by a person: the header `x-learning-hub-mail-token` must
 * equal `LEARNING_HUB_MAIL_WEBHOOK_TOKEN`, compared in constant time. When that variable is unset
 * the endpoint answers 503 rather than accepting unauthenticated events.
 *
 * An event that cannot follow the current state is refused with 409 and its reason, never stored
 * out of order (MLG-001 rules 1 to 4).
 */
import { z } from 'zod'
import * as inviteMailRepo from '@learning-hub/db/repos/invite-mail'
import {
  advanceMailState,
  MAIL_WEBHOOK_TOKEN_ENV,
  MAIL_WEBHOOK_TOKEN_HEADER,
  type InviteMail,
  type MailEvent,
} from '@learning-hub/core/admin/invite-mail'
import { ApiError, readJson, withRoute } from '@/lib/api'

export const access = { public: true, scope: 'possession' } as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  inviteId: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(320),
  kind: z.enum(['send_started', 'sent', 'delivered', 'bounced', 'complained']),
  at: z.string().datetime().optional(),
  bounceKind: z.enum(['address_rejected', 'mailbox_full', 'server_refused']).optional(),
})

/** Constant-time over equal lengths, without a Node import: the handler also runs in the webview. */
function sameToken(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given)
  const b = new TextEncoder().encode(expected)
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}

export const POST = withRoute(async (req: Request) => {
  const expected = process.env[MAIL_WEBHOOK_TOKEN_ENV]
  if (!expected)
    throw new ApiError(503, 'Mail events are not configured', undefined, 'mail_events_unconfigured')
  const given = req.headers.get(MAIL_WEBHOOK_TOKEN_HEADER) ?? ''
  if (!sameToken(given, expected))
    throw new ApiError(401, 'Not allowed', undefined, 'bad_mail_token')

  const body = await readJson(req, bodySchema)
  const events = inviteMailRepo
    .listMailEvents(body.workspaceId)
    .filter((e) => e.inviteId === body.inviteId)
  const last = events[events.length - 1]
  const at = body.at ?? new Date().toISOString()
  const current: InviteMail = {
    invitationId: body.inviteId,
    address: body.address,
    state: last?.state ?? 'sending',
    stateAt: last?.at ?? at,
    sendCount: 1,
    bounceKind: last?.bounceKind ?? null,
  }
  const event: MailEvent =
    body.kind === 'bounced'
      ? { kind: 'bounced', at, bounceKind: body.bounceKind ?? 'server_refused' }
      : { kind: body.kind, at }
  const advanced = advanceMailState(current, event)
  if (!advanced.ok) throw new ApiError(409, advanced.reason, undefined, 'out_of_order_event')
  inviteMailRepo.appendMailEvent(body.workspaceId, {
    inviteId: body.inviteId,
    address: body.address,
    state: advanced.mail.state,
    bounceKind: advanced.mail.bounceKind,
    actorId: null,
    source: 'mail',
    at,
  })
  return Response.json({ state: advanced.mail.state, stateAt: at })
})
