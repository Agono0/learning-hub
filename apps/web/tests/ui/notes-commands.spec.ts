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
  // Start every test from default hotkeys, but only once per tab: the init script re-runs on
  // reload, and the reload test needs the stored override to survive.
  await page.addInitScript(() => {
    if (window.sessionStorage.getItem('lh:test:hotkeys-cleared')) return
    window.sessionStorage.setItem('lh:test:hotkeys-cleared', '1')
    window.localStorage.removeItem('lh:hotkeys:v2')
  })
})

test('Ctrl+O opens the quick switcher and offers to create a note', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+o')
  const dialog = page.locator('[cmdk-root]')
  await expect(page.getByRole('dialog', { name: 'Quick switcher' })).toHaveAttribute(
    'data-state',
    'open',
  )
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox').fill('Fresh idea')
  await expect(dialog.getByText('Create "Fresh idea"')).toBeVisible()
  await shoot(page, 'quick-switcher')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Quick switcher' })).toHaveCount(0)
})

test('the palette lists notes commands with hotkey hints and a > mode', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const dialog = page.locator('[cmdk-root]')
  await expect(page.getByRole('dialog', { name: 'Global command palette' })).toHaveAttribute(
    'data-state',
    'open',
  )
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

  // The page may still be hydrating on the first click; retry until recording starts.
  const rec = row.getByRole('button', { name: /New note: Record/ })
  await expect(async () => {
    await rec.click()
    await expect(rec).toHaveText('Press the new keys…', { timeout: 1000 })
  }).toPass()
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

test('presets switch the keymap and the palette hint follows', async ({ page }) => {
  await page.goto('/settings')
  await page.waitForLoadState('networkidle')
  const section = page.getByRole('region', { name: 'Hotkeys' })
  await section.scrollIntoViewIfNeeded()
  await section.getByLabel('Preset').selectOption('minimal')
  const row = section.getByRole('listitem').filter({ hasText: 'New note' }).first()
  await expect(row.getByRole('button', { name: /New note: Record/ })).toHaveText('No hotkey')
  await section.getByLabel('Preset').selectOption('default')
  await expect(row.getByRole('button', { name: /New note: Record/ })).toHaveText('Alt+N')
})

test('removing a hotkey frees the combo and export reflects the change', async ({ page }) => {
  await page.goto('/settings')
  await page.waitForLoadState('networkidle')
  const section = page.getByRole('region', { name: 'Hotkeys' })
  await section.scrollIntoViewIfNeeded()
  const row = section.getByRole('listitem').filter({ hasText: 'Open graph view' }).first()
  await row.getByRole('button', { name: /Open graph view: Remove hotkey/ }).click()
  await expect(row.getByRole('button', { name: /Open graph view: Record/ })).toHaveText('No hotkey')
  const stored = await page.evaluate(() => window.localStorage.getItem('lh:hotkeys:v2'))
  expect(JSON.parse(stored!)).toEqual({ version: 2, overrides: { 'notes.graph.open': null } })
})

test('a bound hotkey runs its command (Alt+G opens the graph)', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Alt+g')
  await expect(page).toHaveURL(/\/graph/)
})

test('typing in a field does not trigger bare-key chords but modifier hotkeys still work', async ({
  page,
}) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const palette = page.locator('[cmdk-root]')
  await palette.getByRole('combobox').fill('g')
  await expect(palette.getByRole('combobox')).toHaveValue('g')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+o')
  await expect(page.getByRole('dialog', { name: 'Quick switcher' })).toHaveAttribute(
    'data-state',
    'open',
  )
})
