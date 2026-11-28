import { expect, test } from '@playwright/test'

// This proof exercises real peer fetching against the harness's own loopback
// host. Production must refuse loopback even when the dev flag is set.
test.skip(
  process.env.LH_PROD === '1',
  'Real publish-join proof requires the dev server; production loopback remains blocked',
)

for (const theme of ['light', 'dark'] as const) {
  test(`publish and join without JSON (${theme})`, async ({ page, context }) => {
    test.setTimeout(180_000)
    await context.addInitScript((selectedTheme) => {
      localStorage.setItem('lh-onboarding-dismissed', '1')
      localStorage.setItem('lh-theme', selectedTheme)
    }, theme)
    await page.goto('/shared')
    await page.getByRole('tab', { name: 'Share', exact: true }).click()
    await page.getByRole('option', { name: /Smoke Test Deck/ }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    const title = `Browser shared deck ${theme}`
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title)
    await page
      .getByRole('textbox', { name: 'Your public handle', exact: true })
      .fill('study-tester')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('button', { name: 'Publish and get a link', exact: true }).click()
    const linkInput = page.getByRole('textbox', { name: `Link to "${title}"`, exact: true })
    await expect(linkInput).toBeVisible({ timeout: 60_000 })
    await page.screenshot({ path: `test-results/shots/g1-publish-${theme}.png`, fullPage: true })
    const link = await linkInput.inputValue()
    await page.goto(link)
    await expect(page.getByRole('button', { name: 'Join this channel', exact: true })).toBeEnabled({
      timeout: 60_000,
    })
    await page.screenshot({ path: `test-results/shots/g1-join-${theme}.png`, fullPage: true })
    await page.getByRole('button', { name: 'Join this channel', exact: true }).click()
    await expect(page.getByText('You are following this channel.', { exact: true })).toBeVisible()
    await page.goto('/shared')
    await expect(page.getByText(title, { exact: true })).toBeVisible()
  })
}
