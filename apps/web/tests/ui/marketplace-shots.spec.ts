import { expect, test, type Page } from '@playwright/test'
import { LOOKS, applyLook, prepare } from './studios-shots-helpers'

/**
 * Rendered proof for the design marketplace and editor (spec 07 MKT-300/301/303, MKT-010): the browse
 * grid, one listing's detail page, and the editor with a copied built-in, in EN and AR, light and dark.
 * Unlike the dashboard layout shots, the marketplace APIs are NOT stubbed: the test server's database
 * clone serves the real built-in catalog, so these renders are the real data path end to end. Only the
 * settings route and unrelated app APIs are intercepted. Each shot lands in
 * ui-screenshots/marketplace-<state>-<light|dark>[-rtl].png.
 */

const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: `ui-screenshots/${name}.png` })
}

async function openPage(page: Page, look: (typeof LOOKS)[number], url: string) {
  // Catch-all first, so the more specific routes registered after it win. Marketplace and designs
  // requests fall through to the real handler and its real data.
  await page.route('**/api/**', (route) => {
    const url = route.request().url()
    if (url.includes('/api/marketplace') || url.includes('/api/designs')) return route.fallback()
    return route.fulfill({ json: {} })
  })
  await prepare(page, look)
  await page.addInitScript(() => window.localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.goto(url)
  await applyLook(page, look)
}

for (const look of LOOKS) {
  const suffix = look.theme + (look.rtl ? '-rtl' : '')

  test(`marketplace browse grid: ${suffix}`, async ({ page }) => {
    await openPage(page, look, '/marketplace')
    await expect(
      page.getByRole('heading', { name: /Design marketplace|سوق التصاميم/ }),
    ).toBeVisible({ timeout: 45000 })
    // The seven built-in palettes are the whole default catalog on a fresh database.
    await expect(page.locator('ul.grid > li')).toHaveCount(7, { timeout: 45000 })
    await shot(page, `marketplace-browse-${suffix}`)
  })

  test(`marketplace listing detail: ${suffix}`, async ({ page }) => {
    await openPage(page, look, '/marketplace?id=builtin-calm')
    await expect(page.getByTestId('marketplace-preview')).toBeVisible({ timeout: 45000 })
    await shot(page, `marketplace-detail-${suffix}`)
  })

  test(`design editor with a copied built-in: ${suffix}`, async ({ page }) => {
    await openPage(page, look, '/design')
    await expect(page.getByRole('heading', { name: /Design editor|محرر التصميم/ })).toBeVisible({
      timeout: 45000,
    })
    await page
      .getByRole('button', { name: new RegExp(`^${look.rtl ? 'نسخ' : 'Copy'}$`) })
      .first()
      .click()
    await expect(page.getByLabel(/Name|الاسم/).first()).toBeVisible({ timeout: 20000 })
    await shot(page, `marketplace-editor-${suffix}`)
  })
}
