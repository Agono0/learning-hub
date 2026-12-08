/**
 * The quick-capture daily allowance is counted against the reader's day, not the device's (#2905).
 *
 * `localDay` built the key from the device's own calendar (`getFullYear`/`getMonth`/`getDate`), and
 * that key decides whether the stored per-day capture count still applies. A reader whose calendar
 * zone is not their device's - or who sets `calendar.day-start-hour` so a night session stays on
 * yesterday - had the allowance reset at the device's midnight instead, and the warning at eighty
 * percent arrived on the wrong day. The boundary below is 12:00 UTC on 5 December, which is 02:00
 * on 6 December in Kiritimati (UTC+14): the reader's day is the 6th and the device's is the 5th.
 *
 * The assertion is the warning line itself, because the count only matters through what it shows.
 */
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createAppTranslator } from '@/lib/app-translator'
import { en as c1En } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, apiGet: () => Promise.resolve({}), apiSend: () => Promise.resolve({}) }
})

import { QuickCapturePanel } from '../../src/components/capture/QuickCapturePanel'

/** The eighty-percent mark of the 2,000-a-day allowance (`DAILY_WARNING_AT`). */
const AT_THE_WARNING = 1600

/** The translator wraps a filled value in U+2068/U+2069, so both sides are compared without them. */
const strip = (v: string) => v.replace(/[\u2066-\u2069]/g, '')

const expectedWarning = strip(
  createAppTranslator('en', '', { catalogs: { en: c1En } }).t('capture.quick.warn', {
    // The call site hands the template a formatted percentage, not a bare number (#6951).
    percent: '80%',
  }),
)

function seedDay(day: string): void {
  window.localStorage.setItem('lh.capture.day.v1', JSON.stringify({ day, count: AT_THE_WARNING }))
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.localStorage.clear()
})

describe("the day the capture allowance is counted against", () => {
  it("keeps the reader's count when the device is still on the day before", () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('Pacific/Kiritimati'))
    seedDay('2026-12-06')

    render(<QuickCapturePanel />)

    expect(strip(document.body.textContent ?? '')).toContain(expectedWarning)
  })

  it('keeps it when the reader and the device agree', () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))
    seedDay('2026-12-05')

    render(<QuickCapturePanel />)

    expect(strip(document.body.textContent ?? '')).toContain(expectedWarning)
  })

  it('drops a count left on a day the reader has left behind', () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('Pacific/Kiritimati'))
    seedDay('2026-12-05')

    render(<QuickCapturePanel />)

    expect(strip(document.body.textContent ?? '')).not.toContain(expectedWarning)
  })
})
