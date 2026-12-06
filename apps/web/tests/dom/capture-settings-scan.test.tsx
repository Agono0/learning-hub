/**
 * Settings → Capture → Scanning (CAP-17, spec 17.07 CST-006).
 *
 * The order the person sets is what is stored and what a reload reads back, handwriting turns on
 * with its quality note, the keep-image switch is locked on in handwriting mode, and a language
 * whose pack is missing shows the install offer with the pack's own size.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { LANGUAGE_PACKS } from '@learning-hub/core/capture/scan-defaults'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) =>
      Promise.resolve(
        path.includes('/capture/mail/')
          ? {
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
          : { decks: [] },
      ),
  }
})
vi.mock('@/lib/share-handoff-idb', () => ({
  shareHandoffStore: { sizeBytes: () => Promise.resolve(0) },
}))
;(globalThis as unknown as { React: typeof React }).React = React

import { CaptureSettingsPanel, scanRows } from '@/components/capture/CaptureSettingsPanel'
import { resolveScanDefaults } from '@learning-hub/core/capture/scan-defaults'

const en = createTranslator('en').t
const stored = (id: string) => JSON.parse(window.localStorage.getItem(id) ?? 'null')

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

function section() {
  return within(screen.getByTestId('capture-scan-section'))
}

describe('settings → capture → scanning', () => {
  it('stores the language order and reads it back after a reload', async () => {
    const first = render(<CaptureSettingsPanel />)
    const add = section().getByLabelText(en('capture.scan.settings.add'))
    fireEvent.change(add, { target: { value: 'en' } })
    fireEvent.click(section().getByText(en('capture.scan.settings.addAction')))
    fireEvent.change(section().getByLabelText(en('capture.scan.settings.add')), {
      target: { value: 'ar' },
    })
    fireEvent.click(section().getByText(en('capture.scan.settings.addAction')))
    expect(stored('capture.scan.languages')).toEqual(['en', 'ar'])
    // Arabic first.
    fireEvent.click(
      section().getByLabelText(
        en('capture.scan.settings.earlier', { language: en('capture.camera.lang.ar') }),
      ),
    )
    expect(stored('capture.scan.languages')).toEqual(['ar', 'en'])
    first.unmount()

    render(<CaptureSettingsPanel />)
    const items = within(await screen.findByTestId('scan-language-order')).getAllByRole('listitem')
    expect(items[0].textContent).toContain(en('capture.camera.lang.ar'))
    expect(items[1].textContent).toContain(en('capture.camera.lang.en'))
    expect(screen.getByTestId('capture-row-scan-language').textContent).toContain(
      en('capture.scan.settings.orderValue', {
        order: `${en('capture.camera.lang.ar')}, ${en('capture.camera.lang.en')}`,
      }),
    )
  })

  it('removes a language', () => {
    window.localStorage.setItem('capture.scan.languages', JSON.stringify(['ar', 'en']))
    render(<CaptureSettingsPanel />)
    fireEvent.click(
      section().getByLabelText(
        en('capture.scan.settings.remove', { language: en('capture.camera.lang.ar') }),
      ),
    )
    expect(stored('capture.scan.languages')).toEqual(['en'])
  })

  it('locks the keep-image switch on while handwriting is on', () => {
    render(<CaptureSettingsPanel />)
    const keep = section().getByLabelText(en('capture.scan.settings.keepImage'))
    // Printed: the person can turn it off, and on again.
    fireEvent.click(keep)
    expect(stored('capture.scan.keep-image')).toBe(false)
    fireEvent.click(keep)
    expect(stored('capture.scan.keep-image')).toBe(true)

    fireEvent.click(section().getByLabelText(en('capture.scan.settings.handwriting')))
    expect(stored('capture.scan.handwriting')).toBe(true)
    expect(keep.hasAttribute('disabled')).toBe(true)
    expect(keep.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(keep)
    expect(stored('capture.scan.keep-image')).toBe(true)
    expect(section().getAllByText(en('capture.scan.settings.keepLocked')).length).toBeGreaterThan(0)
    expect(
      section().getAllByText(en('capture.settings.handwritingLowerQuality')).length,
    ).toBeGreaterThan(0)
  })

  it('a stored off keep-image still reads as on in handwriting mode', () => {
    window.localStorage.setItem('capture.scan.keep-image', 'false')
    window.localStorage.setItem('capture.scan.handwriting', 'true')
    render(<CaptureSettingsPanel />)
    const keep = section().getByLabelText(en('capture.scan.settings.keepImage'))
    expect(keep.getAttribute('aria-checked')).toBe('true')
    expect(keep.hasAttribute('disabled')).toBe(true)
  })

  it('offers the install with the pack size for a language that is not installed', () => {
    const defaults = resolveScanDefaults({
      languages: ['ar', 'en'],
      handwriting: false,
      keepImage: true,
    })
    const rows = scanRows(defaults, en, (bytes) => `${bytes} B`, {
      ar: { ...LANGUAGE_PACKS.ar, installed: false, packBytes: 1_400_000 },
      en: LANGUAGE_PACKS.en,
    })
    const pack = rows.filter((entry) => entry.key.startsWith('scan-pack-'))
    expect(pack.map((entry) => entry.key)).toEqual(['scan-pack-ar'])
    expect(pack[0].value).toContain('1400000 B')
    expect(pack[0].consequence).toBe(en('capture.settings.installPack'))
  })
})
