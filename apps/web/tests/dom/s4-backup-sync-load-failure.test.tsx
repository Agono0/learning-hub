/**
 * #2364: a failed sync-config load must not render as "no provider chosen", and it must not be
 * possible to save the never-populated form over the stored config.
 *
 * Before the fix the page read only `syncQuery.data`, so a failed `GET /api/sync` left `provider`
 * at 'none' and `cfg` at {}, the card said "Disabled (local files only)", and Save posted that
 * empty state. Each assertion below fails on that version.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

const state = vi.hoisted(() => ({ syncReads: 0, syncWrites: 0, failReads: true }))

const SYNC = {
  ok: true,
  sync: {
    provider: 'github',
    config: { target: 'gist' },
    encryptionEnabled: false,
    hasPassphrase: false,
    lastSyncedAt: '2026-12-04T10:00:00Z',
    lastSyncRevision: 'r1',
    updatedAt: '2026-12-04T10:00:00Z',
  },
  devices: [],
}

const DECKS = {
  decks: [{ id: 1, name: 'Biology 101', emoji: null, total: 12, due: 3, newCards: 1 }],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('en', { en: laneEn, ar: laneAr }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/sync')) {
      state.syncReads += 1
      return state.failReads
        ? Promise.reject(new Error('sync config unavailable'))
        : Promise.resolve(SYNC)
    }
    return Promise.resolve(DECKS)
  },
  apiSend: () => {
    state.syncWrites += 1
    return Promise.resolve({ ok: true, sync: SYNC.sync })
  },
  apiDownload: () => Promise.resolve(),
}))
vi.mock('@/lib/device', () => ({ getDeviceIdentity: () => ({ deviceId: 'a' }) }))
vi.mock('@/lib/useGsapCountUp', () => ({ useGsapCountUp: () => null }))
vi.mock('@/motion', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MotionSurface: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/backup/SyncActivityCard', () => ({ SyncActivityCard: () => null }))
vi.mock('@/components/backup/ImportUndoPanel', () => ({ ImportUndoPanel: () => null }))
vi.mock('@/components/backup/BackupInspectionPanel', () => ({ BackupInspectionPanel: () => null }))
vi.mock('@/components/ImportPreview', () => ({ ImportPreview: () => null }))

import BackupPage from '../../app/backup/page'

function mount() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <BackupPage />
    </QueryClientProvider>,
  )
}

function byText(container: HTMLElement, text: string): HTMLButtonElement {
  const hit = Array.from(container.querySelectorAll('button')).find((b) =>
    (b.textContent ?? '').includes(text),
  )
  if (!hit) throw new Error(`no button containing "${text}"`)
  return hit as HTMLButtonElement
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  state.syncReads = 0
  state.syncWrites = 0
  state.failReads = true
})

describe('/backup when the sync config fails to load (#2364)', () => {
  it('says the load failed instead of "no provider chosen", and offers no save', async () => {
    const { container } = mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent ?? '').not.toBe('')

    // The provider controls are gone, so there is nothing to mistake for "nothing configured".
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(container.textContent).not.toContain(laneEn['s4.el.backup.sync.provider.none'])

    // Neither writer can run: the form was never populated from the server.
    expect(byText(container, laneEn['s4.el.backup.sync.save']!).disabled).toBe(true)
    expect(byText(container, laneEn['s4.el.backup.sync.now']!).disabled).toBe(true)
    expect(state.syncWrites).toBe(0)
  })

  it('a retry refetches the config and brings the controls back', async () => {
    const { container } = mount()
    const failure = await screen.findByTestId('localized-load-failure')

    state.failReads = false
    within(failure).getByRole('button').click()

    await waitFor(() => expect(screen.getByRole('combobox')).toBeTruthy())
    expect(state.syncReads).toBe(2)
    expect(byText(container, laneEn['s4.el.backup.sync.save']!).disabled).toBe(false)
  })
})
