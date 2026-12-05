import { test, expect } from '@playwright/test'
import { LOOKS, prepare } from './studios-shots-helpers'

/**
 * Regression for the dark-rtl flake: the studio loads the device store from /api/templates/*
 * while the learner already picks a starter. A slow load used to replace the draft list and
 * close the editor, so the canvas vanished. Here the store answers late on purpose, in every look.
 */
for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  test(`template editor survives a slow store load (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.route('**/api/templates/drafts', async (route) => {
      if (route.request().method() === 'GET') await new Promise((r) => setTimeout(r, 2500))
      await route.fallback()
    })
    await page.goto('/templates')
    await page
      .getByRole('button', { name: /New template|قالب جديد/i })
      .first()
      .click()
    await page
      .getByTestId('starter-picker')
      .getByRole('button', { name: /Review dashboard|لوحة المراجعة/i })
      .click()
    await expect(page.getByTestId('template-canvas')).toBeVisible()
    // Stays open after the late answer lands.
    await page.waitForTimeout(3500)
    await expect(page.getByTestId('template-canvas')).toBeVisible()
  })
}
