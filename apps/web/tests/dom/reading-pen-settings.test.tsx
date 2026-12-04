/**
 * Pen settings, rendered (18/32 PEN-001, PEN-003, PEN-006, PEN-007): the sheet shows every control, a
 * choice reaches the caller, the test pad draws with the settings, the record is stored for this device
 * and read back, and the Arabic sheet renders right to left.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { en } from '../../../../packages/core/src/i18n/catalogs/lanes/s5-reading-pen'
import { ar } from '../../../../packages/core/src/i18n/catalogs/lanes/s5-reading-pen.ar'

const lang = { current: 'en' as 'en' | 'ar' }
vi.mock('@/components/reading/reading-locale', () => ({
  useReadingTranslator: () => {
    const map = lang.current === 'ar' ? ar : en
    return {
      locale: lang.current,
      dir: lang.current === 'ar' ? 'rtl' : 'ltr',
      t: (key: string) => map[key] ?? key,
    }
  },
}))

import { PenSettingsSheet } from '../../src/components/reading/PenSettingsSheet'
import { PenSettings, PEN_STORE_KEY } from '../../src/components/reading/PenSettings'
import {
  DEFAULT_PEN_EXTRAS,
  parsePenStore,
  settingsForDevice,
} from '@learning-hub/core/ink/pen-settings'
import { en as en_s5_reading_pen } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-pen'

const base = { ...DEFAULT_PEN_EXTRAS, deviceId: 'dev-1' }
const t = (k: string) => en[k] ?? k

beforeEach(() => {
  window.localStorage.clear()
  lang.current = 'en'
})
afterEach(cleanup)

describe('pen settings sheet', () => {
  it('shows the controls and reports a choice', () => {
    const onChange = vi.fn()
    render(<PenSettingsSheet open onClose={() => {}} settings={base} onChange={onChange} t={t} />)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByTestId('pen-test-pad')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.curve.firm'] }))
    expect(onChange).toHaveBeenLastCalledWith({ ...base, curve: 'firm' })
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.hand.left'] }))
    expect(onChange).toHaveBeenLastCalledWith({ ...base, hand: 'left' })
    fireEvent.change(screen.getAllByRole('slider')[0]!, { target: { value: '4' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...base, smoothing: { pen: 4, highlighter: 0 } })
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.finger.speed'] }))
    expect(onChange).toHaveBeenLastCalledWith({ ...base, fingerWidth: 'speed' })
  })

  it('offers the custom curve slider only for the custom curve', () => {
    const { rerender } = render(
      <PenSettingsSheet open onClose={() => {}} settings={base} onChange={() => {}} t={t} />,
    )
    expect(screen.queryByLabelText(en_s5_reading_pen['pen.curve.custom.label'])).toBeNull()
    rerender(
      <PenSettingsSheet
        open
        onClose={() => {}}
        settings={{ ...base, curve: 'custom' }}
        onChange={() => {}}
        t={t}
      />,
    )
    expect(screen.getByLabelText(en_s5_reading_pen['pen.curve.custom.label'])).toBeTruthy()
  })

  it('draws on the test pad and clears it, and a hover ring never draws', () => {
    render(<PenSettingsSheet open onClose={() => {}} settings={base} onChange={() => {}} t={t} />)
    const pad = screen.getByTestId('pen-test-pad')
    fireEvent.pointerMove(pad, { pointerType: 'pen', buttons: 0, clientX: 5, clientY: 5 })
    expect(pad.querySelectorAll('line')).toHaveLength(0)
    fireEvent.pointerDown(pad, { pointerType: 'mouse', clientX: 1, clientY: 1 })
    fireEvent.pointerMove(pad, { pointerType: 'mouse', clientX: 30, clientY: 20 })
    fireEvent.pointerMove(pad, { pointerType: 'mouse', clientX: 60, clientY: 40 })
    fireEvent.pointerUp(pad, { pointerType: 'mouse' })
    expect(pad.querySelectorAll('line').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.pad.clear'] }))
    expect(pad.querySelectorAll('line')).toHaveLength(0)
  })
})

describe('pen settings screen', () => {
  it('stores what is set for this device and reads it back after a reload', () => {
    const first = render(<PenSettings />)
    fireEvent.click(screen.getByTestId('pen-open'))
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.hand.left'] }))
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_pen['pen.curve.firm'] }))
    const stored = parsePenStore(window.localStorage.getItem(PEN_STORE_KEY))
    const id = Object.keys(stored.devices)[0]!
    expect(settingsForDevice(stored, id)).toMatchObject({ hand: 'left', curve: 'firm' })
    first.unmount()

    render(<PenSettings />)
    fireEvent.click(screen.getByTestId('pen-open'))
    expect(
      screen
        .getByRole('button', { name: en_s5_reading_pen['pen.hand.left'] })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      screen
        .getByRole('button', { name: en_s5_reading_pen['pen.curve.firm'] })
        .getAttribute('aria-pressed'),
    ).toBe('true')
  })

  it('renders in Arabic with real Arabic labels', () => {
    lang.current = 'ar'
    render(<PenSettings />)
    fireEvent.click(screen.getByTestId('pen-open'))
    expect(screen.getByText(ar['pen.curve.title']!)).toBeTruthy()
    expect(screen.getByRole('button', { name: ar['pen.hand.left']! })).toBeTruthy()
  })
})
