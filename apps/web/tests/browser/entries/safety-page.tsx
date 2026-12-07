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
import Page from '../../../app/backup/safety/page'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const locale = frameLocale()
const code = new URLSearchParams(window.location.search).get('code') ?? 'unknown_safety_copy'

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

const requests = frameRequests()

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = frameUrl(input)
  requests.push(url)
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url.includes('/api/backup/safety')) {
    if (method === 'POST') {
      // The API's own wording, which the screen must not paint: the frame proves the code decides.
      return frameJson({ error: 'the sentence the API used to paint', code }, 400)
    }
    return frameJson({ snapshots })
  }
  return frameJson({ ok: true })
}) as typeof window.fetch

/** The frame's own facts, for the spec to assert on. */
;(window as unknown as Record<string, unknown>).__safetyFrame = { locale, code }

frameMount(<Page />)
