/**
 * /api/review/ahead — the ahead-session offer (spec 10.61 SAH-001).
 *
 * Read-only. `days` is the stated window; it is refused rather than clamped when it is not a whole
 * number from 1 to 7, so the screen can never show a window the plan did not use. The answer says
 * whether the offer exists at all (today's queue empty), which days would be borrowed and from how
 * far ahead each card is being pulled.
 *
 * Access: requirePrincipal is the first call.
 */
import { AHEAD_DEFAULT_WINDOW_DAYS, aheadPriceValues } from '@learning-hub/core/review/ahead'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { readAhead } from '@/server/review-ahead-store'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const raw = new URL(req.url).searchParams.get('days')
  const days = raw === null || raw === '' ? AHEAD_DEFAULT_WINDOW_DAYS : Number(raw)
  const view = readAhead(new Date(), days, writeScope(principal))

  if (!view.plan.ok) {
    return Response.json({
      ok: false,
      dueCount: view.dueCount,
      windowDays: Number.isFinite(days) ? days : null,
      reason: view.plan.reason,
    })
  }

  const plan = view.plan
  return Response.json({
    ok: true,
    dueCount: view.dueCount,
    windowDays: plan.windowDays,
    // The window is counted and paged separately: `windowTotal` is every card in it, `shown` is what
    // this response carries. The screen states the difference rather than dropping it silently.
    windowTotal: view.windowTotal,
    shown: view.shown,
    days: plan.days,
    price: aheadPriceValues(plan),
    cards: plan.cards.map((c) => ({
      id: c.id,
      deckId: view.deckIds[c.id] ?? null,
      front: (c as { front?: string }).front ?? '',
      due: c.due,
      pulledDays: plan.pulledBy[c.id] ?? 0,
    })),
  })
})
