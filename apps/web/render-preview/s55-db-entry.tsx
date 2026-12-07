/**
 * S4-S55 host for /databases in the layouts that were never photographed.
 *
 *   ?layout=calendar|gallery|feed|form|timeline|chart   which view the collection opens on
 *   ?lang=en|ar                                         the stored locale, as the app reads it
 *
 * The page is the real `DatabaseWorkspace`, not a hand-mounted layout: the view switcher, the
 * toolbar and the collection header are the chrome the Arabic shots have to survive, and a layout
 * mounted on its own would hide a tab label that never got keyed. Every `/api/*` answer is served
 * from `s55-db-fixtures.ts`; nothing else is stubbed.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DatabaseWorkspace } from '@/components/databases/DatabaseWorkspace'
import { DatabaseCalendar } from '@/components/databases/DatabaseCalendar'
import { DatabaseChart } from '@/components/databases/DatabaseChart'
import { DatabaseFeed } from '@/components/databases/DatabaseFeed'
import { DatabaseForm } from '@/components/databases/DatabaseForm'
import { DatabaseGallery } from '@/components/databases/DatabaseGallery'
import { DatabaseTimeline } from '@/components/databases/DatabaseTimeline'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/index'
import { en as englishCatalog } from '@learning-hub/core/i18n/catalogs/en'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import {
  DATABASE_ID,
  PAGE_ID,
  WORKSPACE,
  calendarResult,
  chartResult,
  databaseFor,
  queryResult,
  timelineResult,
  type Layout as LayoutId,
} from './s55-db-fixtures'

const params = new URLSearchParams(window.location.search)
const layout = (params.get('layout') ?? 'calendar') as LayoutId
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'

window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('databases-active-workspace', WORKSPACE)
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
// The app puts the page surface on <body> (globals.css), not on a wrapper: a wrapper would paint the
// dark palette even on the light shot.
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  if (!path.startsWith('/api/')) return realFetch(input as RequestInfo, init)
  const route = path.split('?')[0] ?? ''
  if (route === '/api/workspaces') return json({ workspaces: [{ id: WORKSPACE, name: 'Study' }] })
  if (route === `/api/databases/${DATABASE_ID}/calendar`) return json(calendarResult())
  if (route === `/api/databases/${DATABASE_ID}/timeline`) return json(timelineResult())
  if (route === `/api/databases/${DATABASE_ID}/chart`) return json(chartResult())
  if (route === `/api/databases/${DATABASE_ID}/query`) return json(queryResult())
  if (route === `/api/databases/${DATABASE_ID}/row-templates`) return json({ templates: [] })
  // The import settings list: a reply without `mappings` crashes the transfer panel's list.
  if (route === `/api/databases/${DATABASE_ID}/import/mappings`) return json({ mappings: [] })
  if (route === `/api/databases/${DATABASE_ID}`)
    return json({ database: databaseFor(layout) })
  if (route === '/api/databases')
    return json({ databases: [{ id: DATABASE_ID, title: 'Reading list', pageId: PAGE_ID }] })
  return json({})
}

/** One layout on its own, in the page box the shell gives it: no workspace chrome above it. */
function Layout() {
  const database = databaseFor(layout)
  const view = database.views.find((v) => v.layout === layout) ?? database.views[0]!
  const result = queryResult()
  const noop = async () => {}
  const configure = () => {}
  switch (layout) {
    case 'gallery':
      return <DatabaseGallery database={database} view={view} result={result} edit={noop} trash={noop} />
    case 'feed':
      return <DatabaseFeed database={database} view={view} result={result} edit={noop} trash={noop} />
    case 'form':
      return <DatabaseForm database={database} view={view} submit={noop} />
    case 'calendar':
      return (
        <DatabaseCalendar
          database={database}
          view={view}
          search=""
          revision={0}
          configure={configure}
          create={async () => {}}
          edit={async () => null}
          undo={noop}
        />
      )
    case 'timeline':
      return (
        <DatabaseTimeline
          database={database}
          view={view}
          search=""
          revision={0}
          configure={configure}
          edit={async () => null}
          undo={noop}
        />
      )
    case 'chart':
      return (
        <DatabaseChart database={database} view={view} search="" revision={0} configure={configure} />
      )
    default:
      return null
  }
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

// The Arabic catalog is a lazy chunk in the app; wait for it so the first paint is already Arabic.
void (async () => {
  // Arabic is registered by hand, the way `src/server/register-catalogs.ts` and the app's boot do
  // it: `ensureCatalog` loads it through a dynamic import a `file://` bundle does not carry.
  if (lang === 'ar') registerCatalog('ar', arabicCatalog)
  // The browser fills the lane catalogs in after mount (`useAppTranslator` -> `ensureAllLanes`);
  // a harness that renders before that resolves photographs raw key names, not words.
  // The whole English catalog, registered the way `src/server/register-catalogs.ts` does it: the
  // browser only fills lanes in after mount, so a shot taken at once would photograph key names.
  registerWholeEnglish(englishCatalog)
  {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <main className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {params.get('surface') === 'layout' ? <Layout /> : <DatabaseWorkspace />}
      </main>
    </QueryClientProvider>,
  )
  }
})()
