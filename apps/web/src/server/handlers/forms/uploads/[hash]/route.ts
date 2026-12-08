/**
 * GET /api/forms/uploads/:hash — serve a stored upload (FFM-006 rule 5).
 *
 * The content type comes from the stored, signature-checked mime, never from
 * the request; the disposition is always attachment and sniffing is off, so
 * nothing the browser fetches here can render or run. Served by content
 * hash: knowing a file's hash means having its bytes.
 */
import { getUploadBlob } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { notFound, segmentAfter } from '../../guard'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request) => {
  const hash = segmentAfter(req, 'uploads')
  if (!/^[0-9a-f]{64}$/.test(hash)) return notFound()
  const blob = getUploadBlob(hash)
  if (!blob) return notFound()
  return new Response(blob.bytes as unknown as BodyInit, {
    headers: {
      'content-type': blob.mime,
      'content-disposition': 'attachment',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
      'cache-control': 'private, max-age=3600',
    },
  })
})
