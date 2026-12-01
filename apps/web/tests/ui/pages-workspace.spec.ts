import { expect, test, type Page } from '@playwright/test'

/** The page body is the block surface: one row per block, the first row on an empty page. */
const pageBlocks = (page: Page) => page.getByRole('region', { name: 'Page blocks', exact: true })

async function writeBody(page: Page, text: string) {
  const row = page.getByRole('textbox', { name: 'paragraph block', exact: true }).first()
  await row.fill(text)
  await row.press('Enter')
  await expect(pageBlocks(page)).toContainText(text)
}

test('page workspace create, edit, lock, trash and restore stay scoped', async ({ page }) => {
  await page.goto('/p', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Browser workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
    timeout: 20000,
  })
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Page icon', { exact: true }).fill('📚')
  await page.getByLabel('Title', { exact: true }).fill('صفحة عربية / Study')
  await writeBody(page, 'Study notes')
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.getByTestId('page-notice')).toHaveText('Page saved.', { timeout: 25000 })
  const directLink = page.url()
  expect(new URL(directLink).pathname).toBe('/p')
  expect(new URL(directLink).searchParams.get('pageId')).toBeTruthy()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(pageBlocks(page)).toContainText('Study notes', { timeout: 25000 })
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled page', {
    timeout: 25000,
  })
  await page.evaluate(() => window.history.back())
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('صفحة عربية / Study', {
    timeout: 25000,
  })
  await page.evaluate(() => window.history.forward())
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled page', {
    timeout: 25000,
  })
  await page.goto(directLink, { waitUntil: 'domcontentloaded' })
  await expect(pageBlocks(page)).toContainText('Study notes', { timeout: 25000 })
  const tree = page.getByRole('tree', { name: 'Page tree', exact: true })
  await tree.focus()
  await page.keyboard.press('Home')
  await expect(tree).toHaveAttribute('aria-activedescendant', /page-tree-/)
  await page.getByLabel('Find a page', { exact: true }).fill('لا توجد')
  await expect(page.getByText('No matching pages.', { exact: true })).toBeVisible()
  await page.getByLabel('Find a page', { exact: true }).fill('')
  await page.getByLabel('Title', { exact: true }).fill('Unsaved')
  // Leaving to the earlier document entry raises the browser's beforeunload prompt.
  page.once('dialog', (d) => d.dismiss())
  await page.evaluate(() => window.history.back())
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Unsaved')
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.getByTestId('page-notice')).toHaveText('Page saved.')
  await page.getByLabel('Title', { exact: true }).fill('صفحة عربية / Study')
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.getByTestId('page-notice')).toHaveText('Page saved.')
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
  await page.getByRole('button', { name: 'Move to trash', exact: true }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Move to trash', exact: true })
    .click()
  await page.getByText('Trash (1)', { exact: true }).click()
  await page.getByRole('button', { name: 'Restore', exact: true }).click()
  await expect(page.getByTestId('page-notice')).toHaveText('Page restored.', { timeout: 25000 })
  await page
    .getByRole('navigation', { name: 'Workspace pages' })
    .getByRole('button', { name: '📚 صفحة عربية / Study', exact: true })
    .click()
  await expect(pageBlocks(page)).toContainText('Study notes', { timeout: 25000 })
})
for (const theme of ['light', 'dark'])
  test(`narrow RTL ${theme} page workspace fits`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.route('**/api/settings', (route) => route.fulfill({ json: { settings: { theme } } }))
    await page.goto('/p', { waitUntil: 'domcontentloaded' })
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
