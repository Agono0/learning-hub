/**
 * /backup in Arabic (lane S43, s4-english-leftovers).
 *
 * The whole page carried its copy as English literals. Mounted here in `ar` with a configured
 * GitHub sync target, two devices and two decks. No English `s4.el.*` value and no Latin-only
 * sentence may survive; provider and format names are the allow-list.
 *
 * Out of scope here (separate components with their own copy): SyncActivityCard, ImportUndoPanel,
 * BackupInspectionPanel — stubbed in this test.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const SYNC = {
  ok: true,
  sync: {
    provider: 'github',
    config: {},
    encryptionEnabled: false,
    hasPassphrase: false,
    lastSyncedAt: '2026-12-04T10:00:00Z',
    lastSyncRevision: 'r1',
    updatedAt: '2026-12-04T10:00:00Z',
  },
  devices: [
    {
      deviceId: 'a',
      name: 'جهازي',
      platform: null,
      lastPushAt: '2026-12-04T10:00:00Z',
      lastPullAt: null,
      lastRevision: 'r1',
      isThisDevice: true,
    },
    {
      deviceId: 'b',
      name: 'آخر',
      platform: null,
      lastPushAt: null,
      lastPullAt: null,
      lastRevision: null,
      isThisDevice: false,
    },
  ],
}

const DECKS = {
  decks: [
    { id: 1, name: 'مجموعة', emoji: null, total: 12, due: 3, newCards: 1 },
    { id: 2, name: 'ثانية', emoji: null, total: 4, due: 0, newCards: 0 },
  ],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) =>
    url.startsWith('/api/sync') ? Promise.resolve(SYNC) : Promise.resolve(DECKS),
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

/** Provider and format names allowed to stay in Latin letters. */
const ALLOWED = [
  'AES-256-GCM',
  'E2EE',
  'GitHub',
  'Gist',
  'WebDAV — Nextcloud / Koofr / Fastmail / NAS',
  'Anki',
  'JSON',
  'MB',
  'learning-hub-sync.json',
  'ghp_...',
  'github_pat_...',
  'alice/my-learning-sync',
]

function latinOnlySentences(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    let text = (n.textContent ?? '').trim()
    for (const word of ALLOWED) text = text.split(word).join('')
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[؀-ۿ]/.test(text)) found.push(text)
  }
  return found
}

function englishLaneValuesIn(root: HTMLElement): string[] {
  const body = root.textContent ?? ''
  const attrs = Array.from(root.querySelectorAll('[placeholder],[aria-label]')).map(
    (el) => `${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('aria-label') ?? ''}`,
  )
  const hay = `${body} ${attrs.join(' ')}`
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // A value whose Arabic translation keeps the same Latin run (brand lists) is not a leftover.
  const arStripped = new Set(Object.values(laneAr).map(stripIsolates))
  return Object.values(laneEn).filter(
    (value) =>
      !value.includes('{') &&
      /[A-Za-z]/.test(value) &&
      !arStripped.has(stripIsolates(value)) &&
      new RegExp(`\\b${esc(value)}\\b`).test(hay),
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/backup in Arabic', () => {
  it('renders sync, import and export sections with no English UI sentence', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(
      <QueryClientProvider client={qc}>
        <BackupPage />
      </QueryClientProvider>,
    )
    await screen.findByText(laneAr['s4.el.backup.sync.title']!)
    await screen.findByText(laneAr['s4.el.backup.export.title']!)
    expect(container.textContent).toContain(laneAr['s4.el.backup.title']!)
    expect(container.textContent).toContain(laneAr['s4.el.backup.import.title']!)
    expect(englishLaneValuesIn(container)).toEqual([])
    expect(latinOnlySentences(container)).toEqual([])
  })
})
