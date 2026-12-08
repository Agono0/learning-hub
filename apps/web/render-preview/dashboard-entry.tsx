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
 *   ?agenda=focus-first   the focus row is next up, so the skip control is offered
 *
 * Every /api/* path is answered here. Unknown paths get a 404-shaped error so a widget shows its
 * own empty or error state instead of hanging on a file:// fetch.
 *
 * `/api/dashboard/agenda-skip` is not a constant `{ ok: true }` (#3274): the row it names leaves the
 * agenda `/api/dashboard` answers from, and the DELETE the card offers puts it back. `window.__dashboard`
 * exposes that agenda and the recorded calls, so a probe can assert the row moved rather than the call
 * was made.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import DashboardPage from '../app/page'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalErrorBoundary } from '@/components/GlobalErrorBoundary'
import { LocaleBootstrap } from '@/components/LocaleBootstrap'
import { LastPathTracker } from '@/components/LastPathTracker'
import { TelemetryBeacon } from '@/components/TelemetryBeacon'
import { RouteTitle } from '@/components/RouteTitle'
import { TrackedTaskTitle } from '@/components/tasks/TrackedTaskTitle'
import { GlassField } from '@/components/ambient/glass-field'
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

const REVIEW_ROW = {
  // The real payload carries catalog keys next to its English text (packages/core/src/agenda.ts),
  // and the widget prefers the keys. A fixture without them renders English in an Arabic frame and
  // makes a translated block look untranslated, so these mirror what the handler actually sends.
  kind: 'review',
  title: 'Review 18 due cards',
  href: '/review',
  priority: 1,
  titleKey: 'agenda.row.review',
  titleParams: { count: 18 },
}
const FOCUS_ROW = {
  kind: 'focus',
  title: 'One focus block (25 min)',
  detail: '25 min done today',
  href: '/focus',
  priority: 2,
  titleKey: 'agenda.row.focus',
  titleParams: { minutes: 25 },
  detailKey: 'agenda.row.focusDone',
  detailParams: { minutes: 25 },
}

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
      // The handler sends the course title alone as the context (route.ts, openLoops); the
      // lesson's recorded time now travels beside it as `timeSpentSec` (#3912), so this fixture
      // shows the number the card really prints instead of a phrase the fixture invented.
      context: 'Linear algebra',
      at: '2026-12-04T19:20:00.000Z',
      timeSpentSec: 725,
    },
    {
      kind: 'exam',
      href: '/exam-profiles/3',
      title: 'Discrete maths midterm',
      context: 'In 6 days',
      at: '2026-12-11T09:00:00.000Z',
    },
  ],
  agenda: [REVIEW_ROW, FOCUS_ROW],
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

/**
 * Every write on this row stamps a time that moves forward, so "the row changed" and "the row did
 * not change" are two different readings rather than the same string.
 */
let writes = 0
const stamp = () => new Date(Date.now() + writes++ * 1000).toISOString()

interface LayoutWrite {
  action?: string
  id?: string
  doc?: { id?: string; name?: string }
  newId?: string
  name?: string
  expectedUpdatedAt?: string
}

/**
 * The layouts API as the route answers it: a write names its action and the document it writes, and
 * the row that changes is the id it names. It used to key every POST on `body.doc.id` alone, so a
 * rename or an archive (which carry no document) landed on a row called `unknown`, and a save that
 * quoted a stale `updatedAt` was written over instead of refused (#3276).
 */
function layoutsApi(url: string, init?: RequestInit): { status: number; body: unknown } {
  const method = (init?.method ?? 'GET').toUpperCase()
  if (method === 'POST') {
    const sent = JSON.parse(String(init?.body ?? '{}')) as LayoutWrite
    const action = sent.action ?? 'save'
    if (action === 'rename') {
      const id = String(sent.id ?? '')
      const row = LAYOUTS.get(id)
      if (!row) return { status: 404, body: { error: 'no such layout', id } }
      const doc = { ...(row.doc as object), name: String(sent.name ?? '') }
      const updatedAt = stamp()
      LAYOUTS.set(id, { doc, updatedAt })
      return { status: 200, body: { doc, updatedAt } }
    }
    if (action === 'archive') {
      const id = String(sent.id ?? '')
      if (!LAYOUTS.delete(id)) return { status: 404, body: { error: 'no such layout', id } }
      return { status: 200, body: { ok: true } }
    }
    if (action === 'duplicate') {
      const from = LAYOUTS.get(String(sent.id ?? ''))
      if (!from) return { status: 404, body: { error: 'no such layout', id: sent.id } }
      const id = String(sent.newId ?? '')
      const doc = { ...(from.doc as object), id, name: sent.name ?? id }
      const updatedAt = stamp()
      LAYOUTS.set(id, { doc, updatedAt })
      return { status: 200, body: { doc, updatedAt } }
    }
    const id = String(sent.doc?.id ?? sent.id ?? '')
    if (id === '') return { status: 400, body: { error: 'a write names the document it writes' } }
    if (action === 'save' && sent.expectedUpdatedAt !== undefined) {
      const held = LAYOUTS.get(id)
      if (!held || held.updatedAt !== sent.expectedUpdatedAt)
        return { status: 409, body: { error: 'that dashboard changed since you opened it', id } }
    }
    const updatedAt = stamp()
    LAYOUTS.set(id, { doc: sent.doc, updatedAt })
    return { status: 200, body: { doc: sent.doc, updatedAt } }
  }
  const id = new URL(url, 'http://harness').searchParams.get('id')
  if (id) return { status: 200, body: LAYOUTS.get(id) ?? { doc: null, updatedAt: null } }
  return {
    status: 200,
    body: {
      layouts: [...LAYOUTS.entries()].map(([layoutId, v]) => ({
        id: layoutId,
        name: (v.doc as { name?: string })?.name ?? layoutId,
        items: (v.doc as { items?: unknown[] })?.items?.length ?? 0,
        updatedAt: v.updatedAt,
      })),
    },
  }
}

/**
 * The agenda `/api/dashboard` answers from, mutable because agenda-skip moves a row (#3274).
 * `?agenda=focus-first` puts a skippable row next up, which is the only row the card offers the
 * control for: an exam or a due-cards row is never skippable (packages/core/src/agenda.ts).
 */
const agenda: typeof DASHBOARD.agenda =
  params.get('agenda') === 'focus-first' ? [FOCUS_ROW, REVIEW_ROW] : [REVIEW_ROW, FOCUS_ROW]

/** Rows a POST took out, with where they sat, so the card's DELETE can put one back. */
const skipped: { at: number; row: (typeof DASHBOARD.agenda)[number] }[] = []

interface HarnessCall {
  method: string
  path: string
  body: unknown
  status: number
}
const calls: HarnessCall[] = []

/**
 * The agenda-skip route: POST hides the named row for the day, DELETE restores it. A body with no
 * kind is the 400 the real handler answers, so a page that sends the wrong thing is refused here.
 */
function agendaSkip(method: string, body: unknown): { status: number; body: unknown } {
  const kind = (body as { kind?: unknown } | undefined)?.kind
  if (typeof kind !== 'string' || kind === '')
    return { status: 400, body: { error: 'kind is required' } }
  if (method === 'DELETE') {
    const held = skipped.findIndex((entry) => entry.row.kind === kind)
    if (held >= 0) {
      const [entry] = skipped.splice(held, 1)
      agenda.splice(Math.min(entry!.at, agenda.length), 0, entry!.row)
    }
    return { status: 200, body: { ok: true } }
  }
  const at = agenda.findIndex((row) => row.kind === kind)
  if (at >= 0) {
    skipped.push({ at, row: agenda[at]! })
    agenda.splice(at, 1)
  }
  return { status: 200, body: { ok: true } }
}

// One handle, assigned once. The layouts accessor used to be assigned above this line and then
// overwritten by it, so the saved documents - the thing a write proof has to read - were not
// reachable from a probe at all (#3276).
;(window as unknown as { __dashboard: unknown }).__dashboard = {
  layouts: () =>
    [...LAYOUTS.entries()].map(([id, v]) => ({
      id,
      items: (v.doc as { items?: unknown[] } | undefined)?.items?.length ?? 0,
      doc: v.doc,
      updatedAt: v.updatedAt,
    })),
  agenda: () => agenda,
  calls: () => calls,
}
;(window as unknown as { __harnessCalls: unknown }).__harnessCalls = () => calls

function payload(url: string, init?: RequestInit): unknown {
  if (url.includes('/api/dashboard')) return { ...DASHBOARD, agenda }
  if (url.includes('/api/hud/quick-review')) return QUICK_REVIEW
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
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0] ?? url
  const raw = init?.body ? String(init.body) : ''
  const sent: unknown = raw ? JSON.parse(raw) : undefined
  const json = (body: unknown, status: number) => {
    calls.push({ method, path, body: sent, status })
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  }
  if (path === '/api/dashboard/agenda-skip') {
    const result = agendaSkip(method, sent)
    return json(result.body, result.status)
  }
  if (path.startsWith('/api/layouts')) {
    const result = layoutsApi(url, init)
    return json(result.body, result.status)
  }
  const body = payload(url, init)
  if (body === null) return json({ error: 'not stubbed in the harness' }, 404)
  return json(body, 200)
}

window.localStorage.setItem('language.locale', JSON.stringify(lang))
// The page reads its way of seeing Today from the settings registry, exactly as a device does.
window.localStorage.setItem('dashboard.system', JSON.stringify(system))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// globals.css puts the surface on <body>, so the shot needs it there too (see billing-screen-entry).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

/**
 * app/layout.tsx's own body, in its own order (#7952's sibling: a shot that does not mount it is a
 * page the app never renders - no glass layer, no shell chrome, no provider tree). Kept as a
 * component here rather than copied per entry so the next entry lifts it instead of re-deriving it.
 *
 * The two pre-paint scripts the real layout puts in `<head>` (`THEME_INIT_SCRIPT`,
 * `MOTION_INIT_SCRIPT`) have no equivalent in a `file://` shell: the html carries the theme
 * attributes statically and `LocaleBootstrap` applies the stored locale on mount, which is one
 * paint later than the app does it. That is the one place a frame from here is not the app.
 */
function LayoutTree({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LocaleBootstrap />
      <LastPathTracker />
      <TelemetryBeacon />
      <RouteTitle />
      <GlassField />
      <GlobalErrorBoundary>
        <Providers>
          <TrackedTaskTitle />
          <AppShell>{children}</AppShell>
        </Providers>
      </GlobalErrorBoundary>
    </>
  )
}

// The dashboard is `/`. The stub navigation reads `?pathname=` first, so the shell highlights Today
// rather than `dashboard.html`; a runner may still pass its own.
if (!new URLSearchParams(window.location.search).has('pathname')) {
  const url = new URL(window.location.href)
  url.searchParams.set('pathname', '/')
  window.history.replaceState(null, '', url)
}

void ensureCatalog(lang).then(() => {
  const root = createRoot(document.getElementById('root') as HTMLElement)
  root.render(
    <LayoutTree>
      <DashboardPage />
    </LayoutTree>,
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
