/**
 * #6445 class 1 on /backup: the server's English refusal must not beat the translated one.
 *
 * Before this change the restore mutation's `onError` threw the server's answer away and painted the
 * classified recovery line ("could not do that; check your connection"), and the three
 * `data.error ?? t(...)` sites painted the server's English sentence verbatim when it had one. A
 * wrong passphrase is the case a person most needs named: they can fix it by typing the right one.
 *
 * The assertion below fails on the old tree - the Arabic sentence for a refused passphrase is not
 * rendered there - and the second one pins the other half: the server's English never appears.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

/** The sentence the route used to forward from the crypto layer. It must never reach the page. */
const SERVER_ENGLISH = 'Decryption failed — wrong passphrase or corrupted sync payload'

/** A clean inspection: nothing unavailable, digests verified, so the page allows the restore. */
const READY = {
  version: 1,
  exportedAt: '2026-12-01T00:00:00.000Z',
  incomingRows: 0,
  tables: [],
  omittedLocalTables: [],
  unavailableTables: [],
  integrity: { status: 'verified', checked: 0, mismatched: [] },
}

const SYNC = {
  ok: true,
  sync: {
    provider: 'none',
    config: {},
    encryptionEnabled: false,
    hasPassphrase: false,
    lastSyncedAt: null,
    lastSyncRevision: null,
    updatedAt: null,
  },
  devices: [],
}

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) =>
    url.startsWith('/api/sync') ? Promise.resolve(SYNC) : Promise.resolve({ decks: [] }),
  apiSend: (url: string) => {
    if (url.includes('action=inspect')) return Promise.resolve({ ok: true, inspection: READY })
    if (url.startsWith('/api/backup')) {
      return Promise.reject(
        Object.assign(new Error(SERVER_ENGLISH), {
          name: 'HubApiError',
          status: 400,
          code: 'backup_decrypt_failed',
        }),
      )
    }
    return Promise.resolve({ ok: true })
  },
  apiDownload: () => Promise.resolve(),
}))
vi.mock('@/lib/device', () => ({ getDeviceIdentity: () => ({ deviceId: 'a' }) }))
vi.mock('@/lib/useGsapCountUp', () => ({ useGsapCountUp: () => null }))
vi.mock('@/motion', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  MotionSurface: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
// Radix's dialog animates through motion, and unmounting one mid-animation leaves an unhandled
// AbortError in happy-dom. The dialog's own behaviour is not what this test is about - the page's
// refusal wording is - so it renders as a plain container with the same structure.
vi.mock('@/components/ui/alert-dialog', () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  return {
    AlertDialog: ({ open, children }: { open?: boolean; children?: React.ReactNode }) =>
      open ? <div role="dialog">{children}</div> : null,
    AlertDialogContent: Pass,
    AlertDialogHeader: Pass,
    AlertDialogTitle: Pass,
    AlertDialogDescription: Pass,
    AlertDialogCancel: ({
      children,
      onClick,
      disabled,
    }: {
      children?: React.ReactNode
      onClick?: () => void
      disabled?: boolean
    }) => (
      <button type="button" onClick={onClick} disabled={disabled}>
        {children}
      </button>
    ),
  }
})
vi.mock('@/components/backup/SyncActivityCard', () => ({ SyncActivityCard: () => null }))
vi.mock('@/components/backup/ImportUndoPanel', () => ({ ImportUndoPanel: () => null }))
vi.mock('@/components/ImportPreview', () => ({ ImportPreview: () => null }))
// The panel is the page's own seam for the restore: it receives the page's inspection state and the
// page's two handlers, so the test drives the real mutation through the real guard instead of
// pretending to be the panel's copy.
vi.mock('@/components/backup/BackupInspectionPanel', () => ({
  BackupInspectionPanel: ({
    state,
    onInspect,
    onRestore,
  }: {
    state: { status: string }
    onInspect: () => void
    onRestore: (mode: 'merge' | 'replace') => void
  }) => (
    <div>
      <button type="button" onClick={onInspect}>
        inspect-now
      </button>
      {state.status === 'ready' ? (
        <button type="button" onClick={() => onRestore('replace')}>
          restore-now
        </button>
      ) : null}
    </div>
  ),
}))

import BackupPage from '../../app/backup/page'

afterEach(cleanup)

function mount() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={qc}>
      <BackupPage />
    </QueryClientProvider>,
  )
}

const plain = (s: string) => stripIsolates(s)

describe('/backup in Arabic, a refused restore', () => {
  it('says the passphrase did not unlock the backup, in Arabic, and never the server sentence', async () => {
    mount()

    const input = document.querySelector<HTMLInputElement>(
      'input[type="file"][accept=".json,application/json"]',
    )
    expect(input).not.toBeNull()
    const file = new File(
      [JSON.stringify({ version: 1, exportedAt: '2026-12-01T00:00:00.000Z', tables: {} })],
      'backup.json',
      { type: 'application/json' },
    )
    fireEvent.change(input!, { target: { files: [file] } })

    fireEvent.click(await screen.findByText('inspect-now'))
    // The button only exists once the page holds a ready inspection, so finding it proves the
    // re-render that makes the restore legal has happened.
    const go = await screen.findByText('restore-now')
    fireEvent.click(go)

    await waitFor(() => {
      expect(plain(document.body.textContent ?? '')).toContain(
        plain(laneAr['s4.el.backup.restore.wrongPassphrase']),
      )
    })
    expect(document.body.textContent ?? '').not.toContain(SERVER_ENGLISH)
  })
})
