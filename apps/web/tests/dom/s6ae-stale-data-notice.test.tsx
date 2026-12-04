/**
 * The stale-data notice (ODN-008, S6-AE): one sentence, written once, with the age as a plural
 * catalog key so the Arabic forms follow the count. It renders only for a stale state — a fresh or
 * failed read shows nothing here.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as wiringEn } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { ar as wiringAr } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE.ar'

// The lane is registered by a shared edit; until then the tests read the lane files directly.
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) =>
    createTranslator(locale ?? 'en', { en: wiringEn, ar: wiringAr }),
}))

import { StaleDataNotice } from '../../src/components/ui/stale-data-notice'
import { cacheAgeParts, type CachedReadState } from '../../src/lib/offline-reads'

function stale(ageMs: number): CachedReadState<string[]> {
  return { status: 'stale', data: ['a'], ageMs, ageLabel: '', error: new Error('down') }
}

afterEach(() => cleanup())

describe('cacheAgeParts', () => {
  it('splits the age into the unit the plural key needs', () => {
    expect(cacheAgeParts(5_000)).toEqual({ unit: 'moments', n: 0 })
    expect(cacheAgeParts(3 * 60_000)).toEqual({ unit: 'minutes', n: 3 })
    expect(cacheAgeParts(5 * 3_600_000)).toEqual({ unit: 'hours', n: 5 })
    expect(cacheAgeParts(2 * 24 * 3_600_000)).toEqual({ unit: 'days', n: 2 })
  })
})

describe('StaleDataNotice', () => {
  it('says how old the shown answer is and that the server was not reached', () => {
    render(<StaleDataNotice state={stale(2 * 60_000)} locale="en" />)
    const notice = screen.getByRole('status')
    expect(notice.textContent).toBe(
      'Showing what we had from 2 minutes ago. The server could not be reached.',
    )
  })

  it('uses the one-form for a single minute and the moments phrase under one', () => {
    render(<StaleDataNotice state={stale(60_000)} locale="en" />)
    expect(screen.getByRole('status').textContent).toContain('1 minute ago')
    cleanup()
    render(<StaleDataNotice state={stale(5_000)} locale="en" />)
    expect(screen.getByRole('status').textContent).toContain('moments ago')
  })

  it('reads in Arabic with the two-form of the count', () => {
    render(<StaleDataNotice state={stale(2 * 60_000)} locale="ar" />)
    const notice = screen.getByRole('status')
    expect(notice.textContent).toContain('منذ دقيقتين')
    expect(notice.textContent).toContain('تعذّر الوصول إلى الخادم')
  })

  it('renders nothing for a fresh, loading or failed state', () => {
    const { container } = render(<StaleDataNotice state={{ status: 'loading' }} locale="en" />)
    expect(container.firstChild).toBeNull()
    cleanup()
    const fresh = render(<StaleDataNotice state={{ status: 'fresh', data: ['a'] }} locale="en" />)
    expect(fresh.container.firstChild).toBeNull()
    cleanup()
    const failed = render(
      <StaleDataNotice state={{ status: 'failed', error: new Error('x') }} locale="en" />,
    )
    expect(failed.container.firstChild).toBeNull()
  })
})
