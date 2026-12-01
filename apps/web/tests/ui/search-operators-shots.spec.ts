import { expect, test, type Page } from '@playwright/test'

import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for search operators (spec 04.02 PGS-041): the inline error
 * underline with its typed range, applied filter chips, the not-applied line,
 * and the operator help sheet. Light and dark, LTR and Arabic RTL. Each test
 * writes ui-screenshots/search-ops-<state>-<light|dark>[-rtl].png.
 */

const HITS = [
  {
    kind: 'note',
    id: 1,
    title: 'Spaced repetition deck plan',
    snippet: 'Arabic verbs and retrieval practice',
    href: '/notes',
  },
  {
    kind: 'note',
    id: 2,
    title: 'Arabic verbs drill',
    snippet: 'Daily ten minutes',
    href: '/notes',
  },
]

const SUPPORT = {
  supported: ['kind'],
  recognized: [
    'tag',
    'kind',
    'source',
    'before',
    'after',
    'has',
    'path',
    'title',
    'in',
    'is',
    'due',
    'created',
  ],
}

async function open(page: Page, look: (typeof LOOKS)[number], mode: 'error' | 'results') {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await prepare(page, look)
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/search**', (route) => {
    if (route.request().url().includes('/api/search/nl')) return route.fulfill({ json: {} })
    if (mode === 'error') {
      return route.fulfill({
        json: {
          ok: true,
          hits: [],
          mode: 'fts5',
          errors: [{ code: 'unbalanced-quote', message: 'Unbalanced quote', start: 6, end: 17 }],
          filters: [],
          unsupported: [],
          operatorSupport: SUPPORT,
        },
      })
    }
    return route.fulfill({
      json: {
        ok: true,
        hits: HITS,
        mode: 'fts5',
        errors: [],
        filters: [{ key: 'kind', value: 'note' }],
        unsupported: ['tag:bio'],
        operatorSupport: SUPPORT,
      },
    })
  })
  await page.goto('/search')
  await applyLook(page, look)
}

for (const look of LOOKS) {
  const tag = `${look.theme}${look.rtl ? '-rtl' : ''}`

  test(`query problem underlines the offending slice (${tag})`, async ({ page }) => {
    await open(page, look, 'error')
    await page.getByLabel(/search query/i).fill('verbs "unfinished')
    await page.waitForTimeout(400)
    await page.screenshot({ path: shotPath('search-ops', 'error', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`filter chips and the not-applied line (${tag})`, async ({ page }) => {
    await open(page, look, 'results')
    await page.getByLabel(/search query/i).fill('arabic kind:note tag:bio')
    await page.waitForTimeout(400)
    await expect(page.getByText('Spaced repetition deck plan')).toBeVisible()
    await page.screenshot({ path: shotPath('search-ops', 'filters', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`operator help sheet (${tag})`, async ({ page }) => {
    await open(page, look, 'results')
    await page.getByLabel(/search query/i).fill('arabic kind:note')
    await page.waitForTimeout(400)
    await page.getByText(/search operators|معاملات البحث/i).click()
    await page.screenshot({ path: shotPath('search-ops', 'help', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
}
