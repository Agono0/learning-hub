/**
 * The voice capture panel in Arabic, mounted for real.
 *
 * capture-i18n-ar.test.tsx replaces SelectionCapturePanel (and the other four panels) with
 * `() => null`, so it cannot see their text. This test mounts the panel itself in `ar`, asserts
 * the title, buttons, clock and transcription block, turns cloud transcription on to reach the
 * provider field, and presses Record to reach the microphone question. The English the panel used
 * to print is listed and asserted gone. Proven in jsdom, not in a browser.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))

import { VoiceCapturePanel } from '@/components/capture/VoiceCapturePanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = (key: string) => laneAr[`capture.i18n.voice.${key}`]!

/**
 * The English this panel used to print: its own keys read from the catalog, plus the sentences it
 * built from the cap step.
 */
const OLD_ENGLISH = [
  'Add 30 minutes',
  'Remove 30',
  'Eighty percent of the monthly transcription cap is used',
  'No other feature needs a provider',
].concat(
  ['title', 'allowCloud', 'transcriptionTitle', 'capOff', 'playback', 'noOnDevice'].map(
    (key) => laneEn[`capture.i18n.voice.${key}`]!,
  ),
)

afterEach(cleanup)

describe('VoiceCapturePanel in Arabic', () => {
  it('prints its title, buttons and transcription block in Arabic', () => {
    const { container } = render(<VoiceCapturePanel />)
    const text = stripIsolates(container.textContent)
    for (const key of [
      'title',
      'record',
      'stop',
      'transcriptionTitle',
      'allowCloud',
      'capOff',
      'addMinutes',
      'removeMinutes',
    ]) {
      expect(text, key).toContain(
        ar(key).replace(
          '{count, plural, zero {لا دقائق} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
          '30 دقيقة',
        ),
      )
    }
    for (const english of OLD_ENGLISH) expect(text, english).not.toContain(english)
  })

  it('shows the provider field and its Arabic label when cloud transcription is on', () => {
    const { container } = render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByLabelText(ar('allowCloud')))
    const text = stripIsolates(container.textContent)
    expect(text).toContain(ar('providerLabel'))
    expect(text).toContain(ar('goesCloud').split('{provider}')[0])
    for (const english of OLD_ENGLISH) expect(text, english).not.toContain(english)
  })

  it('asks its own microphone question in Arabic before anything opens', () => {
    const { container } = render(<VoiceCapturePanel />)
    fireEvent.click(screen.getByText(ar('record')))
    const text = stripIsolates(container.textContent)
    expect(screen.getByTestId('microphone-consent')).toBeTruthy()
    expect(text).toContain(ar('title'))
  })

  it('has the Arabic for every voice key, and no key keeps its English value', () => {
    const keys = Object.keys(laneEn).filter((k) => k.startsWith('capture.i18n.voice.'))
    expect(keys.length).toBeGreaterThan(40)
    for (const key of keys) {
      expect(laneAr[key], key).toBeTruthy()
      expect(laneAr[key], key).not.toBe(laneEn[key])
    }
  })
})
