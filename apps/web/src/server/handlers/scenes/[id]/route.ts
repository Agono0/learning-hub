/**
 * /api/scenes/:id — one scene's list preference (spec 08 AMB-14100).
 *
 * The only field this route writes is `hidden`. Hiding is a preference about the
 * list, so it never touches the scene document, its name, its order or its
 * place: the row stays exactly where it was and unhiding puts it back there
 * (AMB-14100 rules 2 and 4). One upsert per scene makes the last write win
 * across devices, which is what a hide on one device and a show on another
 * resolve to without a conflict (AMB-14103 rule 3).
 */
import { z } from 'zod'
import { sceneWorkspaceId, setSceneHidden } from '@learning-hub/db/repos/scenes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

type Params = { params: Promise<{ id: string }> }

const patchSchema = z.object({ hidden: z.boolean() })

/** PATCH /api/scenes/:id — hide the scene from the list, or bring it back. */
export const PATCH = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await params
  const body = await readJson(req, patchSchema)
  const found = setSceneHidden(id, body.hidden, sceneWorkspaceId(principal.workspaceId))
  if (!found) return Response.json({ error: 'Missing scene' }, { status: 404 })
  return Response.json({ ok: true, id, hidden: body.hidden })
})
