import io

# 1) admin-console.ts: sendImportInvite returns the invitation link the admin can share.
p = 'apps/web/src/server/admin-console.ts'
s = io.open(p, encoding='utf-8').read()
old = """/**
 * CSV-002: one invitation per row, the same invitation a hand-sent invite creates.
 * The invitation token is a secret and this surface sends no email, so the token is
 * dropped here rather than returned to the browser.
 */
export function sendImportInvite(input: {
  workspaceId: string
  actorId: string
  seatLimit: number | null
}): (address: string, role: string) => { ok: boolean; invitationId: string | null; reason: string } {
  return (address, role) => {
    try {
      const created = createInvite(
        {
          workspaceId: input.workspaceId,
          actorId: input.actorId,
          email: address,
          role,
        },
        { seatLimit: input.seatLimit },
      )
      return { ok: true, invitationId: created.inviteId, reason: '' }
    } catch (error) {
      return {
        ok: false,
        invitationId: null,
        reason: error instanceof Error ? error.message : 'refused',
      }
    }
  }
}"""
new = """/**
 * CSV-002: one invitation per row, the same invitation a hand-sent invite creates.
 *
 * This surface sends no email, so the token comes back as the invitation link the admin shares
 * themselves. The link is the only place the token appears; nothing here logs it.
 */
export function sendImportInvite(input: {
  workspaceId: string
  actorId: string
  seatLimit: number | null
}): (
  address: string,
  role: string,
) => { ok: boolean; invitationId: string | null; link: string | null; reason: string } {
  return (address, role) => {
    try {
      const created = createInvite(
        {
          workspaceId: input.workspaceId,
          actorId: input.actorId,
          email: address,
          role,
        },
        { seatLimit: input.seatLimit },
      )
      return {
        ok: true,
        invitationId: created.inviteId,
        link: `/invite/${created.token}`,
        reason: '',
      }
    } catch (error) {
      return {
        ok: false,
        invitationId: null,
        link: null,
        reason: error instanceof Error ? error.message : 'refused',
      }
    }
  }
}"""
assert old in s, 'sendImportInvite not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8').write(s)

# 2) commit route: carry each invitation's link back to the admin.
p = 'apps/web/src/server/handlers/admin/members/import/commit/route.ts'
s = io.open(p, encoding='utf-8').read()
old = """  const result = runImport({
    dryRun,
    send: sendImportInvite({
      workspaceId: body.workspaceId,
      actorId: memberId,
      seatLimit: seatLimit(body.workspaceId, now),
    }),
  })
  return Response.json({ ...result, counts: dryRun.counts, seatNote: dryRun.seatNote })"""
new = """  // The invitation link is the only way an admin can hand this invitation over, because this
  // surface sends no email, so each sent row keeps its own link.
  const links = new Map<string, string>()
  const send = sendImportInvite({
    workspaceId: body.workspaceId,
    actorId: memberId,
    seatLimit: seatLimit(body.workspaceId, now),
  })
  const result = runImport({
    dryRun,
    send: (address, role) => {
      const outcome = send(address, role)
      if (outcome.ok && outcome.link) links.set(address, outcome.link)
      return { ok: outcome.ok, invitationId: outcome.invitationId, reason: outcome.reason }
    },
  })
  return Response.json({
    ...result,
    sent: result.sent.map((row) => ({ ...row, link: links.get(row.address) ?? null })),
    counts: dryRun.counts,
    seatNote: dryRun.seatNote,
  })"""
assert old in s, 'commit send block not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8').write(s)
print('server patches applied')
