/**
 * #2363: the "Export decks" header printed its count twice. `action` rendered an animated span
 * holding the number and then `s4.el.backup.export.count`, whose string is
 * `{count, plural, one {# deck} other {# decks}}` — so a three-deck library read "3 3 decks".
 * One node carries the count now.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

const SYNC = {
  ok: true,
  sync: {
    provider: 'github',
    config: {},
    encryptionEnabled: true,
    hasPassphrase: false,
    lastSyncedAt: null,
    lastSyncRevision: null,
    updatedAt: '2026-12-04T10:00:00Z',
  },
  devices: [],
}
const DECKS = {
  decks: [
    { id: 1, name: 'Biology 101', emoji: null, total: 4, due: 1, newCards: 0 },
    { id: 2, name: 'Arabic verbs', emoji: null, total: 9, due: 2, newCards: 0 },
    { id: 3, name: 'Physics', emoji: null, total: 12, due: 0, newCards: 3 },
  ],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('en', { en: laneEn, ar: laneAr }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => Promise.resolve(url.startsWith('/api/sync') ? SYNC : DECKS),
  apiSend: () => Promise.resolve({ ok: true }),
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

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('#2363 the export header prints its count once', () => {
  it('reads "3 decks", not "3 3 decks"', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <BackupPage />
      </QueryClientProvider>,
    )

    // The ICU plural alone is the count: "3 decks". Before the fix the same node read "3 3 decks",
    // because the animated span printed the number a second time.
    await screen.findByText('Export decks')
    // The header row: the title and the count sit in one flex row, so its text is the whole header.
    const title = await screen.findByText('Export decks')
    const row = title.parentElement as HTMLElement
    await waitFor(() => expect(row.textContent).toBe('Export decks3 decks'))
    expect(row.textContent).not.toContain('3 3')
    expect(await screen.findByText('3 decks')).toBeTruthy()
    expect(screen.queryByText('3 3 decks')).toBeNull()
  })

})
