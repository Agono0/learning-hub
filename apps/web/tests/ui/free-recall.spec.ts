import { expect, test } from '@playwright/test'

/**
 * Free Recall browser coverage (spec 42.1, RPR-101): the 40-character passage
 * gate, the empty state before anything is pasted, and the passage staying
 * hidden once the learner is recalling.
 */

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('a 39-character passage cannot start; a 40-character one can', async ({ page }) => {
  await page.goto('/free-recall')
  await expect(page.getByRole('heading', { name: 'Free Recall', level: 1 })).toBeVisible({
    timeout: 60_000,
  })

  const passage = page.getByLabel('Passage to learn (at least 40 characters)')
  const start = page.getByRole('button', { name: 'Start studying' })

  await passage.fill('a'.repeat(39))
  await expect(start).toBeDisabled()

  await passage.fill('a'.repeat(40))
  await expect(start).toBeEnabled()
})

test('the empty state shows before a passage is pasted', async ({ page }) => {
  await page.goto('/free-recall')
  await expect(page.getByText('Paste a passage to begin')).toBeVisible({ timeout: 60_000 })
})

test('the passage is hidden and the recall box is blank in the recall phase', async ({ page }) => {
  await page.goto('/free-recall')
  const passageText =
    'Spaced retrieval beats rereading because each successful recall reconsolidates.'
  await page.getByLabel('Passage to learn (at least 40 characters)').fill(passageText)
  await page.getByRole('button', { name: 'Start studying' }).click()

  await expect(page.getByText(passageText)).toBeVisible()
  await page.getByRole('button', { name: 'Hide it and recall' }).click()

  await expect(page.getByText(passageText)).toHaveCount(0)
  await expect(page.getByLabel('Write everything you remember')).toHaveValue('')
})
