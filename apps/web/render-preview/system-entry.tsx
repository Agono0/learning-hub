/**
 * System/admin route harness (RV-6): mounts a route's real page.tsx inside the AppShell content box.
 * Pick the route with the URL hash (#/billing). Every /api call answers 404 JSON, so a page shows its
 * load-failed or empty state, never invented data.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '../../../packages/core/src/i18n/catalogs/registry'
import P0 from '../app/analytics/page'
import P1 from '../app/automations/page'
import P2 from '../app/backup/page'
import P3 from '../app/backup/legacy-scan/page'
import P4 from '../app/backup/safety/page'
import P5 from '../app/billing/page'
import P6 from '../app/design/page'
import P7 from '../app/design/layouts/page'
import P8 from '../app/dev/accessibility-controls/page'
import P9 from '../app/dev/accessibility-overlays/page'
import P10 from '../app/diagnostics/data-integrity/page'
import P11 from '../app/diagnostics/duplicates/page'
import P12 from '../app/diagnostics/note-card-links/page'
import P13 from '../app/diagnostics/outbound/page'
import P14 from '../app/diagnostics/platform-edges/page'
import P15 from '../app/diagnostics/platform-server/page'
import P16 from '../app/diagnostics/verify/page'
import P17 from '../app/file-quarantine/page'
import P18 from '../app/forms/page'
import P19 from '../app/ink/page'
import P20 from '../app/leagues/page'
import P21 from '../app/marketplace/page'
import P22 from '../app/nearby/page'
import P23 from '../app/notifications/page'
import P24 from '../app/pages/canvas/page'
import P25 from '../app/pages/designer/page'
import P26 from '../app/pages/print/page'
import P27 from '../app/secrets/page'
import P28 from '../app/shared/page'
import P29 from '../app/shared/detail/page'
import P30 from '../app/shared/join/page'
import P31 from '../app/sites/page'
import P32 from '../app/terms/page'
import P33 from '../app/themes/collections/page'
import P34 from '../app/themes/harness/page'
import P35 from '../app/vault-health/page'
import P36 from '../app/workspace-admin/page'
import P37 from '../app/workspace-audit/page'
import P38 from '../app/workspace-members/page'
import P39 from '../app/workspace-roles/page'
import P40 from '../app/community/raid/detail/page'
const PAGES: Record<string, React.ComponentType<any>> = {
  '/analytics': P0,
  '/automations': P1,
  '/backup': P2,
  '/backup/legacy-scan': P3,
  '/backup/safety': P4,
  '/billing': P5,
  '/design': P6,
  '/design/layouts': P7,
  '/dev/accessibility-controls': P8,
  '/dev/accessibility-overlays': P9,
  '/diagnostics/data-integrity': P10,
  '/diagnostics/duplicates': P11,
  '/diagnostics/note-card-links': P12,
  '/diagnostics/outbound': P13,
  '/diagnostics/platform-edges': P14,
  '/diagnostics/platform-server': P15,
  '/diagnostics/verify': P16,
  '/file-quarantine': P17,
  '/forms': P18,
  '/ink': P19,
  '/leagues': P20,
  '/marketplace': P21,
  '/nearby': P22,
  '/notifications': P23,
  '/pages/canvas': P24,
  '/pages/designer': P25,
  '/pages/print': P26,
  '/secrets': P27,
  '/shared': P28,
  '/shared/detail': P29,
  '/shared/join': P30,
  '/sites': P31,
  '/terms': P32,
  '/themes/collections': P33,
  '/themes/harness': P34,
  '/vault-health': P35,
  '/workspace-admin': P36,
  '/workspace-audit': P37,
  '/workspace-members': P38,
  '/workspace-roles': P39,
  '/community/raid/detail': P40,
}
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
// ?report=1 answers the theme harness run with a realistic report so the findings list is photographed.
const HARNESS_REPORT = {
  findings: [
    {
      check: 'text-contrast',
      fixture: 'card',
      mode: 'light',
      status: 'pass',
      token: '--text',
      detail: '14.8:1 on --surface',
    },
    {
      check: 'text-contrast',
      fixture: 'card',
      mode: 'dark',
      status: 'warn',
      token: '--muted',
      detail: '4.6:1 on --surface, close to the 4.5:1 floor',
    },
    {
      check: 'focus-ring',
      fixture: 'button',
      mode: 'light',
      status: 'fail',
      token: '--ring',
      detail: '2.1:1 against --surface, needs 3:1',
    },
    {
      check: 'token-diff',
      fixture: null,
      mode: null,
      status: 'skipped',
      token: null,
      detail: 'no published version to compare',
    },
  ],
  counts: { pass: 1, warn: 1, fail: 1, skipped: 1 },
  uploaded: false,
  diffSkipped: true,
  notes: ['Checked offline against the bundled fixtures.'],
}
const wantReport = new URLSearchParams(location.search).get('report') === '1'
window.fetch = async (input: any) =>
  wantReport && String(input).includes('/api/themes/harness/run')
    ? new Response(JSON.stringify(HARNESS_REPORT), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    : new Response(JSON.stringify({ error: 'harness: no server' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
// Variants ride the query string: ?lang=ar (RTL + stored locale), ?palette=ocean (data-theme),
// ?ws=1 (an active workspace id in localStorage, so a page that needs one leaves its empty state).
const q = new URLSearchParams(location.search)
if (q.get('lang') === 'ar') {
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
  try {
    localStorage.setItem('language.locale', JSON.stringify('ar'))
  } catch {}
}
if (q.get('palette')) document.documentElement.dataset.theme = q.get('palette') as string
try {
  if (q.get('ws') === '1') localStorage.setItem('pages-active-workspace', 'ws-fixture')
  else localStorage.removeItem('pages-active-workspace')
} catch {}
const route = decodeURIComponent(location.hash.replace(/^#/, '')) || '/'
const Page = PAGES[route]
const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// The Arabic catalog loads on demand in the app; load it before the first paint here.
void (async () => {
  if (q.get('lang') === 'ar') await ensureCatalog('ar')
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/analytics')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <QueryClientProvider client={qc}>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          {Page ? (
            <Page params={Promise.resolve({ id: 'raid-fixture' })} />
          ) : (
            <p>no page for {route}</p>
          )}
        </div>
      </QueryClientProvider>
    </LayoutTree>,
  )
})()
