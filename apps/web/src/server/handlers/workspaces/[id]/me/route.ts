/**
 * A member's own name and color in a workspace (spec 09 COL-1110 to COL-1115).
 *
 * GET   /api/workspaces/[id]/me   the member's row, and the colors still free in this workspace
 * PATCH /api/workspaces/[id]/me   { displayName?, color?, reset? }
 *
 * The pick is kept for this workspace only, a color an active member already uses is refused as
 * taken, a young member picks only from the first six, and reset returns the automatic color. The
 * name is one to forty characters and passes the content safety filter before it is stored.
 */
import { z } from 'zod'
import { getPresence, listPresence, setPresence } from '@learning-hub/db/repos/workspace-presence'
import {
  MAX_DISPLAY_NAME,
  YOUNG_COLOR_LIMIT,
  availableColors,
  displayNameProblem,
  pickProblem,
  presenceLabel,
  resetToAuto,
} from '@learning-hub/core/presence/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { requireSessionOnly } from '../../../api-keys/_session'
import { pageAction, routeId, type IdContext } from '../../../pages/_collab'

export const access = { public: false, scope: 'workspace-member' } as const

const bodySchema = z
  .object({
    displayName: z
      .string()
      .max(MAX_DISPLAY_NAME * 2)
      .optional(),
    color: z.number().int().min(0).max(64).optional(),
    reset: z.boolean().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req)
  const workspaceId = await routeId(ctx)
  requireWorkspaceMember(principal, workspaceId)
  return pageAction(() => {
    const members = listPresence(workspaceId).filter((member) => member.removedAtMs === null)
    const mine = getPresence({ workspaceId, memberId: principal.actorId })
    const taken = members
      .filter((member) => member.memberId !== principal.actorId)
      .map((member) => member.colorIndex)
      .filter((index): index is number => index !== null)
    return Response.json({
      me: mine
        ? {
            memberId: mine.memberId,
            name: presenceLabel(mine),
            colorIndex: mine.colorIndex,
            young: mine.young,
          }
        : { memberId: principal.actorId, name: null, colorIndex: null, young: false },
      palette: availableColors({ taken, young: mine?.young ?? false }),
      youngLimit: YOUNG_COLOR_LIMIT,
    })
  })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  // The caller's own membership row, so a key is refused (#5718).
  const principal = requireSessionOnly(req)
  const workspaceId = await routeId(ctx)
  requireWorkspaceMember(principal, workspaceId)
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const now = Date.now()
    const current = getPresence({ workspaceId, memberId: principal.actorId })
    let displayName: string | null | undefined
    if (input.displayName !== undefined) {
      const problem = displayNameProblem(input.displayName)
      if (problem) throw new ApiError(422, 'Name refused', undefined, problem)
      displayName = input.displayName.trim()
    }
    let colorIndex: number | null | undefined
    if (input.reset) {
      colorIndex = resetToAuto().colorIndex
    } else if (input.color !== undefined) {
      const taken = listPresence(workspaceId)
        .filter((member) => member.memberId !== principal.actorId && member.removedAtMs === null)
        .map((member) => member.colorIndex)
        .filter((index): index is number => index !== null)
      const problem = pickProblem({ index: input.color, taken, young: current?.young ?? false })
      if (problem) throw new ApiError(422, 'Color refused', undefined, problem)
      colorIndex = input.color
    }
    if (displayName === undefined && colorIndex === undefined)
      throw new ApiError(400, 'Nothing to change')
    const saved = setPresence({
      workspaceId,
      memberId: principal.actorId,
      displayName,
      colorIndex,
      nowMs: now,
    })
    return Response.json({
      me: {
        memberId: saved.memberId,
        name: presenceLabel(saved),
        colorIndex: saved.colorIndex,
        young: saved.young,
      },
    })
  })
})
