/**
 * Links and imports page (spec 25), captured in English and Arabic for review. The page and the log route are
 * real: events are written through /api/platform/intake from inside the page, so the owner session applies.
 * Screenshots go to ui-screenshots/l8d-platform/, which CI uploads as an artifact.
 */
import { test, expect, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/l8d-platform'

async function seed(page: Page, locale: 'en' | 'ar') {
  await page.addInitScript((l) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    window.localStorage.setItem('lh-theme', 'dark')
    window.localStorage.setItem('language.locale', JSON.stringify(l))
  }, locale)
}

async function post(page: Page, data: unknown) {
  await page.evaluate(async (body) => {
    const res = await fetch('/api/platform/intake', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`seed failed ${res.status}`)
  }, data)
}

for (const locale of ['en', 'ar'] as const) {
  test(`links and imports page (${locale})`, async ({ page }) => {
    await seed(page, locale)
    await page.goto('/settings/platform-intake')
    await expect(page.locator('h1')).toBeVisible()
    await post(page, { action: 'clear-log' })
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await page.screenshot({ path: `${OUT}/empty-${locale}.png`, fullPage: true })

    await post(page, {
      action: 'log',
      kind: 'deep_link',
      outcome: 'rejected',
      reason: 'unknown_action',
    })
    await post(page, {
      action: 'log',
      kind: 'deep_link',
      outcome: 'rejected',
      reason: 'secret_parameter',
    })
    await post(page, {
      action: 'log',
      kind: 'deep_link',
      outcome: 'dropped',
      reason: 'rate_limited',
      count: 24,
    })
    await post(page, { action: 'log', kind: 'share', outcome: 'rejected', reason: 'too_large' })
    await post(page, {
      action: 'log',
      kind: 'import',
      outcome: 'failed',
      reason: 'expansion_too_large',
    })
    await post(page, {
      action: 'manifest',
      manifest: {
        batchId: `batch-ui-${locale}`,
        startedAt: '2026-12-01T10:00:00Z',
        finished: false,
        files: [
          { key: 'f0', name: 'a.md', sizeBytes: 5, status: 'imported' },
          { key: 'f1', name: 'b.md', sizeBytes: 6, status: 'pending' },
          { key: 'f2', name: 'c.md', sizeBytes: 7, status: 'pending' },
        ],
      },
    })
    await page.reload()
    await expect(page.locator('main section').first()).toBeVisible()
    await expect(
      page.getByText(locale === 'ar' ? 'إجراء غير معروف' : 'Unknown action').first(),
    ).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `${OUT}/events-${locale}.png`, fullPage: true })
    await post(page, { action: 'discard', batchId: `batch-ui-${locale}` })
  })
}
