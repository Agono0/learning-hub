import { expect, test, type Page } from '@playwright/test'

import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for tag chips and saved-filter chips (spec 04.02 PGS-041
 * rule 6): a live tag chip beside a dead-tag warning chip on /search, and the
 * saved filters group in the command palette with its warning chip. Light and
 * dark, LTR and Arabic RTL. Writes ui-screenshots/tag-chips-<state>-<look>.png.
 */

const SUPPORT = { supported: ['kind', 'tag'], recognized: ['tag', 'kind'] }
const CHIPS = [
  { status: 'live', value: 'chemistry', tagId: 't1', name: 'Chemistry', color: '#3b82f6' },
  { status: 'dead', value: 'old-topic' },
]

async function open(page: Page, look: (typeof LOOKS)[number], path: string) {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await prepare(page, look)
  await page.route('**/api/**', (route) => route.fulfill({ json: {} }))
  await page.route('**/api/saved-searches**', (route) =>
    route.fulfill({
      json: {
        searches: [
          {
            name: 'Stale review',
            query: 'tag:old-topic kind:note',
            createdAt: '',
            tagChips: [CHIPS[1]],
          },
          { name: 'Chemistry notes', query: 'tag:chemistry', createdAt: '', tagChips: [CHIPS[0]] },
        ],
      },
    }),
  )
  await page.route('**/api/search**', (route) => {
    if (route.request().url().includes('/api/search/nl')) return route.fulfill({ json: {} })
    return route.fulfill({
      json: {
        ok: true,
        hits: [
          { kind: 'note', id: 1, title: 'Organic reactions', snippet: 'Notes', href: '/notes' },
        ],
        mode: 'fts5',
        errors: [],
        filters: [
          { key: 'tag', value: 'chemistry' },
          { key: 'tag', value: 'old-topic' },
        ],
        tagChips: CHIPS,
        unsupported: [],
        operatorSupport: SUPPORT,
      },
    })
  })
  await page.goto(path)
  await applyLook(page, look)
}

for (const look of LOOKS) {
  const tag = `${look.theme}${look.rtl ? '-rtl' : ''}`

  test(`search shows a live tag chip and a dead-tag warning chip (${tag})`, async ({ page }) => {
    await open(page, look, '/search')
    await page.getByLabel(/search query/i).fill('tag:chemistry tag:old-topic')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-tag-chip="dead"]').first()).toBeVisible()
    await expect(page.locator('[data-tag-chip="live"]').first()).toBeVisible()
    await page.screenshot({ path: shotPath('tag-chips', 'search', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`palette lists saved filters with a warning chip (${tag})`, async ({ page }) => {
    await open(page, look, '/search')
    await page.keyboard.press('Control+k')
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Stale review')).toBeVisible()
    await expect(dialog.locator('[data-tag-chip="dead"]')).toBeVisible()
    await page.screenshot({ path: shotPath('tag-chips', 'palette', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
}
