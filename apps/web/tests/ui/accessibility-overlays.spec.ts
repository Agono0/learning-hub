import { expect, test } from '@playwright/test'
const path = '/dev/accessibility-overlays'
test('menu opening, arrows, boundaries, typeahead, action and Escape restore focus', async ({
  page,
}) => {
  await page.goto(path)
  const trigger = page.getByRole('button', { name: 'Fixture actions', exact: true })
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  const menu = page.getByRole('menu', { name: 'Fixture actions' })
  await expect(menu.getByRole('menuitem', { name: 'Alpha', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: 'أَلْف / Arabic', exact: true })).toBeFocused()
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'Bravo', exact: true })).toBeFocused()
  await page.keyboard.press('Home')
  // Chromium automation cannot map Arabic characters to physical keys. Dispatch
  // layout-produced key values explicitly; this does not certify a real Arabic IME.
  for (const key of 'الف') await menu.dispatchEvent('keydown', { key })
  await expect(menu.getByRole('menuitem', { name: 'أَلْف / Arabic', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Selected action: Arabic', { exact: true })).toBeVisible()
  await expect(trigger).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(menu.getByRole('menuitem', { name: 'Bravo', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(trigger).toBeFocused()
})
test('menu Tab and outside focus leave without restoration; empty/all-disabled cannot activate', async ({
  page,
}) => {
  await page.goto(path)
  const trigger = page.getByRole('button', { name: 'Fixture actions', exact: true })
  await trigger.click()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'After menu', exact: true })).toBeFocused()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.getByRole('button', { name: 'Toggle disabled menu items', exact: true }).click()
  await trigger.click()
  await expect(page.getByRole('menu').locator('[tabindex="0"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'After menu', exact: true }).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.getByRole('button', { name: 'Toggle empty menu', exact: true }).click()
  await trigger.click()
  await expect(page.getByRole('menuitem')).toHaveCount(0)
})
test('inline close callbacks do not reset input focus on rerender', async ({ page }) => {
  await page.goto(path)
  await page.getByRole('button', { name: 'Open modal', exact: true }).click()
  const input = page.getByLabel('Stable text', { exact: true })
  await input.fill('أحمد text')
  await page.waitForTimeout(100)
  await expect(input).toBeFocused()
  await input.press('End')
  await input.pressSequentially('123')
  await expect(input).toHaveValue('أحمد text123')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Open modal', exact: true })).toBeFocused()
})
test('nested sheet owns Escape, traps focus, and preserves outer scroll lock and opener', async ({
  page,
}) => {
  await page.goto(path)
  await page.getByRole('button', { name: 'Open modal', exact: true }).click()
  await page.getByRole('button', { name: 'Open nested sheet', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Inner sheet / ورقة', exact: true })
  await expect(sheet).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close inner sheet', exact: true })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Finish sheet', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Close inner sheet', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Open nested sheet', exact: true })).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
})
test('focus cycling skips hidden and negative-tabindex controls; empty trap handles Tab', async ({
  page,
}) => {
  await page.goto(path)
  await page.getByRole('button', { name: 'Open modal', exact: true }).click()
  // The dialog moves focus to its first control when it mounts. Waiting for that here keeps the
  // Tab below a test of the wrap-around rather than a race with the mount focus: without it, a
  // loaded runner can press Tab before the focus scope is attached and focus leaves the dialog.
  await expect(page.getByRole('button', { name: 'Close outer dialog', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Outer last', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Close outer dialog', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Toggle empty trap', exact: true }).click()
  await page.waitForTimeout(30)
  await page.keyboard.press('Tab')
  await expect(
    page.getByText('No interactive controls. Escape exits.', { exact: true }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(
    page.getByText('No interactive controls. Escape exits.', { exact: true }),
  ).toHaveCount(0)
})
for (const theme of ['light', 'dark'])
  test(`narrow RTL ${theme} sheet remains readable`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.route('**/api/settings', (route) => route.fulfill({ json: { settings: { theme } } }))
    await page.goto(path)
    await page.waitForTimeout(400)
    await page.evaluate(
      (dark) => document.documentElement.classList.toggle('dark', dark),
      theme === 'dark',
    )
    await page.getByRole('button', { name: 'Switch direction', exact: true }).click()
    await page.getByRole('button', { name: 'Open sheet', exact: true }).click()
    await expect(
      page.getByRole('dialog', { name: 'Inner sheet / ورقة', exact: true }),
    ).toBeVisible()
    await page.waitForTimeout(350)
    await page.screenshot({ path: `ui-screenshots/overlays-sheet-${theme}.png` })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })
