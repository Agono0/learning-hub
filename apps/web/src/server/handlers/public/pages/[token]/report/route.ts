/**
 * A visitor's report about a published page (spec 04 PGS-294 rule 8).
 *
 * POST /api/public/pages/[token]/report  { reason, detail? }
 *
 * Public by design, so it is an unauthenticated write and is treated as one:
 * - the body is capped before it is parsed, so a report cannot be used to push data into the install;
 * - three caps apply: per address, per address and page, and per page overall;
 * - the reporter is stored as a non-reversible key, never as an address;
 * - an unknown, an expired and a revoked address answer exactly the same 404 as the reader does, so
 *   the endpoint cannot be used to learn which addresses exist.
 */
import { z } from 'zod'
import {
  countRecentReports,
  countRecentReportsForToken,
  countRecentReportsFromReporter,
  expirePublishedPages,
  getPublishedPageByToken,
  publicReportKey,
  recordPageReport,
} from '@learning-hub/db'
import { isPublishedLive, isValidPublishToken } from '@learning-hub/core/pages/publish'
import {
  REPORTS_PER_HOUR,
  REPORT_REASONS,
  REPORT_WINDOW_MS,
  reporterKey,
} from '@learning-hub/core/pages/public-render'
import { ApiError, readJson, withRoute } from '@/lib/api'

type TokenContext = { params: Promise<{ token: string }> }

/** A report is a sentence, not a payload: anything larger is refused before it is read. */
export const MAX_REPORT_BYTES = 4096
/** One address may report ten pages an hour, and one page may receive thirty reports an hour. */
export const REPORTS_PER_ADDRESS_PER_HOUR = 10
export const REPORTS_PER_PAGE_PER_HOUR = 30

const reportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS),
    detail: z.string().max(2000).optional(),
  })
  .strict()

/** The same answer the reader gives, so a report cannot tell a taken down page from a missing one. */
function gone(): Response {
  return Response.json(
    { error: 'gone' },
    {
      status: 404,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  )
}

/** The reporting address: the proxy's first hop, or `unknown` when the install is reached directly. */
function reportingAddress(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  return first || req.headers.get('x-real-ip')?.trim() || 'unknown'
}

export const POST = withRoute(async (req: Request, ctx: TokenContext) => {
  const token = (await ctx.params).token
  const declared = Number(req.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > MAX_REPORT_BYTES)
    throw new ApiError(413, 'Report is too large', undefined, 'report_too_large')

  const input = await readJson(req, reportSchema, { maxBytes: MAX_REPORT_BYTES })
  const now = Date.now()
  expirePublishedPages(now)

  const record = isValidPublishToken(token) ? getPublishedPageByToken(token) : null
  if (!record || !isPublishedLive(record, now)) return gone()

  const since = now - REPORT_WINDOW_MS
  const key = reporterKey(publicReportKey(), reportingAddress(req))
  const fromAddress = countRecentReportsFromReporter({ reporterKey: key, sinceMs: since })
  const fromAddressAboutPage = countRecentReports({ token, reporterKey: key, sinceMs: since })
  const aboutPage = countRecentReportsForToken({ token, sinceMs: since })
  if (
    fromAddress >= REPORTS_PER_ADDRESS_PER_HOUR ||
    fromAddressAboutPage >= REPORTS_PER_HOUR ||
    aboutPage >= REPORTS_PER_PAGE_PER_HOUR
  )
    throw new ApiError(429, 'Too many reports', undefined, 'report_rate_limited')

  recordPageReport({
    pageId: record.pageId,
    token,
    reason: input.reason,
    detail: input.detail ?? null,
    reporterKey: key,
    now,
  })
  return Response.json(
    { ok: true },
    {
      status: 202,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  )
})
