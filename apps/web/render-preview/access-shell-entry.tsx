/**
 * /access (what I can reach) inside the real `AppShell`, for the motion trial.
 *
 * Why a shell: `next dev` cannot boot on this box, and the point of the trial is what the page
 * looks like as it opens. A shot of the component alone would miss the shell it lives in, and the
 * shell is where `AppearanceApplier` turns the stored settings into the surfaces the page paints on.
 *
 * The page reads `/api/access/overview`, so the harness answers that one request with a payload of
 * the shape the route returns: three workspaces, one of them selected, and a detail list with two
 * folders. Everything else falls through to a 404 so a missing stub shows up as an empty panel
 * instead of a fake success.
 *
 * Query string:
 *   ?lang=ar         Arabic, with `dir=rtl`, set the way the app sets it
 *   ?theme=<name>    palette, default atelier
 *   ?select=<n>      which row to open on load (1-3); default 1
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import AccessPage from '../app/access/page'
import { AppShell } from '@/components/AppShell'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { AmbientAura } from '@/components/ui/card-aura'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const theme = params.get('theme') ?? 'atelier'
const selected = Number(params.get('select') ?? '1')

try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  /* a document without storage still draws */
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.dataset.theme = theme
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const ROWS = [
  {
    workspaceId: 'ws-aqsa',
    name: 'Aqsa Learning',
    kind: 'workspace',
    state: 'active',
    membership: 'active',
    role: 'owner',
    guest: false,
    suspended: false,
    archived: false,
    reachableCount: 128,
  },
  {
    workspaceId: 'ws-physics',
    name: 'Physics 101',
    kind: 'workspace',
    state: 'active',
    membership: 'active',
    role: 'editor',
    guest: false,
    suspended: false,
    archived: false,
    reachableCount: 42,
  },
  {
    workspaceId: 'ws-shared',
    name: 'Organic chemistry',
    kind: 'page-workspace',
    state: 'active',
    membership: 'guest',
    role: 'viewer',
    guest: true,
    suspended: false,
    archived: false,
    reachableCount: 7,
  },
]

function detailFor(workspaceId: string) {
  const row = ROWS.find((r) => r.workspaceId === workspaceId) ?? ROWS[0]
  return {
    workspaceId: row.workspaceId,
    powers: {
      held: ['read', 'comment', 'manage-items'],
      missing: ['invite-members', 'billing'],
      ownerExclusive: ['delete-workspace'],
      readOnly: false,
    },
    list: {
      groups: [
        {
          folderId: 'f-1',
          folderTitle: 'Semester one',
          items: [
            { pageId: 'p-1', title: 'Cell structure', folderId: 'f-1', role: 'editor', manageable: true, linkOnly: false },
            { pageId: 'p-2', title: 'Osmosis lab notes', folderId: 'f-1', role: 'viewer', manageable: false, linkOnly: false },
            { pageId: 'p-3', title: 'Mitosis diagrams', folderId: 'f-1', role: 'editor', manageable: true, linkOnly: false },
          ],
        },
        {
          folderId: null,
          folderTitle: null,
          items: [
            { pageId: 'p-4', title: 'Reading list', folderId: null, role: 'editor', manageable: true, linkOnly: false },
            { pageId: 'p-5', title: 'Exam timetable', folderId: null, role: 'viewer', manageable: false, linkOnly: true },
          ],
        },
      ],
      matched: 5,
      truncated: false,
      cap: 50,
      manageOnly: false,
    },
  }
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url.includes('/api/access/overview')) {
    const asked = new URL(url, window.location.href).searchParams.get('forWorkspace')
    const body = {
      ok: true,
      rows: ROWS,
      limitKeys: [],
      detail: detailFor(asked ?? ROWS[Math.max(0, Math.min(ROWS.length, selected) - 1)].workspaceId),
      exportAllowed: true,
    }
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  if (url.includes('/api/sync')) {
    return new Response(JSON.stringify({ ok: true, sync: { provider: 'local', pending: 0 } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  if (url.includes('/api/')) {
    return new Response(JSON.stringify({ error: 'not stubbed in the harness' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    })
  }
  return realFetch(input as RequestInfo, init)
}

void ensureCatalog(lang).then(() => {
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/access')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <GlobalTimerProvider>
        <AmbientAura />
        <>
          <AccessPage />
        </>
      </GlobalTimerProvider>
    </LayoutTree>,
  )
})
