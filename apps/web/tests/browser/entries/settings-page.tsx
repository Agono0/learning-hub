/**
 * /settings as a real component tree, for scripts/browser-render.mjs.
 *
 * The route needs a served app; this does not. It renders the page component inside the app's own
 * providers, with the app's compiled stylesheet, and answers `/api/settings` with the row the
 * seeded database actually holds (read out of `data/learning-hub.db`, camelCased and masked the way
 * the route masks it). The copy, the layout and the colours are the app's; the values are the
 * defaults a fresh install has.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/settings/page'

/** `user_settings` row `default` from the seeded db, shaped like GET /api/settings. */
const settings = {
  "aiProvider": "none",
  "aiModel": null,
  "aiBaseUrl": null,
  "aiApiKey": null,
  "aiHeaders": null,
  "desiredRetention": 0.9,
  "fsrsWeights": null,
  "sessionMinutes": 25,
  "studyHours": [
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    },
    {
      "startMinute": 540,
      "endMinute": 1260
    }
  ],
  "reviewCeiling": 30,
  "theme": "dark",
  "hapticsEnabled": true,
  "singleKeyShortcuts": true,
  "detoxWizard": {},
  "learnerProfile": null,
  "valuesAffirmation": null,
  "dailyLoopState": {},
  "onboardingCompleted": false,
  "notificationPrefs": {},
  "remindersEnabled": true,
  "remindersQuietStart": "22:00",
  "remindersQuietEnd": "08:00",
  "remindersDailyCap": 3,
  "reviewTarget": 20,
  "remindersKinds": [
    "daily_review",
    "streak_saver",
    "break_reminder",
    "curriculum_nudge"
  ],
  "sidebarCollapsedGroups": null,
  "updatedAt": "2026-12-06T07:26:40.019Z",
  "hasApiKey": false,
  "hasHeaders": false,
  "hasCustomWeights": false,
  "isEmptyWorkspace": false
}

const json = (payload: unknown) =>
  new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

window.fetch = (async (input: RequestInfo | URL) => {
  const url = String(
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
  )
  const path = new URL(url, window.location.href).pathname
  // Order matters: `/api/settings/history` and `/api/settings/storage-size` both start with
  // `/api/settings`, so the narrower routes are answered before the settings row.
  if (path === '/api/settings/history')
    return json({
      policy: { maxAgeDays: 30, maxVersions: 50 },
      capBytes: 10485760,
      usage: { totalBytes: 3600000, totalVersions: 412 },
      costs: [
        { maxAgeDays: 1, bytes: 120000, versions: 40 },
        { maxAgeDays: 7, bytes: 840000, versions: 180 },
        { maxAgeDays: 30, bytes: 3600000, versions: 412 },
        { maxAgeDays: null, bytes: 3600000, versions: 412 },
      ],
      lastPurge: null,
    })
  if (path === '/api/settings/storage-size')
    return json({ ok: true, bytes: 0, breakdown: [], quotaBytes: 1073741824 })
  if (path === '/api/settings') return json({ ok: true, settings })
  if (path === '/api/workspaces') return json({ ok: true, workspaces: [{ id: 'default', name: 'Personal' }] })
  if (path === '/api/focus/max') return json({ ok: true, lock: { active: false, mode: 'none' } })
  if (path === '/api/fsrs/optimize')
    return json({ ok: true, status: 'insufficient', reviewCount: 84, requiredReviews: 400, weights: null })
  if (path === '/api/anki/connect') return json({ ok: true, mappings: [], status: 'disconnected' })
  if (path === '/api/world/settings')
    return json({
      ok: true,
      settings: {
        viewMode: 'hybrid',
        timerTheme: 'tree',
        integrationMode: 'dedicated',
        soundscape: 'birds',
        lowPolyQuality: 'high',
        calmSky: false,
        treeTint: '',
      },
    })
  if (path === '/api/online/identity')
    return json({
      ok: true,
      identity: { mode: 'offline', alias: '', server: '' },
      server: '',
      prefs: { showOnLeaderboard: false, allowBuddyRequests: false },
    })
  if (path === '/api/embeddings/index')
    return json({
      ok: true,
      model: 'bge-small-en-v1.5',
      pending: 0,
      kinds: [
        { kind: 'cards', indexed: 412, total: 412 },
        { kind: 'pages', indexed: 88, total: 120 },
      ],
    })
  return json({ ok: true })
}) as typeof window.fetch

createRoot(document.getElementById('root')!).render(
  <Providers>
    <Page />
  </Providers>,
)
