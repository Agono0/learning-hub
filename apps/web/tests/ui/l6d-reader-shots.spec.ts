import { expect, test } from '@playwright/test'
import { LOOKS, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for lane L6d (spec 18/02 PDF-001 to PDF-005): the reader for one source, with its page
 * text, a highlight and a bookmark, in EN and AR, light and dark, plus the scanned page that has no text
 * layer. Only the API is stubbed; the reader, its copy and the search are the real ones.
 */

const TEXT =
  'Reading is a conversation. A reader brings a question to the page and the page answers it. ' +
  'Reading is a conversation with a book, and the book keeps its side of it.'

const PAGES = [
  { page: 1, text: TEXT, state: 'text', confidence: 1 },
  { page: 2, text: 'A second page, shorter than the first.', state: 'text', confidence: 1 },
]

const HIGHLIGHTS = [
  {
    key: 'h1',
    sourceId: 7,
    blockPath: 'p1',
    quote: 'Reading is a conversation.',
    color: 'yellow',
    note: 'the thesis',
    page: 1,
    rects: null,
    status: 'ok',
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-01T09:00:00Z',
  },
]

const BOOKMARKS = [
  { id: 1, page: 1, fraction: 0, label: 'Opening', createdAt: '2026-12-01T09:00:00Z' },
  { id: 2, page: 2, fraction: 0, label: null, createdAt: '2026-12-01T09:05:00Z' },
  { id: 3, page: 9, fraction: 0, label: 'Appendix', createdAt: '2026-12-01T09:10:00Z' },
]

const OUTLINE = [
  { title: 'Opening', page: 1 },
  {
    title: 'Part one',
    page: 2,
    children: [
      {
        title: 'A',
        page: 2,
        children: [
          {
            title: 'B',
            page: 2,
            children: [{ title: 'C', page: 2, children: [{ title: 'D', page: 2 }] }],
          },
        ],
      },
    ],
  },
  { title: 'Lost heading' },
]

async function stubReader(page: import('@playwright/test').Page, state: 'text' | 'scanned') {
  await page.route('**/api/reading/7', (route) =>
    route.fulfill({ json: { source: { id: 7, title: 'The Reading Mind' } } }),
  )
  await page.route('**/api/reader/documents/7/position', (route) => {
    if (route.request().method() === 'PUT') return route.fulfill({ json: { ok: true } })
    return route.fulfill({
      json: { position: { page: 1, fraction: 0, pageCount: 2, mode: 'scroll' } },
    })
  })
  await page.route('**/api/reader/documents/7/bookmarks', (route) =>
    route.fulfill({ json: { bookmarks: BOOKMARKS } }),
  )
  await page.route('**/api/reader/documents/7/outline', (route) =>
    route.fulfill({ json: { outline: { nodes: OUTLINE, pageCount: 2 } } }),
  )
  await page.route('**/api/reader/documents/7/pages', (route) =>
    route.fulfill({
      json: {
        pages:
          state === 'scanned' ? [{ page: 1, text: '', state: 'image-only', confidence: 0 }] : PAGES,
      },
    }),
  )
  await page.route('**/api/reader/highlights**', (route) =>
    route.fulfill({ json: { highlights: state === 'scanned' ? [] : HIGHLIGHTS } }),
  )
}

for (const look of LOOKS) {
  for (const state of ['text', 'scanned'] as const) {
    test(`reader ${state} ${look.theme}${look.rtl ? ' rtl' : ''}`, async ({ page }) => {
      await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
      await prepare(page, look)
      await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
      await stubReader(page, state)
      await page.goto('/reading/7')
      await expect(page.getByTestId('pdf-reader')).toBeVisible()
      if (state === 'text') {
        await expect(page.getByTestId('reader-page-text')).toContainText(
          'Reading is a conversation',
        )
        await expect(page.getByTestId('reader-highlight-list')).toContainText('the thesis')
        await expect(page.getByTestId('reader-bookmark-list')).toContainText('Opening')
        await expect(page.getByTestId('reader-page-rail')).toContainText('2')
        await expect(page.getByTestId('reader-bookmark-jump').last()).toBeDisabled()
        await expect(page.getByTestId('reader-outline-panel')).toContainText('Opening')
        await expect(page.getByTestId('reader-outline-flattened')).toBeVisible()
        await expect(page.getByTestId('reader-outline-item').last()).toBeDisabled()
        await page.getByTestId('reader-annotations-toggle').click()
        await expect(page.getByTestId('reader-annotations-hidden')).toBeVisible()
        await page.getByTestId('reader-annotations-toggle').click()
        await page.getByTestId('reader-search').fill('conversation')
        await expect(page.getByTestId('reader-match-count')).toContainText('of 2')
      } else {
        await expect(page.getByTestId('reader-image-only')).toBeVisible()
      }
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({ path: shotPath('l6d-reader', state, look), fullPage: true })
    })
  }
}
