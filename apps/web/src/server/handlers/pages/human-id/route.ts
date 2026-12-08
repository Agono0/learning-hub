/**
 * /api/pages/human-id — the workspace's human readable page ids (spec 05.34, KNW-480).
 *
 * GET  ?workspaceId=           the chosen format, the counter, a preview of the next id and how
 *                              many ids are in use. With `?resolve=ZK-0042` also the page that
 *                              typed id means, so a link written in another case or without
 *                              padding still finds its page (rule 5); unknown ids answer null,
 *                              never a guess.
 * PUT  { workspaceId, format } the owner picks the format. Existing ids keep the format they were
 *                              written in (rule 2); the answer says so and reports a workspace
 *                              that already holds both kinds as mixed.
 *
 * Allocation happens where pages are created (`handlers/pages/route.ts`), through
 * `assignPageHumanId`, so the counter is the one moving part and it only moves forward (rule 6).
 */
import { z } from 'zod'
import {
  assignPageHumanId,
  getHumanIdConfig,
  humanIdsInUse,
  setHumanIdFormat,
} from '@learning-hub/db/repos/human-ids'
import {
  formatHumanId,
  isValidPrefix,
  nextHumanIdValue,
  planFormatChange,
  resolveHumanId,
  type HumanIdFormat,
} from '@learning-hub/core/pages/human-id'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, requireWorkspaceOwner } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    const { format, counter } = getHumanIdConfig(workspaceId)
    const inUse = humanIdsInUse(workspaceId)
    const resolve = new URL(req.url).searchParams.get('resolve')
    let resolved: { typed: string; humanId: string | null } | null = null
    if (resolve !== null) {
      const found = resolveHumanId(resolve, inUse)
      resolved = { typed: resolve, humanId: found }
    }
    return Response.json({
      format,
      counter,
      inUse: inUse.length,
      next: format ? formatHumanId(format, nextHumanIdValue(counter, inUse)) : null,
      resolved,
    })
  })
})

const putSchema = z
  .object({
    format: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('prefix'), prefix: z.string().min(1).max(6) }).strict(),
      z.object({ kind: z.literal('timestamp') }).strict(),
    ]),
  })
  .strict()

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, putSchema)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.edit')
    // Picking the id scheme renames how every new page reads; that is the owner's call.
    requireWorkspaceOwner(req, workspaceId)
    const format = body.format as HumanIdFormat
    if (format.kind === 'prefix' && !isValidPrefix(format.prefix))
      throw new ApiError(400, 'An id prefix is 1 to 6 letters', undefined, 'invalid_prefix')
    const plan = planFormatChange(format, humanIdsInUse(workspaceId))
    setHumanIdFormat(workspaceId, plan.format)
    return Response.json({ format: plan.format, unchanged: plan.unchanged, mixed: plan.mixed })
  })
})

// Re-exported so the pages collection route allocates through the same path the tests exercise.
export { assignPageHumanId }
