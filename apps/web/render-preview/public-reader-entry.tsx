/**
 * Browser harness for a published page at /p/<token> (spec 04 PGS-290 to PGS-295, spec 16.46 PRO-002).
 *
 * The state comes from the query string, so one build photographs all of them:
 *   ?state=guest-off    a stranger's browser when the workspace has not opened pages to guests
 *   ?state=guest-live   a link that does allow guests: the guest banner over the page
 *   ?state=guest-ended  the same link after its two hours are up: the ended notice
 *
 * The transport is the app's own `apiGet`; only the network leg is answered here.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { PublicReader } from '@/components/public/Reader'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { applyHarnessLocale } from './harness-locale'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'guest-off'
const TOKEN = 'pg_render_0001'

// The app puts the page surface on <body>; a published page is a reader's own surface, so the
// reader sets its own theme, but the document still needs the app's base classes to look right.
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const page = {
  title: 'Week 3 — Forces and motion',
  icon: null,
  coverUrl: null,
  properties: [{ key: 'unit', label: 'Unit', value: 'Physics' }],
  blocks: [
    {
      id: 'b1',
      type: 'paragraph',
      props: {},
      spans: [
        {
          t: 'A body keeps moving unless a force acts on it. This page collects the worked examples from week 3.',
        },
      ],
      children: [],
    },
    {
      id: 'b2',
      type: 'heading',
      props: { level: 2 },
      spans: [{ t: 'Worked examples' }],
      children: [],
    },
    {
      id: 'b3',
      type: 'paragraph',
      props: {},
      spans: [{ t: 'Example 1: a cart of 2 kg pushed with 6 N accelerates at 3 m/s².' }],
      children: [],
    },
  ],
  privateBlockCount: 0,
  empty: false,
}

const payload = {
  page,
  meta: {
    title: page.title,
    description: 'Week 3 of the physics unit',
    image: null,
    robots: 'noindex',
  },
  children: [],
  searchIndex: false,
  updatedAt: 1_764_000_000_000,
  guest: { allows: state !== 'guest-off' },
  member: false,
}

// The guest session lives in this tab's sessionStorage and nowhere else (PRO-002), so the state is
// set the way a real visitor's tab would have it: a start time two hours in the past is an ended
// session, one just now is a live one.
if (state === 'guest-ended') {
  window.sessionStorage.setItem('lh-guest-session', String(Date.now() - 3 * 60 * 60 * 1000))
} else if (state === 'guest-live') {
  window.sessionStorage.removeItem('lh-guest-session')
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/api/public/pages/')) return realFetch(input as RequestInfo, init)
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

applyHarnessLocale()

function Reader() {
  const locale = useStoredSetting<string>('language.locale')
  const translator = useAppTranslator(locale)
  return (
    <PublicReader
      token={TOKEN}
      t={(key, values) => translator.t(key, values)}
      locale={locale ?? 'en'}
    />
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(<Reader />)
