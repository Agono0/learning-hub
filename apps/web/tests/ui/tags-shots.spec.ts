import { expect, test, type Page } from '@playwright/test'

import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/**
 * Rendered proof for the tag registry (spec 04.02 PGS-050): the pane with a
 * nested tree and live counts, the create form, the contrast refusal with the
 * measured ratio, and the rename dialog. Light and dark, LTR and Arabic RTL.
 * Each test writes ui-screenshots/tags-<state>-<light|dark>[-rtl].png.
 */

const TAGS = [
  { id: 'tag_science', name: 'science', color: '#6366f1', parentId: null, count: 12 },
  { id: 'tag_cells', name: 'cells', color: '#10b981', parentId: 'tag_science', count: 5 },
  { id: 'tag_reading', name: 'reading', color: null, parentId: null, count: 31 },
]

async function open(page: Page, look: (typeof LOOKS)[number], mode: 'list' | 'contrast') {
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await prepare(page, look)
  await page.route('**/api/tags?counts=1', (route) => route.fulfill({ json: { tags: TAGS } }))
  await page.route('**/api/tags', (route) => {
    if (route.request().method() !== 'POST') return route.fulfill({ json: { tags: TAGS } })
    if (mode === 'contrast') {
      return route.fulfill({
        status: 400,
        json: {
          ok: false,
          error: { code: 'contrast', ratio: 1.03, theme: 'light', minimum: 3 },
        },
      })
    }
    return route.fulfill({ json: { ok: true, tag: TAGS[0] }, status: 201 })
  })
  await page.route('**/api/tags/tag_*', (route) =>
    route.fulfill({
      json: {
        tag: TAGS[0],
        view: {
          total: 12,
          items: [
            { targetKind: 'quote', targetId: '17' },
            { targetKind: 'card', targetId: '42' },
          ],
        },
      },
    }),
  )
  await page.goto('/tags')
  await applyLook(page, look)
}

for (const look of LOOKS) {
  const tag = `${look.theme}${look.rtl ? '-rtl' : ''}`

  test(`tag tree with counts (${tag})`, async ({ page }) => {
    await open(page, look, 'list')
    // Role-scoped: the create form's parent-tag <option> also says 'science'/'cells'.
    await expect(page.getByRole('button', { name: /^science/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /^cells/ })).toBeVisible()
    await page.screenshot({ path: shotPath('tags', 'tree', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`contrast refusal shows the measured ratio (${tag})`, async ({ page }) => {
    await open(page, look, 'contrast')
    await page.getByLabel(/tag name|اسم الوسم/i).fill('washed out')
    await page.getByLabel(/color|اللون/i).fill('#fefefe')
    await page.getByText(/create tag|إنشاء الوسم/i).click()
    await expect(page.getByText(/1.03/)).toBeVisible()
    await page.screenshot({ path: shotPath('tags', 'contrast', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`rename dialog (${tag})`, async ({ page }) => {
    await open(page, look, 'list')
    await page
      .getByLabel(/rename|إعادة تسمية/i)
      .first()
      .click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.screenshot({ path: shotPath('tags', 'rename', look) })
    expect(await fitsViewport(page)).toBe(true)
  })

  test(`tag detail view with usages (${tag})`, async ({ page }) => {
    await open(page, look, 'list')
    await page.getByRole('button', { name: /^science/ }).click()
    // Role-scoped: in Arabic the tree row for the tag also says '12 استخداما'.
    await expect(page.getByRole('heading', { name: /12 usages|12 استخداما/ })).toBeVisible()
    await page.screenshot({ path: shotPath('tags', 'view', look) })
    expect(await fitsViewport(page)).toBe(true)
  })
}
