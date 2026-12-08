/**
 * `/print` prints both sheets (PRINT-1).
 *
 * A deck and a page are two documents with two sets of rules, and both come out of one address. What
 * this holds: the address decides which sheet is drawn, the deck's own links keep working unchanged,
 * the page sheet is reached from the same route with the page's scope, and neither sheet's read is
 * made for the other. The sheet's own rules (a block kept whole, a heading travelling, the address at
 * the foot) are asserted where they live - `print-sheet-page.test.ts` for the plan, the browser spec
 * for the printed page - and what is asserted here is that the route draws them and not the shell.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const get = vi.fn()
vi.mock('@/lib/transport', () => ({ apiGet: (...args: unknown[]) => get(...args) }))
const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
const fetchPageBlocks = vi.fn()
vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: (...args: unknown[]) => fetchPageBlocks(...args),
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
}))

import Print from '../../app/print/page'
import { createAppTranslator } from '@/lib/app-translator'

/** The app's own translator, so a label is read from the catalog rather than typed into the test. */
const t = createAppTranslator('en', 'latn')

const card = (id: number) => ({
  id,
  type: 'basic',
  content: { basic: { front: `front ${id}`, back: `back ${id}` } },
})

const page = (id: string, title: string, parentId: string | null) => ({
  id,
  workspaceId: 'w-1',
  parentId,
  title,
  icon: null,
  cover: null,
  properties: {},
  position: 'a0',
  locked: false,
  width: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  deletedRootId: null,
})

/**
 * A page that does not open with its own title - so the sheet prints the name above the first block -
 * with a short block, a heading, and a block well past the twelve lines a break may not cut
 * (DSG-9500.3, DSG-9501.1).
 */
const BODY = [
  'One half is written 1/2.',
  '',
  '## Comparing',
  '',
  Array.from({ length: 14 }, (_, i) => `${'word '.repeat(16)}${i}`).join('\n'),
].join('\n')

const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  get.mockImplementation(async (path: string) => {
    // The page asks whether this reader may take the object out of the app before either sheet
    // mounts, because the sheet is what assembles the file. Allowed here; the refusal is its own
    // case below.
    if (path.startsWith('/api/print/capability')) return { allowed: true }
    if (path === '/api/cards') return { cards: Array.from({ length: 4 }, (_, i) => card(i + 1)) }
    if (path === '/api/decks') return { decks: [{ id: 7, name: 'Biology' }] }
    return {}
  })
  pagesRequest.mockImplementation(async (path: string) => {
    // A page read is `pages/<id>`; the list read is the bare `pages`. Matching on the slash keeps
    // the fixture from restating the route's own path as a string.
    if (path.includes('/')) {
      return { page: { title: 'Fractions', footer: null, headerDate: null }, markdown: BODY }
    }
    return { pages: [page('p-1', 'Fractions', null)] }
  })
  fetchPageBlocks.mockResolvedValue([])
  // The deck sheet measures each face before it can paginate; without a height every row fits once.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    height: 400,
    width: 700,
    top: 0,
    left: 0,
    bottom: 400,
    right: 700,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  get.mockReset()
  pagesRequest.mockReset()
  fetchPageBlocks.mockReset()
  at('/')
})

const stylesheet = () =>
  Array.from(document.querySelectorAll('style'))
    .map((style) => style.textContent ?? '')
    .join('\n')
const deckPages = () => Array.from(document.querySelectorAll('.lh-sheet-page')) as HTMLElement[]
const pageSheets = () =>
  Array.from(document.querySelectorAll('[data-testid="print-sheets"] > article')) as HTMLElement[]
/**
 * The page sheet arrives in its own chunk, and the first test to reach it pays for that chunk's
 * transform, so the wait is the test timeout rather than the assertion default.
 */
const pageReady = () => waitFor(() => expect(pageSheets()).toHaveLength(1), { timeout: 15000 })
const switchLinks = () =>
  Array.from(
    document.querySelectorAll('[data-testid="print-sheet-switch"] a[data-print-sheet-kind]'),
  ) as HTMLAnchorElement[]

describe('the print route draws both sheets', () => {
  it('draws the page’s own sentence instead of a sheet when the answer is no', async () => {
    // The reader may open the deck but may not take a file of it out: the page has one sentence to
    // show, and a sheet that mounted first would have built the file the refusal exists to stop.
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/print/capability')) return { allowed: false }
      return {}
    })
    at('/print?deckId=7')
    render(<Print />)
    await waitFor(() => expect(screen.getByText(t.t('print.refusal.notAllowed'))).toBeTruthy())
    expect(deckPages()).toHaveLength(0)
    expect(get).not.toHaveBeenCalledWith('/api/cards', expect.anything())
  })

  it('draws the deck sheet for a deck address, and for an address with no parameters', async () => {
    at('/print?deckId=7')
    render(<Print />)
    await waitFor(() => expect(deckPages().length).toBeGreaterThan(0))
    // The deck sheet is the fixed-height page the printer repeats: paper, a header line, a footer.
    expect(document.querySelector('.lh-sheet')?.getAttribute('data-testid')).toBe('print-sheet')
    expect(deckPages()[0]!.textContent).toContain('page 1 of')
    expect(stylesheet()).toContain('block-size:')
    // The deck read happened and the page read did not: one sheet's data, not both.
    expect(get).toHaveBeenCalledWith('/api/cards', expect.anything())
    expect(pagesRequest).not.toHaveBeenCalled()
  })

  it('draws the page sheet for a page address, with the page’s scope and not the deck’s', async () => {
    at('/print?pageId=p-1&workspaceId=w-1')
    render(<Print />)
    await pageReady()
    // The page's own workspace travels with every read, which is what keeps one workspace's sheet
    // from printing another's page.
    expect(pagesRequest.mock.calls[0]?.[1]).toBe('w-1')
    expect(get).not.toHaveBeenCalledWith('/api/cards', expect.anything())
  })

  it('puts the page’s name on the sheet once, and its address at the foot of every sheet', async () => {
    at('/print?pageId=p-1&workspaceId=w-1')
    render(<Print />)
    await pageReady()
    // The name is the header line's, once, on the first sheet - not a second heading in the body.
    const names = Array.from(document.querySelectorAll('[data-page-header-title]'))
    expect(names).toHaveLength(1)
    expect(names[0]!.textContent).toBe('Fractions')
    expect(names[0]!.closest('[data-page-header]')?.getAttribute('data-surface')).toBe('print')
    expect(names[0]!.closest('[data-testid="print-sheet"]')).toBe(pageSheets()[0])
    // The address and the sheet numbers are the printed page's footer, not a screen element.
    expect(stylesheet()).toContain('@page lhsheet-0')
    expect(stylesheet()).toContain('"Fractions · "')
    expect(stylesheet()).toContain('counter(page)')
    expect(stylesheet()).toContain('counter(pages)')
  })

  it('marks what a break may cut on the page sheet', async () => {
    at('/print?pageId=p-1&workspaceId=w-1')
    render(<Print />)
    await pageReady()
    // A short block keeps to one sheet, a heading travels with the block under it, and a long block
    // is the one a break may fall inside.
    expect(document.querySelector('.lh-pb--keep')).toBeTruthy()
    expect(document.querySelector('.lh-pb--head')).toBeTruthy()
    expect(document.querySelector('.lh-pb--flow')).toBeTruthy()
    expect(stylesheet()).toContain('break-inside: avoid')
    expect(stylesheet()).toContain('break-after: avoid')
  })

  it('draws the page sheet’s own picker when the address asks for a page and names none', async () => {
    at('/print?sheet=page')
    render(<Print />)
    // The page sheet with no page is the picker: it draws no paper until a page is chosen.
    await waitFor(() => expect(screen.getByLabelText(t.t('vault.print.page'))).toBeTruthy())
    expect(pageSheets()).toHaveLength(0)
  })

  it('keeps a deck address with an empty page id on the deck sheet', async () => {
    at('/print?deckId=7&pageId=')
    render(<Print />)
    await waitFor(() => expect(deckPages().length).toBeGreaterThan(0))
    expect(pageSheets()).toHaveLength(0)
  })
})

describe('the switch between the two sheets', () => {
  it('prints nothing: the row is hidden from paper', async () => {
    at('/print')
    render(<Print />)
    const row = await screen.findByTestId('print-sheet-switch')
    expect(row.className).toContain('print:hidden')
  })

  it('names both sheets with the words each sheet already uses', async () => {
    at('/print')
    render(<Print />)
    await screen.findByTestId('print-sheet-switch')
    // The two labels are the sheets' own catalog strings, read through the app's translator: the
    // switch says what the sheet below it calls itself, and neither string is typed here.
    expect(switchLinks().map((link) => link.textContent)).toEqual([
      t.t('l11b.print.menu'),
      t.t('vault.print.title'),
    ])
    // The way out of the frame-free sheet sits in the same row, and is not one of the two sheets.
    expect(screen.getByTestId('print-back').textContent).toBe(t.t('l11b.print.back'))
  })

  it('marks the sheet being printed and links to the other without its parameters', async () => {
    at('/print?deckId=7&layout=duplex')
    render(<Print />)
    await screen.findByTestId('print-sheet-switch')
    const [cardsLink, pageLink] = switchLinks()
    expect(cardsLink!.getAttribute('aria-current')).toBeTruthy()
    expect(pageLink!.getAttribute('aria-current')).toBeNull()
    expect(pageLink!.getAttribute('href')).toBe('/print?sheet=page')
  })

  it('links back to the deck sheet from the page sheet', async () => {
    at('/print?pageId=p-1&workspaceId=w-1')
    render(<Print />)
    await pageReady()
    const [cardsLink, pageLink] = switchLinks()
    expect(pageLink!.getAttribute('aria-current')).toBeTruthy()
    expect(cardsLink!.getAttribute('aria-current')).toBeNull()
    // The page's parameters do not follow the reader to the deck sheet.
    expect(cardsLink!.getAttribute('href')).toBe('/print')
  })
})
