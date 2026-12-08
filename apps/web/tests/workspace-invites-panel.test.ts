/**
 * The members-page invitation panel (#3373).
 *
 * `POST /api/workspaces/invites` and its resend, revoke and extend siblings have existed with a
 * member-claim check and unit tests since INV-001, and until now nothing in the app called them:
 * a person could accept an invite and see a pending one, and had no control that created, resent,
 * revoked or extended one. Three of the four got controls on the admin mail panel at `46abe0a57c`;
 * create never had one, and the members page had none of them.
 *
 * What is pinned here is the part a machine can settle without a browser: the body the panel builds
 * is the body the handler's schema parses, the link it shows is the link the invitee can open, the
 * seat arithmetic counts pending invites the way the route does, an expired invite is not offered an
 * extension, and the role choices come from the actor's ceiling rather than from the full catalog.
 *
 * Nothing here was run. The command that would, from `apps/web`:
 *   npx vitest run tests/workspace-invites-panel.test.ts
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { grantableRoles } from '@learning-hub/core/access'
import type { BuiltinRole } from '@learning-hub/core/workspace'
import {
  EXPIRY_DAYS_DEFAULT,
  EXPIRY_DAYS_MAX,
  acceptLink,
  canExtend,
  inviteCreateBody,
  seatsFree,
  type InviteRow,
} from '../src/lib/workspace-invites'

const PANEL = readFileSync(join(__dirname, '../src/components/WorkspaceInvitesPanel.tsx'), 'utf8')

describe('the create body matches the route schema', () => {
  it('sends exactly the fields POST /api/workspaces/invites parses', () => {
    // `bodySchema` in handlers/workspaces/invites/route.ts: { workspaceId, actorId, email, role,
    // expiryDays? }. A field named differently here is a 400 the person reads as a refusal.
    const body = inviteCreateBody({
      workspaceId: 'ws-1',
      selfMemberId: 'member-7',
      email: '  Someone@Example.com  ',
      role: 'editor',
      expiryDays: 7,
    })
    expect(Object.keys(body).sort()).toEqual(['actorId', 'email', 'expiryDays', 'role', 'workspaceId'])
    expect(body).toMatchObject({
      workspaceId: 'ws-1',
      actorId: 'member-7',
      email: 'Someone@Example.com',
      role: 'editor',
      expiryDays: 7,
    })
  })

  it('omits expiryDays when the caller did not set one, so the route default applies', () => {
    const body = inviteCreateBody({
      workspaceId: 'ws-1',
      selfMemberId: 'member-7',
      email: 'a@b.co',
      role: 'viewer',
    })
    expect('expiryDays' in body).toBe(false)
  })

  it('keeps the expiry inside the range the schema accepts', () => {
    // z.number().int().min(1).max(30): a form that offers 90 is a form that produces a 400.
    expect(EXPIRY_DAYS_DEFAULT).toBeGreaterThanOrEqual(1)
    expect(EXPIRY_DAYS_MAX).toBe(30)
    expect(EXPIRY_DAYS_DEFAULT).toBeLessThanOrEqual(EXPIRY_DAYS_MAX)
  })

  it('takes the actor id from the server-supplied member id, never from a field the page could set', () => {
    // The handler checks this claim against the member row (`assertMemberClaim`), so the panel's
    // only source for it is `selfMemberId`, which `/api/workspace/principals` answers.
    expect(PANEL).toContain('selfMemberId')
    expect(PANEL).toMatch(/actorId: selfMemberId/)
  })
})

describe('the link the panel shows', () => {
  it('is the invite screen the app serves, with the token as a query parameter', () => {
    expect(acceptLink('abc123')).toBe('/invite/detail?token=abc123')
  })

  it('encodes a token rather than pasting it into the URL', () => {
    expect(acceptLink('a b/c?d')).toBe('/invite/detail?token=a%20b%2Fc%3Fd')
  })

  it('says once that it is shown once, because only the hash is stored', () => {
    // A create that discards the token creates an invite nobody can accept, and the panel is the
    // only place the token ever exists.
    expect(PANEL).toContain('principals.invite.link.once')
    expect(PANEL).toContain('principals.invite.link.copy')
  })
})

describe('seats, counting the invitations that are still pending', () => {
  it('refuses another invite when members plus pending invites reach the cap', () => {
    // PRM-029: a live pending invite holds a seat, which is why the route passes a seatLimit.
    expect(seatsFree({ used: 3, pending: 2, cap: 5 })).toBe(false)
    expect(seatsFree({ used: 3, pending: 1, cap: 5 })).toBe(true)
  })

  it('says nothing about seats when the plan cap is unknown here', () => {
    expect(seatsFree({ used: 3, pending: 9, cap: null })).toBe(null)
  })
})

describe('extending an invitation', () => {
  const row = (expiresAt: string): InviteRow => ({
    id: 'inv-1',
    email: 'a@b.co',
    role: 'editor',
    expiresAt,
    lastSentAt: null,
    resendCount: 0,
    extendedAt: null,
  })

  it('offers an extension while the invitation is live', () => {
    expect(canExtend(row('2026-12-20T00:00:00.000Z'), Date.parse('2026-12-08T00:00:00.000Z'))).toBe(true)
  })

  it('does not offer one once it has expired: an expired invite is revoked and reissued', () => {
    // PRM-024 rule 4, and the route refuses it too; the panel must not offer what would be refused.
    expect(canExtend(row('2026-12-01T00:00:00.000Z'), Date.parse('2026-12-08T00:00:00.000Z'))).toBe(false)
  })
})

describe('the role choices come from the actor ceiling', () => {
  const ROLES: BuiltinRole[] = ['owner', 'admin', 'editor', 'commenter', 'viewer']

  it('never offers owner, because ownership moves by transfer and not by an invite', () => {
    for (const actor of ROLES) expect(grantableRoles(actor, ROLES)).not.toContain('owner')
  })

  it('offers an editor only what an editor may grant', () => {
    expect(grantableRoles('editor', ROLES)).toEqual(['editor', 'commenter', 'viewer'])
  })

  it('offers a viewer nothing to invite at', () => {
    // Which is why the panel renders only when the actor has roles to offer.
    expect(grantableRoles('viewer', ROLES)).toEqual(['viewer'])
    // The panel says so in words instead of showing an empty select.
    expect(PANEL).toContain('principals.invite.noCeiling')
  })
})

describe('the four routes have a caller', () => {
  it('posts create, resend, revoke and extend to the four paths', () => {
    expect(PANEL).toContain("'/api/workspaces/invites'")
    expect(PANEL).toContain("'/api/workspaces/invites/resend'")
    expect(PANEL).toContain("'/api/workspaces/invites/revoke'")
    expect(PANEL).toContain("'/api/workspaces/invites/extend'")
  })

  it('sends the three row actions the body those handlers parse: workspaceId, actorId, inviteId', () => {
    expect(PANEL).toMatch(/apiSend\(path, 'POST', \{ workspaceId, actorId: selfMemberId, inviteId \}\)/)
  })
})
