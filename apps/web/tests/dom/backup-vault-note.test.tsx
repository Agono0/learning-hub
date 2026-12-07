/**
 * #2383: /backup returns the database tables, and the private vault is not one of them — it lives in
 * this browser's site data. The page said nothing about that, so a person could download a "backup",
 * clear site data, and find the vault gone with no warning anywhere on the screen.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

const SYNC = {
  ok: true,
  sync: {
    provider: 'none',
    config: {},
    encryptionEnabled: false,
    hasPassphrase: false,
    lastSyncedAt: null,
    lastSyncRevision: null,
    updatedAt: '2026-12-04T10:00:00Z',
  },
  devices: [],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('en', { en: laneEn, ar: laneAr }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => Promise.resolve(url.startsWith('/api/sync') ? SYNC : { decks: [] }),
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

describe('#2383 the backup page says the vault is not in the file', () => {
  it('names the vault beside the download, and where its own copy comes from', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <BackupPage />
      </QueryClientProvider>,
    )

    expect(await screen.findByText(laneEn['s4.el.backup.vault.note']!)).toBeTruthy()
  })
})
