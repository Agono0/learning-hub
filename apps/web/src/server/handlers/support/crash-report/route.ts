/**
 * /api/support/crash-report — what a crash report would carry (spec 27.47, ENC-464).
 *
 * The route runs the same two core functions the app runs: `crashReport` filters the stack through
 * the crash-text rules, and `truncateFromMiddle` caps the report and drops from the middle so the
 * last events survive. Nothing is stored and nothing is forwarded: this build has no crash endpoint,
 * so the answer is a preview a person reads before deciding (rules 3 and 4).
 */
import { z } from 'zod'
import {
  CRASH_REPORT_MAX_BYTES,
  crashReport,
  crashReportConsent,
  truncateFromMiddle,
} from '@learning-hub/core/vault/crash-report'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { APP_VERSION } from '@/lib/updates'

const schema = z
  .object({
    events: z.array(z.string().max(400)).max(100),
    stack: z.array(z.string().max(2_000)).max(200),
    known: z
      .object({
        itemIds: z.array(z.string().max(200)).max(200).optional(),
        titles: z.array(z.string().max(300)).max(200).optional(),
      })
      .strict()
      .optional(),
    consent: z.enum(['review', 'automatic', 'off']).default('review'),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, schema)
  const version = APP_VERSION || 'dev'
  const platform = `${process.platform} ${process.arch}, node ${process.version}`
  const report = crashReport({
    version,
    platform,
    events: body.events,
    stack: body.stack,
    known: body.known,
  })
  const lines = [
    `version: ${report.version}`,
    `platform: ${report.platform}`,
    ...report.events.map((event) => `event: ${event}`),
    ...report.stack.map((frame) => `at: ${frame}`),
  ]
  const truncated = truncateFromMiddle({ lines, capBytes: CRASH_REPORT_MAX_BYTES })
  return Response.json({
    ok: true,
    report,
    capBytes: CRASH_REPORT_MAX_BYTES,
    truncated,
    text: truncated.lines.join('\n'),
    consent: crashReportConsent({ chosen: body.consent }),
  })
})
