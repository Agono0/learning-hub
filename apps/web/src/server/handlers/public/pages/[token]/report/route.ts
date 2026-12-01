/**
 * A visitor's report about a published page (spec 04 PGS-294 rule 8).
 *
 * POST /api/public/pages/[token]/report  { reason, detail? }
 *
 * Public by design, so it is rate limited instead of authenticated: three reports per hour from one
 * address, and the fourth answers 429. The reporter is stored as a non-reversible key, never as an
 * address, so the install can recognise a repeat reporter without keeping who they were.
 */
import { z } from 'zod'
import {
  countRecentReports,
  expirePublishedPages,
  getPublishedPageByToken,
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

const reportSchema = z
  .object({
    reason: z.enum(REPORT_REASONS),
    detail: z.string().max(2000).optional(),
  })
  .strict()

/** The reporting address: the proxy's first hop, or `unknown` when the install is reached directly. */
function reportingAddress(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  return first || req.headers.get('x-real-ip')?.trim() || 'unknown'
}

export const POST = withRoute(async (req: Request, ctx: TokenContext) => {
  const token = (await ctx.params).token
  const input = await readJson(req, reportSchema)
  const now = Date.now()
  expirePublishedPages(now)

  const record = isValidPublishToken(token) ? getPublishedPageByToken(token) : null
  if (!record || !isPublishedLive(record, now))
    throw new ApiError(404, 'Not found', undefined, 'gone')

  const key = reporterKey(reportingAddress(req))
  const recent = countRecentReports({ token, reporterKey: key, sinceMs: now - REPORT_WINDOW_MS })
  if (recent >= REPORTS_PER_HOUR)
    throw new ApiError(429, 'Too many reports', undefined, 'report_rate_limited')

  recordPageReport({
    pageId: record.pageId,
    token,
    reason: input.reason,
    detail: input.detail ?? null,
    reporterKey: key,
    now,
  })
  return Response.json({ ok: true }, { status: 202 })
})
