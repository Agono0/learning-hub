/**
 * GET /api/s/:publicId/assets/:path — one asset of a published site, served from the site's own
 * address (SIT-004 rule 1). Public: the address is the capability, as with pages. The path
 * carries the content hash, so the cache header allows a year; video and audio answer range
 * requests (rule 8). A site that is gone and a path that was never there answer identically.
 */
import '../../public-site-lane-catalogs'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { parseByteRange, siteAssetCacheControl, siteCsp } from '@learning-hub/core/sites'
import { withRoute } from '@/lib/api'
import { notFound } from '../../../../sites/guard'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request) => {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  const publicId = decodeURIComponent(segments[segments.indexOf('s') + 1] ?? '')
  const path = decodeURIComponent(segments.slice(segments.indexOf('assets') + 1).join('/'))
  const found = sitesRepo.readSiteAssetByPath(publicId, path)
  if (!found) return notFound()
  const bytes = Buffer.from(found.base64, 'base64')
  const range = parseByteRange(req.headers.get('range'), bytes.length)
  if (range === null)
    return new Response(null, {
      status: 416,
      headers: { 'content-range': `bytes */${bytes.length}` },
    })
  const partial = range.start !== 0 || range.end !== bytes.length - 1
  return new Response(new Uint8Array(bytes.subarray(range.start, range.end + 1)), {
    status: partial ? 206 : 200,
    headers: {
      'content-type': found.asset.mime,
      'content-length': String(range.end - range.start + 1),
      'accept-ranges': 'bytes',
      ...(partial ? { 'content-range': `bytes ${range.start}-${range.end}/${bytes.length}` } : {}),
      'cache-control': siteAssetCacheControl(),
      'content-security-policy': siteCsp(),
      'referrer-policy': 'no-referrer',
    },
  })
})
