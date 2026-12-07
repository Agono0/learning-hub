/**
 * The first reading experience, rendered (18/49 WLC-001 to WLC-007): the sample with each annotation,
 * a hint that shows once, the three ways to add a first file and the error for a wrong one, the
 * accessibility screen and its skip, the tour and its replay, and the Arabic page.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '../../../../packages/core/src/i18n/catalogs/lanes/s5-reading-welcome'
import { ar } from '../../../../packages/core/src/i18n/catalogs/lanes/s5-reading-welcome.ar'

const lang = { current: 'en' as 'en' | 'ar' }
vi.mock('@/components/reading/reading-locale', () => ({
  useReadingTranslator: () => {
    const map = lang.current === 'ar' ? ar : en
    return {
      locale: lang.current,
      dir: lang.current === 'ar' ? 'rtl' : 'ltr',
      t: (key: string, p?: Record<string, string | number>) =>
        (map[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(p?.[k] ?? '')),
    }
  },
}))
const { upload, send, get } = vi.hoisted(() => ({
  get: vi.fn(async () => ({ sources: [] as unknown[] })),
  upload: vi.fn(async () => ({ ok: true })),
  send: vi.fn(async () => ({ ok: true })),
}))
vi.mock('@/lib/transport', () => ({ apiUpload: upload, apiSend: send, apiGet: get }))

import { ReadingWelcome } from '../../src/components/reading/ReadingWelcome'
import { ReadingEmptyState } from '../../src/components/reading/ReadingEmptyState'
import { FIRST_READ_KEY, parseFirstRead } from '@learning-hub/core/firstread/state'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_s5_reading_welcome } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-welcome'
import { expectArabicFailure } from '../support/arabic-failure'
import { primeLocale } from '../support/render-in-locale'

function page() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <ReadingWelcome />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  lang.current = 'en'
  upload.mockClear()
  send.mockClear()
})
afterEach(cleanup)

describe('welcome page', () => {
  it('shows the sample with one of each annotation, in English', () => {
    page()
    const sample = screen.getByTestId('welcome-sample')
    for (const type of ['highlight', 'note', 'bookmark', 'ink']) {
      expect(sample.querySelector(`[data-annotation="${type}"]`)).toBeTruthy()
    }
    expect(within(sample).getByText(/A short sample/)).toBeTruthy()
  })

  it('shows the library empty state with one action when there is nothing yet', async () => {
    page()
    expect(await screen.findByTestId('empty-library')).toBeTruthy()
  })

  it('shows a hint once: dismiss hides it for good, and never-again hides them all', () => {
    page()
    expect(screen.getByTestId('hint-select')).toBeTruthy()
    fireEvent.click(
      within(screen.getByTestId('hint-select')).getByRole('button', {
        name: en_legacy['focus.interrupt.ok'],
      }),
    )
    expect(screen.queryByTestId('hint-select')).toBeNull()
    expect(parseFirstRead(window.localStorage.getItem(FIRST_READ_KEY)).hints.dismissed).toEqual([
      'select',
    ])
    fireEvent.click(
      within(screen.getByTestId('hint-note')).getByRole('button', {
        name: en_s5_reading_welcome['wlc.hint.never'],
      }),
    )
    expect(screen.queryByTestId('hint-note')).toBeNull()
    expect(screen.queryByTestId('hint-ink')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.hint.reset'] }))
    expect(screen.getByTestId('hint-select')).toBeTruthy()
  })

  it('has three ways in, explains a wrong file and sends a right one', async () => {
    page()
    const open = screen.getByTestId('welcome-open')
    expect(
      within(open).getByRole('button', { name: en_s5_reading_welcome['wlc.open.picker'] }),
    ).toBeTruthy()
    expect(
      within(open)
        .getByRole('link', { name: en_s5_reading_welcome['wlc.open.share'] })
        .getAttribute('href'),
    ).toBe('/capture/share')
    expect(
      within(open).getByRole('button', { name: en_s5_reading_welcome['wlc.open.capture'] }),
    ).toBeTruthy()
    const input = open.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'clip.mp4')] } })
    expect((await screen.findByRole('alert')).textContent).toContain('does not work here')
    expect(upload).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { files: [new File(['hello'], 'notes.txt')] } })
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1))
    expect(await screen.findByText(/Added to your library/)).toBeTruthy()
  })

  it('adds a link, and refuses text that is not a web address', async () => {
    page()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.open.capture'] }))
    const box = screen.getByLabelText(en_s5_reading_welcome['wlc.open.linkLabel'])
    fireEvent.change(box, { target: { value: 'javascript:x' } })
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.open.linkAdd'] }))
    expect((await screen.findByRole('alert')).textContent).toContain('not a web address')
    fireEvent.change(box, { target: { value: 'https://example.org/a' } })
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.open.linkAdd'] }))
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
  })

  it('stores an accessibility choice, and skip keeps the defaults', () => {
    page()
    const a11y = screen.getByTestId('welcome-a11y')
    fireEvent.click(
      within(a11y).getByRole('button', { name: en_legacy['settings.audio.recordingQuality.high'] }),
    )
    fireEvent.click(within(a11y).getByRole('button', { name: '130%' }))
    expect(parseFirstRead(window.localStorage.getItem(FIRST_READ_KEY)).a11y).toMatchObject({
      contrast: 'high',
      textScale: 1.3,
      seen: true,
    })
    fireEvent.click(
      within(a11y).getByRole('button', { name: en_s5_reading_welcome['wlc.a11y.skip'] }),
    )
    expect(parseFirstRead(window.localStorage.getItem(FIRST_READ_KEY)).a11y).toMatchObject({
      contrast: 'normal',
      textScale: 1,
      seen: true,
    })
  })

  it('runs the tour with the keyboard, skips it, and replays it', () => {
    page()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.tour.start'] }))
    const tour = screen.getByTestId('reading-tour')
    expect(tour.textContent).toContain('Step 1 of 6')
    fireEvent.keyDown(tour, { key: 'ArrowRight' })
    expect(screen.getByTestId('reading-tour').textContent).toContain('Step 2 of 6')
    fireEvent.keyDown(screen.getByTestId('reading-tour'), { key: 'Escape' })
    expect(screen.queryByTestId('reading-tour')).toBeNull()
    expect(parseFirstRead(window.localStorage.getItem(FIRST_READ_KEY)).tourFinished).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.tour.replay'] }))
    expect(screen.getByTestId('reading-tour').textContent).toContain('Step 1 of 6')
    // Replay did not touch anything else that was stored.
    expect(parseFirstRead(window.localStorage.getItem(FIRST_READ_KEY)).tourFinished).toBe(true)
  })

  it('says when the sample could not be kept, and keeps it on a second press', async () => {
    send.mockRejectedValueOnce({})
    page()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.sample.keep'] }))
    // The keep failure is the sample section's own alert: what happened, and its own retry.
    const alert = await screen.findByTestId('welcome-keep-failed')
    expect(alert.textContent).toContain(en_s5_reading_welcome['wlc.sample.keepFailed'])
    expect(alert.textContent).toContain(en_s5_reading_welcome['wlc.sample.keepRetry'])
    expect(screen.queryByText(/Added to your library/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.sample.keep'] }))
    expect(await screen.findByText(/Added to your library/)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('reports a failed request as a request failure, not as a wrong file type', async () => {
    upload.mockRejectedValueOnce({})
    page()
    const input = screen
      .getByTestId('welcome-open')
      .querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['hello'], 'notes.txt')] } })
    const alert = await screen.findByRole('alert')
    // A request that did not go through says so; it does not claim the file was the wrong type.
    expect(alert.textContent).toContain(en_s5_reading_welcome['wlc.open.error.request'])
    expect(alert.textContent).not.toContain(en_s5_reading_welcome['wlc.open.error.type'])

    send.mockRejectedValueOnce({})
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.open.capture'] }))
    fireEvent.change(screen.getByLabelText(en_s5_reading_welcome['wlc.open.linkLabel']), {
      target: { value: 'https://example.org/a' },
    })
    fireEvent.click(screen.getByRole('button', { name: en_s5_reading_welcome['wlc.open.linkAdd'] }))
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(screen.getByRole('alert').textContent).toContain(
      en_s5_reading_welcome['wlc.open.error.request'],
    )
  })

  it('says when the library could not be checked, and checks again on request', async () => {
    get.mockRejectedValueOnce({})
    page()
    // A library read that failed says what did not load and offers the shared retry.
    const failed = await screen.findByTestId('localized-load-failure')
    expect(failed.textContent).toContain(en_s5_reading_welcome['wlc.library.what'])
    // The shared component says what to do next in the reader's language, then offers the retry.
    expect(failed.textContent).not.toContain('wlc.')
    expect(failed.textContent).toContain('Try again')
    fireEvent.click(within(failed).getByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('empty-library')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('says a failed library read in Arabic words, on the rendered text', async () => {
    // The rendered text, not the key: a failure state is where an untranslated string is most likely
    // and least excusable, and a key that resolves to nothing still passes a key-exists assertion.
    lang.current = 'ar'
    // A client render reads the stored locale from storage, not from the server-side priming the
    // renderInLocale helper does, so this is the one place the storage itself is the input.
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    get.mockRejectedValueOnce({})
    page()
    const failed = await screen.findByTestId('localized-load-failure')
    expect(failed.textContent).toContain(ar['wlc.library.what'])
    expectArabicFailure(failed, 'library read')
    // The settings store caches the first read for the life of the process: put it back, or every
    // later test in this file renders Arabic.
    window.localStorage.removeItem('language.locale')
    primeLocale('en')
  })

  it('renders in Arabic, right to left, with the Arabic sample', () => {
    lang.current = 'ar'
    const { container } = page()
    expect(container.firstElementChild?.getAttribute('dir')).toBe('rtl')
    const article = screen.getByTestId('welcome-sample').querySelector('article')!
    expect(article.getAttribute('lang')).toBe('ar')
    expect(article.getAttribute('dir')).toBe('rtl')
    expect(screen.getByRole('button', { name: ar['wlc.sample.keep']! })).toBeTruthy()
  })
})

describe('reader empty states', () => {
  it('give one action each', () => {
    for (const kind of ['library', 'notes'] as const) {
      const { unmount } = render(<ReadingEmptyState kind={kind} />)
      expect(screen.getByTestId(`empty-${kind}`).querySelectorAll('a')).toHaveLength(1)
      unmount()
    }
  })
})
