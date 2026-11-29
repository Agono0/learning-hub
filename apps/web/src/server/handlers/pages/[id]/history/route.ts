import { HistoryError } from '@learning-hub/core/history/index'
import { listStoredPageHistory } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'

/** History errors keep their code; page errors go through the shared page mapping. */
export async function historyAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await pageAction(fn)
  } catch (error) {
    if (error instanceof HistoryError)
      throw new ApiError(
        error.code === 'not_found'
          ? 404
          : error.code === 'pin_limit' || error.code === 'unreadable'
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

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return historyAction(() => Response.json(listStoredPageHistory(id, pageScope(req))))
})
