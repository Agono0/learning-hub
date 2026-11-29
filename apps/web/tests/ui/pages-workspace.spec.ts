import { expect, test } from '@playwright/test'

test('page workspace create, edit, lock, trash and restore stay scoped', async ({ page }) => {
  await page.goto('/p')
  page.once('dialog', (d) => d.accept('Browser workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
    timeout: 20000,
  })
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Title', { exact: true }).fill('صفحة عربية / Study')
  await page.getByLabel('Markdown body', { exact: true }).fill('# Heading\n\nStudy notes')
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.locator('p[role=status]')).toHaveText('Page saved.', { timeout: 25000 })
  const directLink = page.url()
  expect(new URL(directLink).pathname).toBe('/p')
  expect(new URL(directLink).searchParams.get('pageId')).toBeTruthy()
  await page.reload()
  await expect(page.getByLabel('Markdown body', { exact: true })).toHaveValue(/Study notes/)
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled page')
  await page.goBack()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('صفحة عربية / Study')
  await page.goForward()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled page')
  await page.goto(directLink)
  await expect(page.getByLabel('Markdown body', { exact: true })).toHaveValue(/Study notes/)
  await page.setViewportSize({ width: 390, height: 844 })
  for (const theme of ['light', 'dark']) {
    await page.evaluate((dark) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', dark)
    }, theme === 'dark')
    await page.screenshot({ path: `ui-screenshots/pages-editor-${theme}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.getByRole('button', { name: 'Lock page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveAttribute('readonly')
  await page.getByRole('button', { name: 'Unlock page', exact: true }).click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Move to trash', exact: true }).click()
  await page.getByText('Trash (1)', { exact: true }).click()
  await page.getByRole('button', { name: 'Restore', exact: true }).click()
  await expect(page.locator('p[role=status]')).toHaveText('Page restored.', { timeout: 25000 })
  await page
    .getByRole('navigation', { name: 'Workspace pages' })
    .getByRole('button', { name: 'صفحة عربية / Study', exact: true })
    .click()
  await expect(page.getByLabel('Markdown body', { exact: true })).toHaveValue(/Study notes/)
})
for (const theme of ['light', 'dark'])
  test(`narrow RTL ${theme} page workspace fits`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.route('**/api/settings', (route) => route.fulfill({ json: { settings: { theme } } }))
    await page.goto('/p')
    await page.evaluate((dark) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', dark)
    }, theme === 'dark')
    await expect(page.getByRole('heading', { name: 'Pages', exact: true })).toBeVisible({
      timeout: 25000,
    })
    await page.screenshot({ path: `ui-screenshots/pages-workspace-${theme}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
