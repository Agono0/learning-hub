/**
 * Settings → Capture: the rows, the defaults, the audio section and the settings file (spec 17.07
 * CST-001, CST-004, CST-010, 17.05 VOX-003; CAP-30, CAP-31, CAP-32, CAP-33).
 *
 * The first test is the one the task turns on: nothing on the screen may be a raw catalog key, which
 * is what the section printed for a whole release (`destinations: 3 remembered, 1 pinned`). The rest
 * checks that each row carries a label and a consequence, that the switches and selects write the
 * device record the sender reads, that deleting audio keeps the transcript, and that an import
 * preview shows the change without writing anything.
 */
import React from 'react'
import { scanRows } from '../../src/components/capture/CaptureSettingsPanel'
import type { LanguageChoice, ScanDefaults } from '@learning-hub/core/capture/scan-defaults'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const MAIL = {
  addresses: [],
  rules: { allow: [], block: [] },
  held: [],
  heldCount: 0,
  usage: { messages: { used: 0, limit: 200 }, megabytes: { used: 0, limit: 200 } },
  abuse: { reported: false, count: 0 },
  rotation: { hours: 24 },
  aliasLimit: 10,
  senderCount: 0,
}

const importReply = {
  changes: [{ key: 'notifications', from: 'true', to: 'false' }],
  unknown: [],
  version: 2,
  migrate: false,
}

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) =>
      path.includes('/capture/mail/')
        ? Promise.resolve(MAIL)
        : Promise.resolve({ decks: [{ id: 1, name: 'Biology' }] }),
    apiSend: () => Promise.resolve(importReply),
  }
})

;(globalThis as unknown as { React: typeof React }).React = React

import { ar as mergedAr } from '@learning-hub/core/i18n/catalogs/ar'
import { en as mergedEn } from '@learning-hub/core/i18n/catalogs/en'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-settings.ar'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-settings'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { CaptureSettingsPanel } from '@/components/capture/CaptureSettingsPanel'
import { AUDIO_LEDGER_KEY } from '@/components/capture/settings/audio-ledger'
import { CAPTURE_SETTINGS_KEY, readCaptureSettings } from '@/components/capture/settings/store'

// The lane this slice adds is registered by the section lead; a test has to do it itself, the same
// way the suite registers the Arabic catalog it needs.
registerCatalog('en', { ...mergedEn, ...laneEn })
registerCatalog('ar', { ...mergedAr, ...laneAr })

const RAW_KEY = /^[a-z]+(\.[a-z]+)+$/

describe('settings → capture, the rows', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('renders no raw catalog key anywhere on the screen', async () => {
    render(<CaptureSettingsPanel />)
    await screen.findByTestId('capture-row-destinations')
    const text = document.body.textContent ?? ''
    const offenders = text
      .split(/\s+/)
      .map((token) => token.replace(/[^\w.:]/g, ''))
      .filter((token) => RAW_KEY.test(token))
    expect(offenders).toEqual([])
  })

  it('gives every row a label and a consequence line', async () => {
    render(<CaptureSettingsPanel />)
    await screen.findByTestId('capture-row-destinations')
    const rows = document.querySelectorAll('[data-testid^="capture-row-"]')
    expect(rows.length).toBeGreaterThanOrEqual(8)
    for (const entry of Array.from(rows)) {
      const label = entry.querySelector('span')?.textContent ?? ''
      const consequence = entry.querySelector('p')?.textContent ?? ''
      expect(label.trim(), entry.getAttribute('data-testid') ?? '').not.toBe('')
      expect(RAW_KEY.test(label.trim()), label).toBe(false)
      expect(consequence.trim()).not.toBe('')
    }
    // The storage row is built by the panel itself (`row('storage', ...)`), not by the settings
    // home, so its label key had no sentence in the lane and the row read
    // `capture.settings.row.storage.label` on screen (#5152).
    expect(screen.getByTestId('capture-row-storage').querySelector('span')?.textContent).toBe(
      'Storage',
    )
  })

  it('the notification switch is the preference the sender reads, and off says what that means', async () => {
    render(<CaptureSettingsPanel />)
    const toggle = await screen.findByText('Turn notifications off')
    expect(readCaptureSettings().notifications).toBe(true)
    fireEvent.click(toggle)
    await waitFor(() => expect(readCaptureSettings().notifications).toBe(false))
    await waitFor(() =>
      expect(
        screen.getByText(/queue console and the held mail list stay as the record/),
      ).toBeTruthy(),
    )
  })

  it('a surface default is stored for that surface only', async () => {
    render(<CaptureSettingsPanel />)
    const share = await screen.findByLabelText('The share sheet: Default mode')
    fireEvent.change(share, { target: { value: 'bookmark' } })
    await waitFor(() => {
      const stored = readCaptureSettings()
      expect(stored.defaults.share.mode).toBe('bookmark')
      expect(stored.defaults.extension.mode).toBe('article')
    })
  })

  it('shows the audio total, the note size and a delete that keeps the transcript', async () => {
    window.localStorage.setItem(
      AUDIO_LEDGER_KEY,
      JSON.stringify({
        entries: [
          {
            id: 'n1',
            recordedAt: Date.UTC(2026, 0, 2),
            byteSize: 2048,
            transcript: 'the transcript',
            audioHeld: true,
            inTrash: false,
          },
        ],
        summary: null,
      }),
    )
    render(<CaptureSettingsPanel />)
    expect(await screen.findByText(/across 1 item/)).toBeTruthy()
    fireEvent.click(screen.getByText('Delete audio'))
    await waitFor(() => expect(screen.getByText('Transcript only')).toBeTruthy())
    const stored = JSON.parse(window.localStorage.getItem(AUDIO_LEDGER_KEY) ?? '{}')
    expect(stored.entries[0].audioHeld).toBe(false)
    expect(stored.entries[0].transcript).toBe('the transcript')
  })

  it('previews an import and writes nothing until it is applied', async () => {
    render(<CaptureSettingsPanel />)
    await screen.findByTestId('capture-transfer-section')
    const input = screen.getByLabelText('Import capture settings') as HTMLInputElement
    const file = new File(
      [JSON.stringify({ version: 2, preferences: { notifications: 'false' } })],
      'f.json',
      {
        type: 'application/json',
      },
    )
    Object.defineProperty(input, 'files', { value: [file] })
    fireEvent.change(input)
    const preview = await screen.findByText('Show what would change')
    fireEvent.click(preview)
    // The diff is computed from the parsed file after the click. On a loaded single-CPU runner the
    // default one-second findBy budget runs out before the row paints, which is how this file failed
    // inside a 40-file chunk while passing alone; the assertion is unchanged, only the budget is.
    expect(await screen.findByText('What would change', {}, { timeout: 5000 })).toBeTruthy()
    expect(screen.getByText('notifications')).toBeTruthy()
    expect(readCaptureSettings().notifications).toBe(true)
    expect(window.localStorage.getItem(CAPTURE_SETTINGS_KEY)).toBeNull()
  })
})

describe('a scan pack row', () => {
  // The row exists so a person can install the pack for their own language, so its label has to name
  // that language. A catalog display name wins; without one the pack's own endonym is shown, written
  // the way that language writes it, rather than a bare code or one static label repeated per row.
  const defaults: ScanDefaults = {
    language: 'ar',
    order: ['ar', 'en'],
    handwriting: false,
    keepImage: false,
    keepLocked: false,
    qualityNote: null,
  }
  const missing = (code: string, endonym: string): LanguageChoice => ({
    code,
    installed: false,
    packBytes: 1_000_000,
    endonym,
  })

  it('names the language from the catalog when the catalog has it', () => {
    const t = (key: string) => (key === 'capture.camera.lang.en' ? 'English' : key)
    const rows = scanRows(defaults, t, (n) => `${n} B`, {
      ar: { code: 'ar', installed: true, packBytes: 1 },
      en: missing('en', 'English'),
    })
    const pack = rows.find((r) => r.key === 'scan-pack-en')!
    expect(pack.labelText).toBe('English')
  })

  it('falls back to the pack endonym when the catalog has no name for the language', () => {
    const t = (key: string) => key
    const rows = scanRows(defaults, t, (n) => `${n} B`, {
      ar: { code: 'ar', installed: true, packBytes: 1 },
      en: missing('en', 'English'),
    })
    const pack = rows.find((r) => r.key === 'scan-pack-en')!
    expect(pack.labelText).toBe('English')
    expect(pack.labelKey).toBe('capture.settings.row.scan-pack-en.label')
  })
})
