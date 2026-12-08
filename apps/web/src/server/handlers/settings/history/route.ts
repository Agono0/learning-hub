/**
 * /api/settings/history (spec 12 HIS-022, page history retention).
 *
 * GET ?workspaceId=   the workspace's limits, stored bytes, the bytes each choice (30, 90, 365 days,
 *                     forever) would keep, and the last purge.
 * PUT ?workspaceId=   { maxAgeDays?: 30 | 90 | 365 | null, maxVersions?: 10..1000, capBytes?: 1 MB..100 MB,
 *                     confirm?: boolean }.
 *                     A change that would delete versions answers 409 `confirmation_required` with the
 *                     count and bytes until it is sent again with confirm: true.
 *
 * Both methods need an owner principal (requirePrincipal, first line). The workspace comes from the
 * query and is checked against the principal's workspace; no actor or owner field is accepted.
 */
import { z } from 'zod'
import {
  HistorySettingsError,
  getHistorySettings,
  setHistorySettings,
} from '@learning-hub/db/repos/history-retention'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

const noStore = { 'cache-control': 'no-store' }

const putSchema = z
  .object({
    maxAgeDays: z.union([z.literal(30), z.literal(90), z.literal(365), z.null()]).optional(),
    maxVersions: z.number().int().min(10).max(1000).optional(),
    /** VRS-007: bytes one page's history may take; the repo refuses a value outside 1 to 100 MB. */
    capBytes: z.number().int().optional(),
    confirm: z.boolean().optional(),
  })
  .strict()

function mapError(error: unknown): never {
  if (error instanceof HistorySettingsError)
    throw new ApiError(
      error.code === 'workspace_not_found' ? 404 : 400,
      error.message,
      undefined,
      error.code,
    )
  throw error
}

/** The query workspace, unvalidated: requirePrincipal pins a workspace-scoped key to it. */
const queryWorkspace = (req: Request) =>
  new URL(req.url).searchParams.get('workspaceId') ?? undefined

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { workspaceId: queryWorkspace(req) })
  const workspaceId = pageScope(req, 'content.read')
  try {
    return Response.json(getHistorySettings(workspaceId), { headers: noStore })
  } catch (error) {
    return mapError(error)
  }
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { workspaceId: queryWorkspace(req) })
  const workspaceId = pageScope(req, 'settings.workspace')
  const { confirm, ...patch } = await readJson(req, putSchema)
  try {
    const result = setHistorySettings(workspaceId, patch, { confirm: confirm === true })
    if (!result.applied)
      return Response.json(
        {
          code: 'confirmation_required',
          error: 'This deletes saved versions. Confirm to continue.',
          ...result,
        },
        { status: 409, headers: noStore },
      )
    return Response.json(result, { headers: noStore })
  } catch (error) {
    return mapError(error)
  }
})
