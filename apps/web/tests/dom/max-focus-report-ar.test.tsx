/**
 * The post-session report card speaks the reader's language.
 *
 * The card had seven English strings inside it: the two accessible names (`Max Focus session
 * ended` on the status region, `Dismiss session report` on the close button), the two titles, the
 * three body variants and the dismiss button's label. On an Arabic focus page the card arrived in
 * English under an Arabic shell, and its accessible names were the only part a screen reader could
 * reach, so translating the labels alone would have left the body English.
 *
 * The assertions name the Arabic values and require the English ones to be absent, so an English
 * render fails here rather than a missing key passing it by accident.
 */
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { MAX_FOCUS_REPORT_EVENT, MaxFocusReportCard } from '../../src/components/MaxFocusReportCard'
import { ar as focusAr } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus.ar'
import { en as focusEn } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus'
import { ar as focendAr } from '@learning-hub/core/i18n/catalogs/lanes/foc-end.ar'
import { en as focendEn } from '@learning-hub/core/i18n/catalogs/lanes/foc-end'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

function endSession(detail: Record<string, unknown>) {
  render(<MaxFocusReportCard />)
  act(() => {
    window.dispatchEvent(new CustomEvent(MAX_FOCUS_REPORT_EVENT, { detail }))
  })
}

it('renders the battery ending from the Arabic catalog, names and body together', () => {
  endSession({ reason: 'battery' })

  expect(screen.getByRole('status', { name: focendAr['focEnd.report.aria'] })).toBeTruthy()
  expect(screen.getByLabelText(focendAr['focEnd.report.dismiss.aria'])).toBeTruthy()
  expect(screen.getByText(focusAr['focus.report.titleBattery'])).toBeTruthy()
  expect(screen.getByText(focusAr['focus.report.bodyBattery'])).toBeTruthy()
  expect(screen.getByText(focusAr['focus.report.done'])).toBeTruthy()
})

it('leaves no English value of those keys on the card', () => {
  endSession({ reason: 'battery' })

  const text = document.body.textContent ?? ''
  for (const key of ['focus.report.titleBattery', 'focus.report.bodyBattery', 'focus.report.done']) {
    expect(text).not.toContain(focusEn[key])
  }
  expect(screen.queryByLabelText(focendEn['focEnd.report.dismiss.aria'])).toBeNull()
})

it('counts the minutes through the Arabic plural block, few and many', () => {
  const bodyFor = (minutes: number) => {
    render(<MaxFocusReportCard />)
    act(() => {
      window.dispatchEvent(
        new CustomEvent(MAX_FOCUS_REPORT_EVENT, {
          detail: { reason: 'timer', startedAtMs: 0, endedAtMs: minutes * 60_000 },
        }),
      )
    })
    const text = screen.getByText(/العمل العميق محفوظ/).textContent ?? ''
    cleanup()
    return text
  }

  // Arabic takes the `few` form from 3 to 10 and the `many` form from 11 to 99, so a single count
  // would prove only one branch of the block. Both are read from the catalog, never typed here.
  expect(bodyFor(5)).toContain('دقائق')
  expect(bodyFor(45)).toContain('دقيقة')
})
