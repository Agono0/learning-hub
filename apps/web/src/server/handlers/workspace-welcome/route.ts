/**
 * /api/workspace-welcome — the first screen inside someone else's workspace (COL-150, COL-151).
 *
 * GET reads the invite the person already holds, the member row their acceptance created and their
 * own tip state, and answers the facts plus the plan the core rules build from them. POST stamps the
 * two things a first entry changes: that this member has now entered this workspace, and that the
 * account hid the checklist.
 *
 * A member session is allowed here: the person who just accepted an invite holds one, pinned to the
 * workspace they joined. The invite token is the credential for the facts; the session is what makes
 * the read a person's own.
 */
import { z } from 'zod'
import { jsonError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { silenceTipFor } from '@learning-hub/db/repos/onboarding-tips'
import { getWorkspaceWelcome, markWorkspaceEntered } from '@learning-hub/db/repos/workspace-welcome'
import { WELCOME_TIP_ID, firstEntryPlan } from '@learning-hub/core/workspace-onboarding'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ token: z.string().trim().min(10).max(300) })
const bodySchema = z.object({
  token: z.string().trim().min(10).max(300),
  action: z.enum(['seen', 'dismiss-checklist']),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const { token } = readQuery(req, querySchema)
  const view = getWorkspaceWelcome({ token, ownerId: principal.actorId })
  if (!view) return jsonError(404, 'This invite is not available', undefined, 'not_found')
  return Response.json({
    view,
    plan: firstEntryPlan({
      role: view.member?.role ?? view.role,
      onboardedAt: view.member?.onboardedAt ?? null,
      checklistDismissed: view.checklistDismissed,
      aiEnabled: view.aiEnabled,
      attachmentsShared: view.attachmentsShared,
    }),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, bodySchema)
  const view = getWorkspaceWelcome({ token: body.token, ownerId: principal.actorId })
  if (!view) return jsonError(404, 'This invite is not available', undefined, 'not_found')
  const nowIso = new Date().toISOString()
  if (body.action === 'seen') {
    const stamped = view.member ? markWorkspaceEntered({ memberId: view.member.id, nowIso }) : false
    return Response.json({ ok: true, stamped })
  }
  silenceTipFor(principal.actorId, WELCOME_TIP_ID, nowIso)
  return Response.json({ ok: true })
})
