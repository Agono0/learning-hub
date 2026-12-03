/**
 * /api/diagnostics/platform-edges — what this device is, and which platform edge rules are in play.
 *
 * The device facts come from two places and are never guessed: the user agent arrives with the
 * request, and the reader's own surface reports the rest (viewport width, pointer, direction,
 * locale, text scale) as query parameters, because only the browser knows them.
 *
 * The answer is the report `@learning-hub/core/platform-edge-report` builds from those facts. Every
 * verdict in it is the return value of the rule module that owns it, so this route adds no rule of
 * its own and cannot drift from the modules the gate asks about.
 */
import { buildEdgeReport, deviceFacts, type PointerKind } from '@learning-hub/core/platform-edge-report'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

function pointerFrom(value: string | null): PointerKind {
  if (value === 'coarse' || value === 'none') return value
  return 'fine'
}

function numberFrom(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const facts = deviceFacts({
    userAgent: req.headers.get('user-agent') ?? '',
    viewportWidth: numberFrom(url.searchParams.get('w'), 1280),
    pointer: pointerFrom(url.searchParams.get('pointer')),
    keyboard: url.searchParams.get('keyboard') === '1',
    rtl: url.searchParams.get('dir') === 'rtl',
    locale: url.searchParams.get('lang') ?? 'en',
    textScalePercent: numberFrom(url.searchParams.get('scale'), 100),
  })
  return Response.json({ ok: true, facts, report: buildEdgeReport(facts) })
})
