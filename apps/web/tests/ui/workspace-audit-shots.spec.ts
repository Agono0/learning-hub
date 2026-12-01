/**
 * Workspace audit screen with the integrity panel (L5c, spec 11 PRM-043, PRM-045), in English and
 * Arabic (RTL). One workspace for the whole file: the shards share a database and the workspace
 * count is capped, so nothing here creates one per test.
 *
 * The workspace is made through the real route as the paired owner; the page then reads its audit
 * trail through the real routes.
 *
 * Screenshots go to ui-screenshots/l5c-audit/, which CI uploads as an artifact.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5c-audit'

test.describe.configure({ mode: 'serial' })

// One workspace for the whole file (the shards share a database with a workspace cap). It is made
// through the real route as the paired owner, so its creation is a real audit event.
let seeded = false

for (const locale of ['en', 'ar'] as const) {
  test(`audit screen with integrity panel (${locale})`, async ({ page, request, baseURL }) => {
    if (!seeded) {
      const origin = new URL(baseURL ?? 'http://localhost:3100').origin
      const res = await request.post('/api/workspaces', {
        data: {
          action: 'create-tenant',
          name: 'Audit shots',
          creatorId: readFileSync(
            path.join(
              __dirname,
              '../../../../data/test-dbs',
              `ui-owner-${process.env.UI_SMOKE_PORT ?? 3100}.json.actor`,
            ),
            'utf8',
          ).trim(),
          creatorEmail: 'owner@example.com',
        },
        headers: { origin },
      })
      expect(res.ok(), await res.text()).toBeTruthy()
      seeded = true
    }
    await page.addInitScript((l) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      window.localStorage.setItem('lh-theme', 'dark')
      window.localStorage.setItem('language.locale', JSON.stringify(l))
    }, locale)
    await page.goto('/workspace-audit')
    const verify = page.getByRole('button', {
      name: locale === 'en' ? 'Check integrity' : 'افحص السلامة',
    })
    await expect(verify).toBeVisible({ timeout: 30_000 })
    await verify.click()
    await expect(
      page.getByText(locale === 'en' ? /No gaps or edits found/ : /لم يظهر أي نقص أو تعديل/),
    ).toBeVisible()
    await page
      .getByLabel(locale === 'en' ? 'Name for this filter' : 'اسم هذا المرشح')
      .fill('Grants')
    await page
      .getByRole('button', { name: locale === 'en' ? 'Save current filter' : 'احفظ المرشح الحالي' })
      .click()
    await expect(
      page.getByRole('button', { name: locale === 'en' ? 'Use Grants' : 'استخدم Grants' }),
    ).toBeVisible()
    if (locale === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.screenshot({ path: `${OUT}/audit-${locale}.png`, fullPage: true })
  })
}
