import { z } from 'zod'
import { restoreStoredPageVersion } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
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
    // Optional body: read through the size-capped helper when one was declared. The
    // content-length header is not set by every client, so a JSON content-type also counts.
    const declared = Number(req.headers.get('content-length') ?? 0)
    const json = (req.headers.get('content-type') ?? '').includes('application/json')
    const parsed: z.infer<typeof body> = declared > 0 || json ? await readJson(req, body) : {}
    return historyAction(() =>
      Response.json(
        restoreStoredPageVersion(
          id,
          pageScope(req),
          parseVersion(version),
          undefined,
          parsed.blockIds ? { blockIds: parsed.blockIds } : {},
        ),
      ),
    )
  },
)
