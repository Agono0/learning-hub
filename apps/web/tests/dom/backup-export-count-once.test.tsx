/**
 * The /backup export panel header draws its deck count once.
 *
 * It was fixed once already (#2363, #5249) by printing the count only through the counted message.
 * The header then drew the number twice: the count-up span printed it, and the message after it
 * carried `#` as well, so three decks read "3 3 decks". A diff of either line looks right, so this
 * test reads the rendered header.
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
  decks: [
    { id: 1, name: 'Biology', emoji: null, total: 10, due: 0, newCards: 0 },
    { id: 2, name: 'Chemistry', emoji: null, total: 10, due: 0, newCards: 0 },
    { id: 3, name: 'History', emoji: null, total: 10, due: 0, newCards: 0 },
  ],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('en', { en: laneEn, ar: laneAr }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => Promise.resolve(url.startsWith('/api/sync') ? SYNC : DECKS),
  apiSend: () => Promise.resolve({ ok: true, sync: SYNC.sync }),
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
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <BackupPage />
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('/backup, the export panel header', () => {
  it('prints the deck count once, not beside the counted message', async () => {
    mount()
    // The panel is the anchor: the header's action is drawn in the panel's own header row.
    const title = await screen.findByText(laneEn['s4.el.backup.export.title'])
    const panel = title.closest('.panel') as HTMLElement
    // The action is drawn only once the deck read lands, so the header is read after it.
    await waitFor(() => expect(panel.textContent?.replace(/\s+/g, ' ').trim()).toContain('3 decks'))
    expect(panel.textContent?.replace(/\s+/g, ' ').trim()).not.toMatch(/3\s+3/)
  })
})
