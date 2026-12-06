/**
 * The catalogue's result count in Arabic, where `l9.catalogue.count` is an ICU plural.
 *
 * Not a crash today: the page hands the selector `data.count`. The guard is for the day the call
 * site starts passing a pre-formatted string, or the message grows a block an English render never
 * enters.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/courses/catalogue',
}))

// Keep the real module: the page reaches it transitively for `ease` and friends.
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({
    count: 3,
    rows: [],
    levels: [],
    bands: [],
    languages: [],
  })),
}))

const ar = createTranslator('ar')

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

import CataloguePage from '../../app/courses/catalogue/page'

const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

afterEach(() => cleanup())

describe('the catalogue count in Arabic', () => {
  it('writes the result count through the plural block', async () => {
    render(<CataloguePage />)
    const line = strip((await screen.findByTestId('catalogue-count')).textContent ?? '')
    expect(line).toContain(strip(ar.t('l9.catalogue.count', { count: 3 })))
  })
})
