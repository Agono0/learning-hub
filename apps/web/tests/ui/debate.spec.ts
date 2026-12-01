import { expect, test } from '@playwright/test'

/**
 * Debate Arena browser coverage (spec 47.1, DBA-101): the view toggle always
 * labels the destination mode, so the button reads "Classic Courtroom" while
 * the Socratic studio is open and "Socratic Studio" once the classic courtroom
 * is open.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('the view toggle labels the destination mode both ways', async ({ page }) => {
  await page.goto('/debate')
  await expect(page.getByRole('heading', { name: 'Debate Arena & Protégé', level: 1 })).toBeVisible(
    {
      timeout: 60_000,
    },
  )

  const toClassic = page.getByRole('button', { name: 'Classic Courtroom' })
  await expect(toClassic).toBeVisible()
  await toClassic.click()

  const toStudio = page.getByRole('button', { name: 'Socratic Studio' })
  await expect(toStudio).toBeVisible()
  await toStudio.click()

  await expect(page.getByRole('button', { name: 'Classic Courtroom' })).toBeVisible()
})
