/**
 * /settings/admin mounted as the route's own default export, inside the app's query provider.
 *
 * S40: before this the entry stubbed no network, so the first read (`/api/workspaces`) failed, the
 * console's panels had no workspace to act on and the shot was an empty root. The stub below answers
 * the eight reads the page makes with data shaped like the handlers' replies (see the payload
 * interfaces in AdminConsolePanel, AdminRuntimePanel and SecurityPolicyPanel). `?lang=ar` sets the
 * language the way the app does and waits for the Arabic catalog.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import AdminConsoleSettingsPage from '../app/settings/admin/page'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  // English then, and the shot says so.
}
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const answers: Record<string, unknown> = {
  '/api/workspaces': { workspaces: [{ id: 'ws-render-1' }] },
  '/api/admin/runtime': {
    schema: {
      version: 41,
      registryVersion: 42,
      applied: [
        { id: 40, name: '0040_invoice_records', appliedAt: '2026-11-20T08:00:00.000Z' },
        { id: 41, name: '0041_capture_inbox', appliedAt: '2026-12-01T08:00:00.000Z' },
      ],
      pending: [{ id: 42, name: '0042_settings_registry' }],
    },
    seed: {
      allowed: false,
      refusal: 'not-empty',
      message: 'The seed refuses: the database already has data.',
    },
  },
  '/api/admin/health': {
    rows: [
      { key: 'db', title: 'Database', state: 'healthy', line: '', link: '/settings/storage' },
      { key: 'push', title: 'Push', state: 'unavailable', line: '', link: '/settings/devices' },
      { key: 'plan_and_trial', title: 'Plan', state: 'healthy', line: '', link: '/billing' },
      { key: 'meters', title: 'Meters', state: 'attention', line: '', link: '/settings/billing' },
      { key: 'backup', title: 'Backup', state: 'healthy', line: '', link: '/settings/storage' },
      { key: 'members', title: 'Members', state: 'healthy', line: '', link: '/settings/admin' },
    ],
    computedAt: '2026-12-04T17:00:00.000Z',
    emptyState: '',
    statement: '',
    unreadSources: ['push'],
    plan: { plan: 'paid', source: 'billing', warnings: [] },
    details: {
      plan: { plan: 'paid', source: 'billing', warnings: 1 },
      meters: [{ limitKey: 'automation_runs_monthly', value: 1200, limit: 1000 }],
      members: { seats: 12, invited: 2 },
    },
  },
  '/api/workspaces/session-summary': {
    members: [
      {
        memberId: 'm1',
        displayName: 'Mona Adel',
        role: 'owner',
        activeCount: 2,
        lastActiveAt: '2026-12-04T16:20:00.000Z',
      },
      {
        memberId: 'm2',
        displayName: 'Karim Said',
        role: 'admin',
        activeCount: 0,
        lastActiveAt: '2026-12-02T09:00:00.000Z',
      },
    ],
    viewer: { canEndSessions: true },
  },
  '/api/workspace/region': {
    region: 'eu-central',
    labelKey: 'admin.residency.region.eu-central',
    assigned: true,
    regions: [
      { code: 'eu-central', labelKey: '', status: 'current' },
      { code: 'us-east', labelKey: '', status: 'available' },
    ],
    movePath: true,
  },
  '/api/admin/agreements': {
    row: {
      accepted: true,
      version: 2,
      line: '',
      versionLink: null,
      history: [
        { version: 2, date: '2026-09-01', isCurrent: true },
        { version: 1, date: '2026-03-01', isCurrent: false },
      ],
    },
    latest: 3,
    versions: [
      { version: 3, date: '2026-11-15' },
      { version: 2, date: '2026-09-01' },
    ],
  },
  '/api/admin/settings': { registry: [], values: [] },
  '/api/admin/members': {
    members: [
      { id: 'm1', displayName: 'Mona Adel', role: 'owner' },
      { id: 'm2', displayName: 'Karim Said', role: 'admin' },
    ],
    selfMemberId: 'm1',
  },
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = raw.replace(/^[a-z]+:\/\/[^/]*/i, '').split('?')[0]
  if (path.startsWith('/api/')) {
    const w = window as unknown as { __fetchLog?: string[] }
    ;(w.__fetchLog ??= []).push(raw)
  }
  if (!path.startsWith('/api/')) return realFetch(input as RequestInfo, init)
  const body = answers[path]
  if (body === undefined) {
    return new Response(JSON.stringify({ error: 'not stubbed' }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    })
  }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void ensureCatalog(lang).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <AdminConsoleSettingsPage />
    </QueryClientProvider>,
  )
})
