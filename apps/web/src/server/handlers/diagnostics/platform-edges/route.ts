/**
 * /api/diagnostics/platform-edges — the device report as data, from the one engine.
 *
 * This is the server-side transport for `@learning-hub/core/platform-report`, the same report
 * `/settings/device` and `/diagnostics/platform-edges` render. The panel builds its snapshot in the
 * browser and does not call this route, and that is deliberate rather than an oversight: when the
 * app itself is the thing that is broken, the screen cannot be trusted to describe it, and the
 * caller that matters is outside the app — a CLI, a health check, or a support engineer running one
 * request against a build. Those callers get the same sections, computed by the same rule modules,
 * with the request's own user agent and the surface facts passed as query parameters.
 *
 * It adds no rule of its own. `w` is the viewport width in CSS pixels, `dir` is `rtl` or `ltr`,
 * `lang` is the UI locale tag.
 *
 * What the request cannot carry is not reported: the crash counts, the biometric age, the build age
 * and the pairing state stay null, and the rows that read them answer `not-reported` rather than a
 * healthy default. A report that says "no crash loop" about a server is the one answer a support
 * engineer must never be given.
 */
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  deviceReportRowCount,
  shellKindOf,
} from '@learning-hub/core/platform-report'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

function numberFrom(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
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
