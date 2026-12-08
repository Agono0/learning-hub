/**
 * PATCH /api/admin/workspace/identity?workspaceId= — the workspace's name (WIC-001, spec 15.56).
 *
 * The body takes a name and nothing else, and the schema is strict: a `slug` in the body is a 400
 * rather than a field that is quietly dropped. The address is not this route's to change (WIC-001
 * rule 2), and a caller whose field silently does nothing learns that it worked.
 *
 * Who may rename: the capability `settings.workspace` on that workspace, the same gate every other
 * tenant setting uses (held by owner and admin). The capability is the rule at this surface; the
 * core rule is handed the answer the gate reached rather than asked for a second opinion, so the
 * two cannot disagree.
 *
 * The answer carries what a screen would otherwise have to decide: the slug, unchanged; the mark a
 * workspace with no icon shows; the note that the name is not the address; and what a rename
 * reaches. The icon half of the module is deliberately not here: `workspaces` has no icon column,
 * so there is nowhere to store one until a migration adds it.
 */
import { z } from 'zod'
import { setWorkspaceName, workspaceForAdmin } from '@learning-hub/db/repos/workspace-admin'
import {
  NAME_VERSUS_SLUG_NOTE,
  generatedMark,
  renameReach,
  renameWorkspace,
  showsOnRespondentPages,
} from '@learning-hub/core/workspaces/identity'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

/** A name and nothing else. `strict()` is the point: an unknown key is refused, not ignored. */
const bodySchema = z.object({ name: z.string() }).strict()

export const PATCH = withRoute(async (req: Request) => {
  // Identity first, so an anonymous caller is refused for that before its parameters are judged.
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // `allowMember` is the whole point of this route's gate: `settings.workspace` is held by the owner
  // AND by an admin seat, and without the flag every non-owner session was refused at the door, so
  // the capability the catalog grants an admin could never be used here (#8315).
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId, allowMember: true })
  // Renaming the workspace changes its identity: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(workspaceId)
  const body = await readJson(req, bodySchema)
  const at = new Date().toISOString()
  const current = workspaceForAdmin(workspaceId)
  if (!current) throw new ApiError(404, 'Workspace not found', undefined, 'not_found')

  const renamed = renameWorkspace({
    // The gate above already refused a caller without `settings.workspace`, which is the answer the
    // rule takes: the docstring has claimed since it was written that "the core rule is handed the
    // answer the gate reached", and until now it was handed a hardcoded yes (#8315).
    canRename: true,
    actorId: principal.actorId,
    at,
    current: { name: current.name, slug: current.slug, iconUrl: null },
    name: body.name,
  })
  if (!renamed.ok) throw new ApiError(400, renamed.reason, undefined, 'invalid_name')

  const workspace = setWorkspaceName({
    workspaceId,
    actorId: principal.actorId,
    name: renamed.identity.name,
    at,
  })
  return Response.json({
    workspace,
    identity: {
      name: workspace.name,
      slug: workspace.slug,
      // WIC-001 rule 4: with no icon the workspace shows a mark made from the name.
      mark: generatedMark(workspace.name),
      // WIC-001 rule 2: the name is not the address, said where the field is.
      nameVersusSlugNote: NAME_VERSUS_SLUG_NOTE,
      // WIC-003: what follows the new name, and what keeps what it carried.
      reach: renameReach(),
      // WIC-002 rule 5: never on respondent-facing pages.
      showsOnRespondentPages: showsOnRespondentPages(),
    },
  })
})
