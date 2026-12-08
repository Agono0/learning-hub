/**
 * Browser harness for the capture screens (CAP-36, #2065 section 4).
 *
 *   ?screen=share|settings|queue  &lang=en|ar  &state=...
 *
 * Each screen is mounted inside a stand-in for AppShell's content box (`mx-auto max-w-6xl px-4 py-4
 * sm:px-6 sm:py-6`, docs/render-verification.md), so a spacing defect is the page's own. The app's
 * language is set the way the app sets it (`language.locale` in localStorage, plus `lang`/`dir` on
 * <html>). Network answers come from a fetch stub, the outbox from the real IndexedDB store, so the
 * panels render what they render for a person, not a fixture-shaped copy.
 *
 * Every screen is wrapped in a `QueryClientProvider` built from the app's own `QUERY_DEFAULTS` (the
 * client `components/Providers.tsx` creates), the way `s64-entry.tsx` does it. Without it `/ingest`
 * threw "No QueryClient set" on mount and every one of its shots was a blank page, which is what
 * made all of the committed /ingest images worthless as evidence.
 *
 * The pages' default exports are mounted as they are; nothing here is a copy of a screen.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CaptureSharePage from '../app/capture/share/page'
import UniversalIngestPage from '../app/ingest/page'
import { CaptureSettingsPanel } from '../src/components/capture/CaptureSettingsPanel'
import { ScanToCards } from '../src/components/capture/ScanToCards'
import { ToastProvider } from '../src/ui/Toast'
import { CaptureQueuePanel } from '../src/components/capture/CaptureQueuePanel'
import { WatchedFolderPanel } from '../src/components/capture/intake/WatchedFolderPanel'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { QUERY_DEFAULTS } from '@/lib/query-policy'
import { localOutboxStore } from '../src/lib/capture-outbox-store'

const params = new URLSearchParams(window.location.search)
const screen = params.get('screen') ?? 'share'
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') ?? 'loaded'

/**
 * The two share states a person reaches by acting, and the device they need under them (CAP-36).
 * Both stub the environment, not the screen: the sheet's own code still decides what happens.
 * - `held`: the device has less free space than the capture needs, which is the only thing the
 *   storage guard refuses on (CRL-005; `guardCapture` writes whenever
 *   `availableBytes >= neededBytes`). 40,000 bytes of quota with 38,500 used leaves 1.5 KB free and
 *   the `share-held` state carries about 4 KB of text, so the write cannot fit and the sheet keeps
 *   the text on screen with both numbers, which is CAP-1's own scenario. A patch that leaves 4 KB
 *   free is not this state: a short share fits in 4 KB and is written, correctly.
 * - `offline`: the capture request fails the way a dead network fails and `navigator.onLine` says
 *   so, so the item is queued instead of sent.
 */
if (state === 'held') {
  try {
    Object.defineProperty(navigator.storage, 'estimate', {
      configurable: true,
      value: async () => ({ quota: 40_000, usage: 38_500 }),
    })
  } catch {
    // A browser that refuses the patch shoots the saved screen, and the preset's check says so.
  }
}
const offline = state === 'offline'
if (offline) {
  try {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
  } catch {
    // Same: the check fails the shot rather than pretending the state was reached.
  }
}

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
  const numeralsParam = params.get('numerals')
  if (numeralsParam) window.localStorage.setItem('language.numerals', JSON.stringify(numeralsParam))
} catch {
  // The page then renders English, and the shot's language probe says so.
}

const now = Date.now()
const addr = (id: string, address: string, extra: Record<string, unknown> = {}) => ({
  id,
  address,
  label: 'Lecture notes',
  tags: ['bio'],
  destinationId: null,
  main: true,
  revokedAt: null,
  createdAt: new Date(now - 864e5 * 3).toISOString(),
  ...extra,
})

function mailSettings() {
  const addresses =
    state === 'no-address'
      ? []
      : state === 'rotated'
        ? [
            addr('a2', 'k7f2-notes@in.learning-hub.example'),
            addr('a1', 'q9m1-notes@in.learning-hub.example', {
              main: false,
              expiresAt: new Date(now + 864e5 * 2).toISOString(),
            }),
          ]
        : [addr('a1', 'q9m1-notes@in.learning-hub.example')]
  const held =
    state === 'held-mail'
      ? [
          {
            id: 'h1',
            sender: 'registrar@university.example',
            subject: 'Your timetable for next term',
            receivedAt: now - 36e5,
            reason: { key: 'capture.mail.hold.sender-hourly', namesSender: true },
            release: true,
            delete: true,
          },
          {
            id: 'h2',
            sender: 'محاضرة@جامعة.example',
            subject: 'ملخص المحاضرة الثالثة (3/12)',
            receivedAt: now - 72e5,
            reason: { key: 'capture.mail.hold.daily-messages', namesSender: false },
            release: true,
            delete: true,
          },
        ]
      : []
  return {
    addresses,
    rules: { allow: [], block: [] },
    held,
    heldCount: held.length,
    heldNotice: null,
    usage: { messages: { used: 12, limit: 200 }, megabytes: { used: 3, limit: 50 } },
    abuse: { reported: false, count: 0 },
    rotation: { hours: 48 },
    aliasLimit: 5,
    senderCount: 0,
    mailLive: state !== 'no-address',
  }
}

const serverRows =
  state === 'server-rows'
    ? [
        {
          id: 's1',
          clientId: 'web-srv-1',
          path: '/api/hud/capture',
          attempts: 2,
          state: 'failed',
          parkedReason: null,
          queuedAt: new Date(now - 36e5).toISOString(),
        },
      ]
    : []

const realFetch = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (offline && url.includes('/api/hud/capture')) throw new TypeError('Failed to fetch')
  if (url.includes('/api/capture/mail/settings')) return json(mailSettings())
  if (url.includes('/api/capture/queue')) return json({ queue: serverRows })
  if (url.includes('/api/decks')) return json({ decks: [{ id: 1, name: 'Biology 101' }] })
  if (url.includes('/api/capture/organize/folders')) return json({ root: [] })
  if (url.startsWith('/api/') || url.includes('/api/')) return json({})
  return realFetch(input, init)
}) as typeof window.fetch

/**
 * The watched-folder screen's folder, stubbed where the browser is. A headless shot cannot answer a
 * real directory picker, so the entry answers `showDirectoryPicker` with a real `File` list and the
 * panel's own code still decides what it lists, what it skips and what a failed read says.
 *
 * The list is built to exercise every verdict the scan has an opinion about: three text files it
 * imports, a PDF and an audio file this surface cannot send, a hidden file the scan skips, and one
 * file written two seconds ago that the stability rule holds back.
 */
const DAY_MS = 864e5
function fakeFolder(state: string): unknown {
  const now = Date.now()
  const entries = [
    { name: 'lecture-01.md', text: '# Lecture one\nMitochondria make ATP.', age: 3 * DAY_MS },
    { name: 'lecture-02.txt', text: 'The citric acid cycle, in plain words.', age: 2 * DAY_MS },
    { name: 'notes.html', text: '<p>Oxidative phosphorylation</p>', age: 4 * DAY_MS },
    { name: 'handout.pdf', text: '%PDF-1.4 handout', age: 5 * DAY_MS },
    { name: '.draft.md', text: '# not yet', age: 6 * DAY_MS },
    { name: 'recording.m4a', text: 'audio', age: 7 * DAY_MS },
    { name: 'just-saved.md', text: '# written a moment ago', age: 2_000 },
  ]
  return {
    name: 'Course notes',
    async *values() {
      if (state === 'failing') throw new DOMException('the folder is gone', 'NotFoundError')
      for (const entry of entries) {
        const file = new File([entry.text], entry.name, { lastModified: now - entry.age })
        yield { kind: 'file', name: entry.name, getFile: async () => file }
      }
    },
  }
}
if (screen === 'watch') {
  ;(
    window as unknown as { showDirectoryPicker?: () => Promise<unknown> }
  ).showDirectoryPicker = async () => fakeFolder(state)
}

async function seedOutbox() {
  if (state !== 'outbox' && state !== 'failed') return
  const rows = [
    {
      clientId: 'web-a1',
      accountId: 'local',
      path: '/api/hud/capture',
      body: { text: 'Mitochondria make ATP through oxidative phosphorylation.' },
      queuedAt: now - 6e5,
      tries: 0,
      state: 'waiting' as const,
    },
    {
      clientId: 'web-a2',
      accountId: 'local',
      path: '/api/hud/capture',
      body: { text: 'ما هي وظيفة الميتوكوندريا؟ What does the mitochondrion do?' },
      queuedAt: now - 36e5,
      tries: 3,
      state: 'failed' as const,
      lastReason: 'offline',
    },
    {
      clientId: 'web-a3',
      accountId: 'local',
      path: '/api/hud/capture',
      body: { text: 'x'.repeat(4000) },
      queuedAt: now - 72e5,
      tries: 5,
      state: 'failed' as const,
      lastReason: 'too-large',
    },
  ]
  for (const row of rows) await localOutboxStore.put(row as never)
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      id="screen"
      className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6"
      data-screen={screen}
      data-state={state}
    >
      {children}
    </div>
  )
}

const root = createRoot(document.getElementById('root')!)
// The app's own query defaults, so a screen that reads through `useQuery` mounts the way it does in
// the app instead of throwing "No QueryClient set" and photographing an error boundary.
const queryClient = new QueryClient({ defaultOptions: { queries: { ...QUERY_DEFAULTS } } })
void Promise.all([seedOutbox(), ensureCatalog(lang)]).then(() => {
  root.render(
    <QueryClientProvider client={queryClient}>
      <Shell>
        {screen === 'ingest' ? (
          <UniversalIngestPage />
        ) : screen === 'watch' ? (
          <WatchedFolderPanel />
        ) : screen === 'scan' ? (
          <ToastProvider>
            <ScanToCards />
          </ToastProvider>
        ) : screen === 'settings' ? (
          <CaptureSettingsPanel />
        ) : screen === 'queue' ? (
          <CaptureQueuePanel />
        ) : (
          <CaptureSharePage />
        )}
      </Shell>
    </QueryClientProvider>,
  )
})
