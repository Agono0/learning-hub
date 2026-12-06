/**
 * Browser harness for the Today dashboard (app/page.tsx), at phone width first.
 *
 * Why: `next dev` cannot run on this box (see RUN.md), and the dashboard is the page the owner
 * is looking at on his phone right now. This entry mounts the real page component with the real
 * widget registry, the real layout hook and the real copy; only the network leg is stubbed, so a
 * shot shows what a learner sees rather than a mock-up.
 *
 * Query string:
 *   ?lang=ar          Arabic (sets language.locale the way the app does)
 *   ?system=choose|rail|deck|grid   which way of seeing Today the page opens in
 *   ?edit=1           open the active system's edit control, as a person would
 *
 * Every /api/* path is answered here. Unknown paths get a 404-shaped error so a widget shows its
 * own empty or error state instead of hanging on a file:// fetch.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import DashboardPage from '../app/page'
import { Providers } from '@/components/Providers'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { layoutFromLegacyOrder } from '@learning-hub/core/layout-engine'
import { BUILT_IN_WIDGETS } from '@/components/dashboard/widgets'
import { ACTIVE_KEY } from '@/lib/dashboard-layout'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const system = params.get('system') ?? 'choose'
const edit = params.get('edit') === '1'
/**
 * ?name=<text> seeds one saved dashboard under that name. A renamed dashboard is the case that
 * squeezes the header switcher (a long name at phone width, #2240), and the entry could not show it
 * before: the page draws nothing when a layouts row has no document behind it, so the row has to
 * come with a real one.
 */
const layoutName = params.get('name')

const DASHBOARD = {
  dueCount: 18,
  streak: { current: 6, best: 21, freezes: 1, weekendAmulet: false, lastActiveDate: '2026-12-04' },
  xpTotal: 1840,
  xpToday: 90,
  quote: { id: 1, text: 'We are what we repeatedly do.', author: 'Will Durant' },
  quest: null,
  freshStart: false,
  dateKey: '2026-12-05',
  openLoops: [
    {
      kind: 'lesson',
      href: '/lessons/42',
      title: 'Eigenvalues and eigenvectors',
      // The handler sends the course title alone as the context (route.ts, openLoops). The
      // '12 minutes in' this fixture used to append was the fixture's own copy, and it made an
      // English phrase look like untranslated product text.
      context: 'Linear algebra',
      at: '2026-12-04T19:20:00.000Z',
    },
    {
      kind: 'exam',
      href: '/exam-profiles/3',
      title: 'Discrete maths midterm',
      context: 'In 6 days',
      at: '2026-12-11T09:00:00.000Z',
    },
  ],
  agenda: [
    // The real payload carries catalog keys next to its English text (packages/core/src/agenda.ts),
    // and the widget prefers the keys. A fixture without them renders English in an Arabic frame and
    // makes a translated block look untranslated, so these mirror what the handler actually sends.
    {
      kind: 'review',
      title: 'Review 18 due cards',
      href: '/review',
      priority: 1,
      titleKey: 'agenda.row.review',
      titleParams: { count: 18 },
    },
    {
      kind: 'focus',
      title: 'One focus block (25 min)',
      detail: '25 min done today',
      href: '/focus',
      priority: 2,
      titleKey: 'agenda.row.focus',
      titleParams: { minutes: 25 },
      detailKey: 'agenda.row.focusDone',
      detailParams: { minutes: 25 },
    },
  ],
  notifications: [],
  focusMinutesToday: 25,
  reviewsToday: 12,
  reviewTarget: 20,
  runningFocus: null,
}

const QUICK_REVIEW = {
  ok: true,
  cards: [
    { id: 101, front: 'What does FSRS-6 model?' },
    { id: 102, front: 'Define the spacing effect.' },
    { id: 103, front: 'What is interleaving for?' },
  ],
}

const TIMELINE = {
  days: [
    {
      day: '2026-12-05',
      items: [
        { kind: 'review', at: '2026-12-05T08:12:00.000Z', title: 'Reviewed 12 cards' },
        { kind: 'focus', at: '2026-12-05T07:40:00.000Z', title: '25 min focus block' },
      ],
    },
  ],
}

const INSIGHTS = {
  headline: 'Your recall is strongest in the morning',
  rows: [],
}

/** In-memory stand-in for the layouts API, so seeding and saving behave as they do on a server. */
const LAYOUTS = new Map<string, { doc: unknown; updatedAt: string }>()

/** The document a seeded dashboard carries: the shipped widget order, under the given name. */
function seededDoc(name: string) {
  const doc = layoutFromLegacyOrder(
    BUILT_IN_WIDGETS.map((widget) => widget.id),
    BUILT_IN_WIDGETS,
  )
  return { ...doc, id: 'dashboard-default', name }
}

if (layoutName) {
  LAYOUTS.set('dashboard-default', {
    doc: seededDoc(layoutName),
    updatedAt: new Date().toISOString(),
  })
  // The page opens the dashboard this device was last on, so the seeded row has to be that one.
  try {
    window.localStorage.setItem(ACTIVE_KEY, 'dashboard-default')
  } catch {
    /* private mode: the page falls back to the shipped dashboard */
  }
}

/** Agenda kinds hidden for the rest of the agenda day, in the order they were hidden. */
const skipped = new Set<string>()
;(window as unknown as { __dashboard: unknown }).__dashboard = { skipped: () => [...skipped] }

function layoutsApi(url: string, init?: RequestInit): unknown {
  const method = (init?.method ?? 'GET').toUpperCase()
  if (method === 'POST') {
    const body = JSON.parse(String(init?.body ?? '{}')) as { doc?: { id?: string; name?: string } }
    const id = String(body.doc?.id ?? 'unknown')
    const updatedAt = new Date(Date.now() + LAYOUTS.size).toISOString()
    LAYOUTS.set(id, { doc: body.doc, updatedAt })
    return { doc: body.doc, updatedAt }
  }
  const id = new URL(url, 'http://harness').searchParams.get('id')
  if (id) return LAYOUTS.get(id) ?? { doc: null, updatedAt: null }
  return {
    layouts: [...LAYOUTS.entries()].map(([layoutId, v]) => ({
      id: layoutId,
      name: (v.doc as { name?: string })?.name ?? layoutId,
      items: (v.doc as { items?: unknown[] })?.items?.length ?? 0,
      updatedAt: v.updatedAt,
    })),
  }
}

function payload(url: string, init?: RequestInit): unknown {
  if (url.includes('/api/dashboard/agenda-skip')) {
    // Hiding a soft agenda row is a write with a visible effect: the kinds that were skipped leave
    // the agenda the next dashboard read returns, and a DELETE puts one back. Answering { ok: true }
    // let a proof show the request was sent and nothing about whether the row went away.
    const method = (init?.method ?? 'POST').toUpperCase()
    const body = init?.body ? (JSON.parse(String(init.body)) as { kind?: string }) : {}
    const kind = body.kind
    if (!kind) return { ok: false, error: 'agenda-skip needs a kind' }
    if (method === 'DELETE') skipped.delete(kind)
    else skipped.add(kind)
    return { ok: true, skipped: [...skipped] }
  }
  if (url.includes('/api/dashboard'))
    return { ...DASHBOARD, agenda: DASHBOARD.agenda.filter((row) => !skipped.has(row.kind)) }
  if (url.includes('/api/hud/quick-review')) return QUICK_REVIEW
  if (url.includes('/api/layouts')) return layoutsApi(url, init)
  if (url.includes('/api/plugins/contributions')) return { dashboardWidgets: [] }
  if (url.includes('/api/first-run')) return { facts: {}, plan: { show: false, steps: [] } }
  if (url.includes('/api/analytics'))
    return {
      days: [],
      forecast: [],
      heatmap: [],
      accuracy: 0,
      streak: 0,
      lastSession: null,
      empty: true,
    }
  if (url.includes('/api/prototype-exemplar')) return { lastSession: null }
  if (url.includes('/api/timeline')) return TIMELINE
  if (url.includes('/api/insights/untested')) return { rows: [] }
  if (url.includes('/api/insights')) return INSIGHTS
  if (url.includes('/api/notifications')) return { items: [] }
  return null
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/api/')) return realFetch(input as RequestInfo, init)
  const body = payload(url, init)
  if (body === null) {
    return new Response(JSON.stringify({ error: 'not stubbed in the harness' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    })
  }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

window.localStorage.setItem('language.locale', JSON.stringify(lang))
// The page reads its way of seeing Today from the settings registry, exactly as a device does.
window.localStorage.setItem('dashboard.system', JSON.stringify(system))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// globals.css puts the surface on <body>, so the shot needs it there too (see billing-screen-entry).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

void ensureCatalog(lang).then(() => {
  const root = createRoot(document.getElementById('root') as HTMLElement)
  root.render(
    <Providers>
      <div className="mx-auto w-full max-w-5xl px-4 py-6">
        <DashboardPage />
      </div>
    </Providers>,
  )
  // `?edit=1` opens the system's edit control the way a person would, so the shot shows the real
  // editing chrome rather than a forced flag.
  if (edit) {
    setTimeout(() => {
      const control = [...document.querySelectorAll('button')].find((b) =>
        /^(Edit |عدّل)/.test(b.textContent ?? ''),
      )
      control?.click()
    }, 500)
  }
})
