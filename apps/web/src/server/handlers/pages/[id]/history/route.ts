import { z } from 'zod'
import { HistoryError } from '@learning-hub/core/history/index'
import { listStoredPageHistory } from '@learning-hub/db/repos/page-history'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** History errors keep their code; page errors go through the shared page mapping. */
export async function historyAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await pageAction(fn)
  } catch (error) {
    if (error instanceof HistoryError)
      throw new ApiError(
        error.code === 'not_found'
          ? 404
          : error.code === 'pin_limit' ||
              error.code === 'unreadable' ||
              error.code === 'unrepairable'
            ? 409
            : 400,
        error.message,
        { code: error.code },
      )
    throw error
  }
}

export function parseVersion(raw: string | null): number {
  const version = raw !== null && /^[0-9]{1,9}$/.test(raw) ? Number(raw) : 0
  if (version < 1) throw new ApiError(400, 'Version must be a positive integer')
  return version
}

const query = z
  .object({
    workspaceId: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
    before: z.coerce.number().int().min(1).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  const { limit, before } = readQuery(req, query)
  return historyAction(() =>
    Response.json(
      listStoredPageHistory(id, pageScope(req, 'content.read'), undefined, { limit, before }),
    ),
  )
})
