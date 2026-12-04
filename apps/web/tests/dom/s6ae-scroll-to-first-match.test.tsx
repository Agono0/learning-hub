/**
 * Opening a search result lands on the match (QRY-005 rule 9; S6-AE, owner decision at 20:50 on
 * 4 Dec to wire the finished panels). The shell mounts ScrollToFirstMatch: the first matching word
 * on the page is marked and focused, and a page without the match says so in the reader's language.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { en as wiringEn } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { ar as wiringAr } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE.ar'

let pathname = '/notes'
let locale = 'en'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    t: (key: string) => (locale === 'ar' ? wiringAr : wiringEn)[key] ?? key,
  }),
}))

import { ScrollToFirstMatch } from '@/components/ScrollToFirstMatch'

function setQuery(q: string) {
  window.history.replaceState({}, '', `/notes?q=${encodeURIComponent(q)}`)
}

beforeEach(() => {
  vi.useFakeTimers()
  Element.prototype.scrollIntoView = vi.fn()
  pathname = '/notes'
  locale = 'en'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ScrollToFirstMatch in the shell', () => {
  it('marks the first match and moves focus to it', async () => {
    setQuery('gamma')
    render(
      <>
        <main>
          <p>alpha beta gamma delta</p>
        </main>
        <ScrollToFirstMatch />
      </>,
    )
    await act(async () => {
      vi.advanceTimersByTime(200)
    })
    const mark = document.querySelector('main mark')
    expect(mark?.textContent).toBe('gamma')
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('does not scroll smoothly for a reader who asked for reduced motion', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    setQuery('gamma')
    render(
      <>
        <main>
          <p>alpha gamma</p>
        </main>
        <ScrollToFirstMatch />
      </>,
    )
    await act(async () => {
      vi.advanceTimersByTime(200)
    })
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: 'center',
      behavior: 'auto',
    })
    // @ts-expect-error restore jsdom, which has no matchMedia
    delete window.matchMedia
  })

  it('says the match is not shown when the page has no such word', async () => {
    setQuery('omega')
    render(
      <>
        <main>
          <p>alpha beta</p>
        </main>
        <ScrollToFirstMatch />
      </>,
    )
    await act(async () => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByRole('status').textContent).toBe('Match not shown on this page')
  })

  it('says it in Arabic when the interface is Arabic', async () => {
    locale = 'ar'
    setQuery('omega')
    render(
      <>
        <main>
          <p>alpha</p>
        </main>
        <ScrollToFirstMatch />
      </>,
    )
    await act(async () => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByRole('status').textContent).toBe(wiringAr['qry.scrollToMatch.notShown'])
  })

  it('leaves the search page to mark its own results', async () => {
    pathname = '/search'
    setQuery('alpha')
    render(
      <>
        <main>
          <p>alpha</p>
        </main>
        <ScrollToFirstMatch />
      </>,
    )
    await act(async () => {
      vi.advanceTimersByTime(200)
    })
    expect(document.querySelector('main mark')).toBeNull()
  })
})
