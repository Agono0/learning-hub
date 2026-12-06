/**
 * #2366: the sync passphrase field and the import deck-name override had only a placeholder, so
 * neither had an accessible name: a screen reader announced "edit text" with nothing to say what
 * for. Both now carry an aria-label built from the catalog strings they already used, so no new
 * copy was added.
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
  decks: [{ id: 1, name: 'Biology 101', emoji: null, total: 4, due: 1, newCards: 0 }],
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

describe('#2366 the sync fields have accessible names', () => {
  it('names the passphrase field and the deck-name override', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <BackupPage />
      </QueryClientProvider>,
    )

    const passphrase = await screen.findByLabelText(laneEn['s4.el.backup.sync.passphrase.new']!)
    expect(passphrase.tagName).toBe('INPUT')
    expect(passphrase.getAttribute('type')).toBe('password')

    const deckName = screen.getByLabelText(laneEn['s4.el.backup.import.deckName.placeholder']!)
    expect(deckName.tagName).toBe('INPUT')
  })
})
