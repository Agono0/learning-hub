import { z } from 'zod'
import { restoreStoredPageVersion } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../../route'
import { historyAction, parseVersion } from '../../route'

/** No body restores the whole page; `blockIds` restores only those blocks and their descendants. */
const body = z
  .object({ blockIds: z.array(z.string().min(1).max(64)).min(1).max(200).optional() })
  .strict()

export const POST = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; version: string }> }) => {
    requirePrincipal(req, {
      workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
    })
    const { id, version } = await ctx.params
    const text = (await req.text()).trim()
    let raw: unknown = {}
    if (text !== '') {
      try {
        raw = JSON.parse(text)
      } catch {
        throw new ApiError(400, 'Request body must be valid JSON')
      }
    }
    const parsed = body.safeParse(raw)
    if (!parsed.success) throw new ApiError(400, 'Invalid restore request')
    return historyAction(() =>
      Response.json(
        restoreStoredPageVersion(
          id,
          pageScope(req),
          parseVersion(version),
          undefined,
          parsed.data.blockIds ? { blockIds: parsed.data.blockIds } : {},
        ),
      ),
    )
  },
)
