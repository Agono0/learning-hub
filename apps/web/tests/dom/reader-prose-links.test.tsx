/**
 * Activating a link inside EPUB prose (18/25 EPB-003): an internal link lands on the chapter it names and Back returns,
 * a link to nowhere says so, and an external link asks before it opens anything.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { ReaderBook } from '../../src/components/reading/ReaderBook'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const first =
  'Start here.\n\nSee [the second chapter](chapter:OEBPS/two.xhtml#s3), [a lost page](chapter:gone.xhtml) and [the site](https://example.org/x).'
const second = 'Second chapter body.'

function mount() {
  const payload = {
    sourceId: 9,
    book: {
      title: 'Linked',
      author: null,
      direction: 'ltr',
      detectedDirection: 'ltr',
      directionPreference: 'ltr',
      chapters: [
        { ordinal: 0, id: 'one', title: 'Opening', markdown: first, words: 20 },
        { ordinal: 1, id: 'two', title: 'Closing', markdown: second, words: 3 },
      ],
      toc: [],
      words: 23,
      skipped: 0,
    },
    position: null,
    settings: DEFAULT_READER_SETTINGS,
    layout: 'reflow',
    pages: [],
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(Response.json(String(url).includes('/book') ? payload : {})),
    ),
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ReaderBook sourceId={9} />
    </QueryClientProvider>,
  )
}

/** A label is cut into one anchor per bidi run, so a link is found by its target and read by its joined text. */
const anchors = (target: string) =>
  [...document.querySelectorAll(`[data-prose-link][href="${target}"]`)] as HTMLElement[]
const link = (target: string) => anchors(target)[0] as HTMLElement
const TWO = 'chapter:OEBPS/two.xhtml#s3'
const LOST = 'chapter:gone.xhtml'
const SITE = 'https://example.org/x'

describe('links in the prose', () => {
  it('the markdown syntax is not shown and each link is a link', async () => {
    mount()
    await waitFor(() => expect(document.querySelector('article')).toBeTruthy())
    expect(document.querySelector('article')?.textContent).not.toContain('](')
    expect(
      anchors(TWO)
        .map((a) => a.textContent)
        .join(''),
    ).toBe('the second chapter')
    expect(
      anchors(LOST)
        .map((a) => a.textContent)
        .join(''),
    ).toBe('a lost page')
    expect(
      anchors(SITE)
        .map((a) => a.textContent)
        .join(''),
    ).toBe('the site')
  })

  it('an internal link brings its chapter into view, and Back returns to where the reader was', async () => {
    const scrolled: string[] = []
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.getAttribute('data-chapter') ?? '')
    }
    mount()
    await waitFor(() => expect(link(TWO)).toBeTruthy())
    fireEvent.click(link(TWO))
    await waitFor(() => expect(scrolled).toEqual(['1']))
    expect(document.querySelector('[data-reader-back]')).toBeTruthy()
    fireEvent.click(document.querySelector('[data-reader-back]') as HTMLElement)
    await waitFor(() => expect(scrolled).toEqual(['1', '0']))
    expect(document.querySelector('[data-reader-back]')).toBeNull()
  })

  it('a link to a chapter the book does not have says so and stays put', async () => {
    mount()
    await waitFor(() => expect(link(LOST)).toBeTruthy())
    fireEvent.click(link(LOST))
    await waitFor(() => expect(document.querySelector('[data-link-notice]')).toBeTruthy())
    expect(document.querySelector('[data-reader-back]')).toBeNull()
  })

  it('an external link opens only after the reader agrees', async () => {
    const open = vi.fn()
    vi.stubGlobal('open', open)
    mount()
    await waitFor(() => expect(link(SITE)).toBeTruthy())
    fireEvent.click(link(SITE))
    const prompt = document.querySelector('[data-leave-prompt]') as HTMLElement
    expect(prompt.textContent).toContain('example.org')
    expect(open).not.toHaveBeenCalled()
    const [yes, no] = [...prompt.querySelectorAll('button')]
    fireEvent.click(no!)
    expect(open).not.toHaveBeenCalled()
    expect(document.querySelector('[data-leave-prompt]')).toBeNull()
    fireEvent.click(link(SITE))
    fireEvent.click([...document.querySelectorAll('[data-leave-prompt] button')][0]!)
    expect(open).toHaveBeenCalledWith(SITE, '_blank', 'noopener,noreferrer')
    expect(yes).toBeTruthy()
  })
})
