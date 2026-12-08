/**
 * /api/focus/allowlists — Allowlist presets for Max Focus mode.
 */
import { focusAllowlistInputSchema } from '@learning-hub/core/focus-lock'
import { createFocusAllowlist, listFocusAllowlists } from '@learning-hub/db/repos/focus-lock'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const allowlists = listFocusAllowlists({ actorId: principal.actorId })
  return Response.json({ ok: true, allowlists })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, focusAllowlistInputSchema)
  try {
    const created = createFocusAllowlist(body, { actorId: principal.actorId })
    return Response.json({ ok: true, allowlist: created }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return Response.json({ ok: false, error: message }, { status: 400 })
  }
})
