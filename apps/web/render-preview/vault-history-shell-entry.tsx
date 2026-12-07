/**
 * Browser harness for the vault item history panel inside the real `AppShell`.
 *
 * Why: the two limits that refuse a pin and a version count are decided in
 * `@learning-hub/core/private-vault/versions`, and the panel is the only surface that applies
 * either of them. Before this entry there was no way to photograph that refusal: the panel is a
 * component, `next dev` cannot run on this box (see RUN.md), and a shot of the component alone
 * would not show the screen the owner actually gets.
 *
 * Query string:
 *   ?state=pin    an item at its pin limit with one version left to pin (the refusal case)
 *   ?state=limit  a workspace that asked to keep 500 versions (the range refusal case)
 *   ?lang=ar      Arabic
 *   ?theme=light  the light palette
 *
 * The fixture is the app's own DTO (`VersionRecord`) and the pin it applies is the store's rule:
 * it pins while there is room and does nothing when there is not. That is what a store that
 * enforces the limit without explaining it does, and it is the state the panel is here to fix.
 */
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { AmbientAura } from '@/components/ui/card-aura'
import { formatMoment } from '@/lib/app-locale'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import {
  MAX_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
  type VersionRecord,
} from '@learning-hub/core/private-vault/versions'
import { VaultHistoryPanel } from '@/components/VaultHistoryPanel'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'limit' ? 'limit' : 'pin'
const theme = params.get('theme') === 'light' ? 'light' : 'dark'

const SAVED_AT = Date.parse('2026-12-05T18:40:00.000Z')

/** One stored version, in the shape the store hands the panel: metadata and sealed bytes only. */
function version(n: number, pinned: boolean): VersionRecord {
  return {
    itemId: 'item-1',
    version: n,
    savedAt: SAVED_AT - (n - 1) * 3_600_000,
    author: null,
    authorUnverified: false,
    pinned,
    restoredFrom: null,
    fingerprint: `fp-${n}`,
    bytes: 480 + n * 96,
    sealed: { v: 1, iv: 'iv', ciphertext: 'ciphertext', wrappedKey: { iv: 'w', wrapped: 'k' } },
  }
}

function versionsFor(): VersionRecord[] {
  if (state === 'limit') {
    // Four versions, one of them pinned: enough to draw a list under a count that was refused.
    return [4, 3, 2, 1].map((n) => version(n, n === 2))
  }
  // The pin limit itself: ten pinned versions and an eleventh with room for one more pin.
  const rows: VersionRecord[] = []
  for (let n = PINNED_VERSIONS_LIMIT + 1; n >= 1; n--) rows.push(version(n, n > 1))
  return rows
}

function Fixture() {
  const [versions, setVersions] = useState<VersionRecord[]>(versionsFor)
  const limit = state === 'limit' ? 500 : MAX_VERSIONS_PER_ITEM
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <VaultHistoryPanel
        itemId="item-1"
        versions={versions}
        limit={limit}
        canWrite
        // The entry renders in the language the query asks for, so the timestamp is formatted in
        // that language too: `toLocaleString('en-GB', ...)` printed English dates on the Arabic shot.
        formatSavedAt={(savedAt) => formatMoment(savedAt, lang, 'date-time') ?? ''}
        formatSize={(bytes) => `${Math.round(bytes / 1024)} KB`}
        onRestore={() => {}}
        onPin={(pinned) =>
          setVersions((rows) => {
            // The store's rule, without its explanation: pin while there is room, otherwise nothing.
            if (rows.filter((row) => row.pinned).length >= PINNED_VERSIONS_LIMIT) return rows
            return rows.map((row) => (row.version === pinned ? { ...row, pinned: true } : row))
          })
        }
      />
    </div>
  )
}

/** The shell asks for its sync state on mount; a local-only answer keeps its toast off the frame. */
const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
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

try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  /* a document without storage still draws in English */
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.dataset.theme = 'atelier'
document.documentElement.className = theme === 'light' ? '' : 'dark'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

void ensureCatalog(lang).then(() => {
  const root = createRoot(document.getElementById('root') as HTMLElement)
  root.render(
    <Providers>
      <GlobalTimerProvider>
        <AmbientAura />
        <AppShell>
          <Fixture />
        </AppShell>
      </GlobalTimerProvider>
    </Providers>,
  )
})
