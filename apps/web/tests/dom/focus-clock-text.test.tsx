/**
 * The focus clock through the DOM (AMB-3005, spec 08 file 30).
 *
 * `packages/core/tests/focus-clock-a11y.test.ts` proves the rules; this proves the session screen
 * follows them. The screen used to print `mm:ss` in a bare div, so a screen reader got two numbers
 * with no name and the app had no say in whether the seconds swept or stepped.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { FocusClock } from '@/components/focus/FocusClock'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

afterEach(cleanup)

describe('the clock reads as text', () => {
  it('renders the remaining time with a name and no live region', () => {
    const { container } = render(
      <FocusClock secondsLeft={754} locale="en" textScale={1} reducedMotion={false} />,
    )
    expect(container.textContent).toContain('12:34')
    expect(container.textContent).toContain('Time remaining 12:34')
    expect(container.querySelector('[aria-live]')).toBeNull()
    expect(container.querySelector('[role="status"]')).toBeNull()
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(container.querySelector('[data-clock-live]')?.getAttribute('data-clock-live')).toBe(
      'false',
    )
  })

  it('hides the digits from assistive tech so the sentence is read once', () => {
    const { container } = render(<FocusClock secondsLeft={65} locale="en" textScale={1} />)
    const digits = container.querySelector('[aria-hidden="true"]')
    expect(digits?.textContent).toBe('01:05')
  })

  it('names the clock in the reader language', () => {
    const { container } = render(<FocusClock secondsLeft={90} locale="ar" textScale={1} />)
    // The time inside the Arabic sentence is bidi-isolated (LAN-003); the marks are invisible, so
    // the sentence is read through stripIsolates, as tests/dashboard-ar-i18n.test.ts does.
    const text = stripIsolates(container.textContent ?? '')
    expect(text).toContain('01:30')
    expect(text).toContain('الوقت المتبقي 01:30')
  })

  it('never shows a negative time', () => {
    const { container } = render(<FocusClock secondsLeft={-4} locale="en" textScale={1} />)
    expect(container.textContent).toContain('00:00')
  })
})

describe('text size', () => {
  it('follows the app text size', () => {
    const { container } = render(<FocusClock secondsLeft={60} locale="en" textScale={1.5} />)
    expect(container.querySelector('p')?.style.fontSize).toBe('1.5em')
  })

  it('stops at 200% however large the text size is', () => {
    const { container } = render(<FocusClock secondsLeft={60} locale="en" textScale={4} />)
    expect(container.querySelector('p')?.style.fontSize).toBe('2em')
  })

  it('reads the text size the appearance applier writes, not a prop of its own', () => {
    // The page passes no textScale, so the size comes from `--lh-font-scale` on the root, which is
    // what AppearanceApplier writes. Faking only the prop would leave that read unproven: a wrong
    // property name would keep every other case green.
    document.documentElement.style.setProperty('--lh-font-scale', '1.5')
    const { container } = render(<FocusClock secondsLeft={60} locale="en" />)
    expect(container.querySelector('p')?.style.fontSize).toBe('1.5em')
    document.documentElement.style.removeProperty('--lh-font-scale')
  })

  it('never shrinks below 100%', () => {
    const { container } = render(<FocusClock secondsLeft={60} locale="en" textScale={0.4} />)
    expect(container.querySelector('p')?.style.fontSize).toBe('1em')
  })
})

describe('reduced motion', () => {
  it('steps the seconds instead of sweeping them', () => {
    const { container } = render(
      <FocusClock secondsLeft={60} locale="en" textScale={1} reducedMotion />,
    )
    expect(container.querySelector('[data-clock-update]')?.getAttribute('data-clock-update')).toBe(
      'step',
    )
  })

  it('sweeps when motion is allowed', () => {
    const { container } = render(
      <FocusClock secondsLeft={60} locale="en" textScale={1} reducedMotion={false} />,
    )
    expect(container.querySelector('[data-clock-update]')?.getAttribute('data-clock-update')).toBe(
      'sweep',
    )
  })
})
