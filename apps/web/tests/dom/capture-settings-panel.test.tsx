/**
 * Settings → Capture: destinations and diagnostics (spec 17.07 CST-002, 17.06 CAP-010).
 *
 * The page and the share sheet read one preference record, so the test checks both ends: a pin
 * made on the page is what `pickerDestinations` (the share sheet's chip source) puts first, a
 * forgotten destination leaves the picker but stays findable, and a rename changes the label and
 * not the deck title. Diagnostics show kind, size and result and never the captured text.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) =>
      path.includes('/capture/mail/')
        ? Promise.resolve(MAIL)
        : Promise.resolve({
            decks: [
              { id: 1, name: 'Biology' },
              { id: 2, name: 'Chemistry' },
              { id: 3, name: 'Physics' },
            ],
          }),
  }
})

;(globalThis as unknown as { React: typeof React }).React = React

import { ar as mergedAr } from '@learning-hub/core/i18n/catalogs/ar'
import { en as mergedEn } from '@learning-hub/core/i18n/catalogs/en'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-settings.ar'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-settings'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { CaptureSettingsPanel } from '@/components/capture/CaptureSettingsPanel'
import { pickerDestinations, readDestinationPrefs } from '@/lib/capture-destination-store'

// The panel's words come from the cap-settings lane (CAP-30). The section lead registers it in the
// catalog index; a test registers it the same way the suite registers the Arabic catalog.
registerCatalog('en', { ...mergedEn, ...laneEn })
registerCatalog('ar', { ...mergedAr, ...laneAr })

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

const DECKS = [
  { id: 1, name: 'Biology' },
  { id: 2, name: 'Chemistry' },
  { id: 3, name: 'Physics' },
]

describe('settings → capture', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('a pin on the page puts that deck first in the share sheet picker', async () => {
    render(<CaptureSettingsPanel />)
    await screen.findByLabelText('Label for Physics')
    expect(pickerDestinations(DECKS, readDestinationPrefs()).map((d) => d.id)).toEqual([
      '1',
      '2',
      '3',
    ])
    const pins = screen.getAllByText('Pin')
    fireEvent.click(pins[2]!)
    await waitFor(() =>
      expect(pickerDestinations(DECKS, readDestinationPrefs()).map((d) => d.id)).toEqual([
        '3',
        '1',
        '2',
      ]),
    )
  })

  it('forgetting asks once, deletes nothing, drops it from the picker and keeps it findable', async () => {
    render(<CaptureSettingsPanel />)
    await screen.findByLabelText('Label for Chemistry')
    fireEvent.click(screen.getAllByText('Forget')[1]!)
    expect(screen.getByText('This forgets the destination. Nothing is deleted.')).toBeTruthy()
    // The confirm button takes the place of the row's own Forget button.
    fireEvent.click(screen.getAllByText('Forget')[1]!)
    await waitFor(() =>
      expect(pickerDestinations(DECKS, readDestinationPrefs()).map((d) => d.id)).toEqual([
        '1',
        '3',
      ]),
    )
    fireEvent.change(screen.getByLabelText('Find a destination'), { target: { value: 'chem' } })
    expect(await screen.findByText('Remember again')).toBeTruthy()
  })

  it('a rename changes the label in the picker and not the deck title', async () => {
    render(<CaptureSettingsPanel />)
    const input = await screen.findByLabelText('Label for Biology')
    fireEvent.change(input, { target: { value: 'Bio notes' } })
    fireEvent.blur(input)
    await waitFor(() =>
      expect(pickerDestinations(DECKS, readDestinationPrefs())[0]).toEqual({
        id: '1',
        name: 'Bio notes',
      }),
    )
    expect(DECKS[0]!.name).toBe('Biology')
  })

  it('diagnostics list kind, size and result and never the content', async () => {
    window.localStorage.setItem(
      'lh.capture.outbox.v1',
      JSON.stringify([
        {
          clientId: 'a',
          accountId: 'local',
          path: '/api/hud/capture',
          body: { text: 'my private note' },
          queuedAt: 1,
          tries: 5,
          state: 'failed',
        },
      ]),
    )
    render(<CaptureSettingsPanel />)
    expect(await screen.findByText(/\/api\/hud\/capture, \d+ bytes, failed after 5/)).toBeTruthy()
    expect(document.body.textContent).not.toContain('my private note')
  })
})
