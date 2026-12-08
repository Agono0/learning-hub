/**
 * /api/images/[id] — serve an image by table id. The registry row maps the id
 * to the storage id; the bytes come from the ImageStore port
 * (src/server/storage.ts — images.data base64, with a legacy data/images
 * fallback for rows stored on disk before the DB store existed).
 *
 * TD-08 is about the envelope, not about anonymity, and `withRoute` does not wrap a body: it
 * returns the handler's Response untouched and only adds the shared error path and the route
 * timing. So the route is created through it like every other handler, and the raw bytes still go
 * out as raw bytes - `tests/images-route-envelope.test.ts` asserts the bytes, the content type and
 * the cache header are the ones this route has always sent. The
 * handler requires a principal itself, and the bytes are `private` to the
 * browser: the id is a sequential table id, so a public cache header would
 * both enumerate and share a member's uploads. Nothing public embeds these
 * (the /s and /f renderers do not reference them; the in-app review and deck
 * pages are the only callers).
 */
import { getImage } from '@learning-hub/db/repos/images'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'
import { getImageStore } from '@/server/storage'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const row = getImage(Number(id))
  if (!row) return new Response('not found', { status: 404 })
  requireRowInCallerWorkspace(row.workspaceId, principal.workspaceId)
  const stored = await getImageStore().get(row.filename)
  if (!stored) return new Response('image file missing', { status: 404 })
  return new Response(new Uint8Array(stored.bytes), {
    headers: {
      'content-type': stored.contentType,
      'cache-control': 'private, max-age=31536000, immutable',
    },
  })
})
