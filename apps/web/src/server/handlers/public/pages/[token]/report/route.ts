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
} from '@learning-hub/db/repos/published-pages'
import { isPublishedLive, isValidPublishToken } from '@learning-hub/core/pages/publish'
import {
  REPORTS_PER_HOUR,
  REPORT_REASONS,
  REPORT_WINDOW_MS,
  reporterKey,
} from '@learning-hub/core/pages/public-render'
import { recordExpiredPageLevels } from '@/server/plan-guard'
import { allowReport, clientAddress, clientKey } from '@/server/public-limits'
import { ApiError, readJson, withRoute } from '@/lib/api'

export const access = { public: true, scope: 'possession' } as const

type TokenContext = { params: Promise<{ token: string }> }

/** A report is a sentence, not a payload: anything larger is refused before it is read. */
export const MAX_REPORT_BODY_BYTES = 4096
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

export const POST = withRoute(async (req: Request, ctx: TokenContext) => {
  const token = (await ctx.params).token
  const declared = Number(req.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > MAX_REPORT_BODY_BYTES)
    throw new ApiError(413, 'Report is too large', undefined, 'report_too_large')

  const input = await readJson(req, reportSchema, { maxBytes: MAX_REPORT_BODY_BYTES })
  const now = Date.now()
  const key = clientKey(clientAddress(req))
  // Every attempt counts, including one about an address that does not exist: otherwise this
  // endpoint would be a free oracle for guessing addresses.
  if (!allowReport(key, now))
    throw new ApiError(429, 'Too many reports', undefined, 'report_rate_limited')
  const expired = expirePublishedPages(now)
  if (expired.length > 0) recordExpiredPageLevels(expired, now)

  const record = isValidPublishToken(token) ? getPublishedPageByToken(token) : null
  if (!record || !isPublishedLive(record, now)) {
    if (
      record &&
      record.revokedAt === null &&
      record.expiresAt !== null &&
      record.expiresAt <= now
    ) {
      // The sweep above is throttled, so a page past its date can still be in the table. The level is
      // computed from the rows and already leaves this page out, so it is rewritten here rather than
      // waiting for the next sweep to make the usage screen agree.
      recordExpiredPageLevels([record], now)
    }
    return gone()
  }

  const since = now - REPORT_WINDOW_MS
  const reportKey = reporterKey(publicReportKey(), key)
  const fromAddress = countRecentReportsFromReporter({ reporterKey: reportKey, sinceMs: since })
  const fromAddressAboutPage = countRecentReports({
    token,
    reporterKey: reportKey,
    sinceMs: since,
  })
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
    reporterKey: reportKey,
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
