/**
 * Quick switcher, command palette commands and hotkey settings, in a real browser.
 *
 * Keys use Control (Playwright runs Chromium on Linux, where `mod` resolves to Ctrl).
 * Screenshots go to ui-screenshots/commands/ (uploaded by CI with the other UI shots).
 */
import { test, expect, type Page } from '@playwright/test'

const OUT = 'ui-screenshots/commands'

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.documentElement.classList.remove('dark'))
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${OUT}/${name}-light.png` })
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${OUT}/${name}-dark.png` })
  await page.evaluate(() => document.documentElement.classList.remove('dark'))
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.addInitScript(() => window.localStorage.removeItem('lh:hotkeys:v2'))
})

test('Ctrl+O opens the quick switcher and offers to create a note', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+o')
  const dialog = page.getByRole('dialog', { name: 'Quick switcher' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox').fill('Fresh idea')
  await expect(dialog.getByText('Create "Fresh idea"')).toBeVisible()
  await shoot(page, 'quick-switcher')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('the palette lists notes commands with hotkey hints and a > mode', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog', { name: 'Global command palette' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox').fill('>daily')
  await expect(dialog.getByText("Open today's daily note")).toBeVisible()
  await expect(dialog.getByText('Alt+D')).toBeVisible()
  // Commands-only mode hides the navigation groups.
  await expect(dialog.getByText('Browse all decks')).toHaveCount(0)
  await shoot(page, 'palette-commands')
})

test('hotkeys can be recorded, flagged when reserved, and reset', async ({ page }) => {
  await page.goto('/settings')
  await page.waitForLoadState('networkidle')
  const section = page.getByRole('region', { name: 'Hotkeys' })
  await section.scrollIntoViewIfNeeded()
  const row = section.getByRole('listitem').filter({ hasText: 'New note' }).first()

  await row.getByRole('button', { name: /New note: Record/ }).click()
  await page.keyboard.press('Alt+m')
  await expect(row.getByRole('button', { name: /New note: Record/ })).toHaveText('Alt+M')
  await expect(row.getByText('Customized')).toBeVisible()

  // Survives a reload (device-local storage).
  await page.reload()
  await page.waitForLoadState('networkidle')
  const again = page
    .getByRole('region', { name: 'Hotkeys' })
    .getByRole('listitem')
    .filter({ hasText: 'New note' })
    .first()
  await expect(again.getByRole('button', { name: /New note: Record/ })).toHaveText('Alt+M')

  // A browser-reserved combo is refused with a visible reason.
  await again.getByRole('button', { name: /New note: Record/ }).click()
  await page.keyboard.press('Control+w')
  await expect(again.getByRole('alert')).toContainText('reserves')
  await shoot(page, 'settings-hotkeys')

  await again.getByRole('button', { name: /New note: Reset/ }).click()
  await expect(again.getByRole('button', { name: /New note: Record/ })).toHaveText('Alt+N')
})
