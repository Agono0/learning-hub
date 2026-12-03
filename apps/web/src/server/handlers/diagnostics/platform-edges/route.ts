/**
 * /api/diagnostics/platform-edges — the same report `/settings/device` renders, for a debugger.
 *
 * There is one engine: `@learning-hub/core/platform-report`. This route builds the snapshot from
 * what a request can know (user agent, and the surface facts the caller passes) and answers the
 * sections it computes. It adds no rule of its own.
 */
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  deviceReportRowCount,
  shellKindOf,
} from '@learning-hub/core/platform-report'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

function numberFrom(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const snapshot = {
    ...defaultDeviceSnapshot(),
    shell: shellKindOf(req.headers.get('user-agent')),
    viewportWidthPx: numberFrom(url.searchParams.get('w'), 1280),
    rtl: url.searchParams.get('dir') === 'rtl',
    locale: url.searchParams.get('lang') ?? 'en',
  }
  const sections = buildDeviceReport(snapshot)
  return Response.json({ ok: true, snapshot, sections, rowCount: deviceReportRowCount(sections) })
})
