import { expect, test } from '@playwright/test'
import { LOOKS, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for lane L6d (spec 18/04 RDG-001 to RDG-003): the book reader with its chapter, the
 * contents panel, the typography controls and a highlight, in EN and AR, light and dark. Only the API is
 * stubbed; the chapter split, the copy and the typography are the real ones.
 */

const CONTENT = [
  '# Opening',
  'Reading is a conversation. A reader brings a question to the page and the page answers it.',
  '',
  '# The middle',
  'A second chapter, long enough to be a chapter of its own and to carry its share of the book.',
  '',
  '# Ending',
  'The last page, which is where the book keeps its side of the conversation.',
].join('\n')

const HIGHLIGHTS = [
  {
    key: 'h1',
    sourceId: 9,
    blockPath: 'c0',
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

for (const look of LOOKS) {
  for (const state of ['reading', 'contents'] as const) {
    test(`epub reader ${state} ${look.theme}${look.rtl ? ' rtl' : ''}`, async ({ page }) => {
      await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
      await prepare(page, look)
      await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
      await page.route('**/api/reading/9', (route) =>
        route.fulfill({
          json: { source: { id: 9, title: 'The Reading Mind', kind: 'epub', content: CONTENT } },
        }),
      )
      await page.route('**/api/reader/documents/9/position', (route) => {
        if (route.request().method() === 'PUT') return route.fulfill({ json: { ok: true } })
        return route.fulfill({
          json: { position: { page: 1, fraction: 0, pageCount: 3, mode: 'scroll' } },
        })
      })
      await page.route('**/api/reader/highlights**', (route) =>
        route.fulfill({ json: { highlights: HIGHLIGHTS } }),
      )
      await page.goto('/reading/9')
      await expect(page.getByTestId('epub-reader')).toBeVisible()
      await expect(page.getByTestId('epub-chapter-text')).toContainText('Reading is a conversation')
      await expect(page.getByTestId('epub-highlight-list')).toContainText('the thesis')
      if (state === 'contents') {
        await page.getByTestId('epub-contents-toggle').click()
        await expect(page.getByTestId('epub-contents')).toContainText('The middle')
      }
      await page.getByTestId('epub-text-bigger').click()
      expect(await fitsViewport(page)).toBe(true)
      await page.screenshot({ path: shotPath('l6d-epub', state, look), fullPage: true })
    })
  }
}
