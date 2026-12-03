/**
 * /api/images/[id] — serve an image by table id. The registry row maps the id
 * to the storage id; the bytes come from the ImageStore port
 * (src/server/storage.ts — images.data base64, with a legacy data/images
 * fallback for rows stored on disk before the DB store existed).
 *
 * TD-08 keeps this route out of `withRoute` so the raw bytes are not wrapped
 * in a JSON envelope; TD-08 is about the envelope, not about anonymity. The
 * handler requires a principal itself, and the bytes are `private` to the
 * browser: the id is a sequential table id, so a public cache header would
 * both enumerate and share a member's uploads. Nothing public embeds these
 * (the /s and /f renderers do not reference them; the in-app review and deck
 * pages are the only callers).
 */
import { getImage } from '@learning-hub/db'
import { ApiError, jsonError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { getImageStore } from '@/server/storage'
import { requirePrincipal } from '@/lib/auth'
import { withRoute } from '@/lib/api'

/**
 * `requirePrincipal` throws so that `withRoute` can turn the throw into JSON. This route is not
 * wrapped, so it maps the refusal itself, with the same body and status the wrapper would produce.
 */
function refusal(err: unknown): Response | null {
  if (err instanceof ApiError) return jsonError(err.status, err.message, err.detail, err.code)
  return null
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    requirePrincipal(req)
  } catch (err) {
    const refused = refusal(err)
    if (refused) return refused
    throw err
  }
  const { id } = await ctx.params
  const row = getImage(Number(id))
  if (!row) return new Response('not found', { status: 404 })
  const stored = await getImageStore().get(row.filename)
  if (!stored) return new Response('image file missing', { status: 404 })
  return new Response(new Uint8Array(stored.bytes), {
    headers: {
      'content-type': stored.contentType,
      'cache-control': 'private, max-age=31536000, immutable',
    },
  })
})
