/**
 * /backup/safety as a real component tree, for scripts/browser-render.mjs.
 *
 * The route needs a served app with a database and an owner session; this does not. It renders the
 * page component inside the app's own providers, with the app's compiled stylesheet, and answers the
 * two requests the page makes: a GET with two safety copies, and a POST that refuses with the code
 * named in the query string. The copy, the layout, the refusal mapping and the colours are the
 * app's; the refusal is chosen by the frame.
 *
 * `?locale=ar|en` stores the screen's language before it mounts, because the page reads it from the
 * stored setting. `?code=` is the code the POST answers with, so one entry covers the four refusals.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '../../../src/components/Providers'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import Page from '../../../app/backup/safety/page'

const params = new URLSearchParams(window.location.search)
const locale = params.get('locale') === 'ar' ? 'ar' : 'en'
const code = params.get('code') ?? 'unknown_safety_copy'

// The screen's language is a stored setting: useStoredSetting reads localStorage in its first
// effect, so writing it here is what a device that chose Arabic holds.
window.localStorage.setItem('language.locale', JSON.stringify(locale))

const snapshots = [
  {
    id: '20261206T101500123Z',
    reason: 'replace' as const,
    takenAt: '2026-12-06T10:15:00.123Z',
    bytes: 184_320,
  },
  {
    id: '20261205T213000456Z',
    reason: 'undo' as const,
    takenAt: '2026-12-05T21:30:00.456Z',
    bytes: 176_128,
  },
]

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  })

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
  )
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url.includes('/api/backup/safety')) {
    if (method === 'POST') {
      // The API's own wording, which the screen must not paint: the frame proves the code decides.
      return json({ error: 'the sentence the API used to paint', code }, 400)
    }
    return json({ snapshots })
  }
  return json({ ok: true })
}) as typeof window.fetch

/**
 * The catalog chunk, awaited before the spec presses anything.
 *
 * The screen's own copy comes from `safety-strings.ts` and needs no chunk, but the write-failure
 * toast beside it does: it resolves through the translator, and without the chunk in memory it says
 * its English sentence on an Arabic screen. A frame that shows that is a frame of a broken harness,
 * not of the screen, so the spec waits for this promise and the frame carries the real state.
 */
const frame: Record<string, unknown> = { locale, code, catalog: 'pending' }
;(window as unknown as Record<string, unknown>).__safetyFrame = frame
void ensureCatalog(locale).then((ok) => {
  frame.catalog = ok === true ? 'ready' : 'failed'
})

createRoot(document.getElementById('root')!).render(
  <>
    <LocaleBootstrap />
    <Providers>
      <Page />
    </Providers>
  </>,
)
