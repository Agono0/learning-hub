/**
 * Browser harness for /settings/sub-processors (spec 15.47, SUB-001 to SUB-003).
 *
 *   ?state=published     one published vendor, dated, with the agreement link
 *   ?state=unpublished   nothing published yet, which the page says in words
 *   ?lang=en|ar          the language the app stores, so the translator is Arabic and not just dir
 *
 * The transport is the app's own; only the network leg is answered here, so the page runs its real
 * query, its real loading and failure branches and its real table markup.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import SubProcessorsPage from '../app/settings/sub-processors/page'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'published'

const PUBLISHED = {
  published: true,
  entries: [
    {
      name: 'Acme Cloud Ltd',
      purpose: 'Hosting, object storage and nightly backups for published pages',
      dataCategories: ['page content', 'attachments', 'account email'],
      location: 'eu',
    },
    {
      name: 'Nile Relay',
      purpose: 'Transactional email delivery for invitations and digests',
      dataCategories: ['account email', 'delivery metadata'],
      location: 'mena',
    },
  ],
  version: 4,
  updatedOn: '2026-11-01',
  note: 'This list is the living appendix of the data processing agreement. Every workspace member can read it.',
  dpaLink: '/legal/dpa#sub-processors',
  readableBy: 'any member',
  noticeDays: 30,
}

const UNPUBLISHED = {
  published: false,
  note: 'This list is the living appendix of the data processing agreement. Every workspace member can read it.',
  dpaLink: '/legal/dpa#sub-processors',
  readableBy: 'any member',
  noticeDays: 30,
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/api/legal/sub-processors')) return realFetch(input as RequestInfo, init)
  return new Response(JSON.stringify(state === 'unpublished' ? UNPUBLISHED : PUBLISHED), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

void ensureCatalog(lang).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <main className="mx-auto w-full max-w-3xl px-4 py-6">
        <SubProcessorsPage />
      </main>
    </QueryClientProvider>,
  )
})
