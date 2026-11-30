import { expect, test } from '@playwright/test'
const path = '/dev/accessibility-controls'
test('field errors keep hints, focus summary on submit, and focus linked control', async ({
  page,
}) => {
  await page.goto(path)
  const validate = page.getByRole('button', { name: 'Validate fixture', exact: true })
  // Dev server: a click before React attaches submits the form natively and reloads the page, so
  // wait until the button carries its React props (hydrated) before the first submit.
  await expect
    .poll(() =>
      validate.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactProps'))),
    )
    .toBe(true)
  await validate.click()
  const summary = page.getByRole('region', { name: '1 errors / أخطاء' })
  await expect(summary).toBeFocused()
  await summary.getByRole('link').click()
  const input = page.locator('#fixture-name')
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute(
    'aria-describedby',
    'fixture-external fixture-name-hint fixture-name-error',
  )
  await expect(input).toHaveAttribute('aria-required', 'true')
  await input.fill('أحمد Ahmed 12')
  await expect(input).toBeFocused()
  await page.getByRole('button', { name: 'Validate fixture', exact: true }).click()
  await expect(page.getByText('Fixture valid. No data submitted.')).toBeVisible()
  await expect(input).toHaveValue('أحمد Ahmed 12')
})
test('tabs skip disabled, have one stop, support boundaries and inherited RTL changes', async ({
  page,
}) => {
  await page.goto(path)
  const tabs = page.getByRole('tablist', { name: 'Arabic and English tabs' })
  await page.getByRole('button', { name: 'Before tabs', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(tabs.getByRole('tab', { name: 'الأول First', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(tabs.getByRole('tab', { name: 'الثاني Second', exact: true })).toBeFocused()
  await page.keyboard.press('End')
  await expect(tabs.getByRole('tab', { name: 'الأخير Last', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'After tabs', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Switch direction', exact: true }).click()
  await tabs.getByRole('tab', { name: 'الأول First', exact: true }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(tabs.getByRole('tab', { name: 'الثاني Second', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Toggle middle item', exact: true }).click()
  await expect(tabs.locator('[tabindex="0"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Toggle all disabled', exact: true }).click()
  await expect(tabs.locator('[tabindex="0"]')).toHaveCount(0)
})
test('toolbar tracks identity across removal and leaves disabled items out of the tab sequence', async ({
  page,
}) => {
  await page.goto(path)
  const toolbar = page.getByRole('toolbar', { name: 'Arabic and English toolbar' })
  await toolbar.getByRole('button', { name: 'الأول First', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(toolbar.getByRole('button', { name: 'الثاني Second', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Toggle middle item', exact: true }).click()
  await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Toggle middle item', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Switch direction', exact: true }).click()
  await toolbar.getByRole('button', { name: 'الأول First', exact: true }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(toolbar.getByRole('button', { name: 'الأخير Last', exact: true })).toBeFocused()
})
for (const theme of ['light', 'dark'])
  test(`RTL narrow ${theme} controls and mixed text are readable`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.route('**/api/settings', (route) => route.fulfill({ json: { settings: { theme } } }))
    await page.goto(path)
    await page.waitForTimeout(500)
    await page.evaluate((dark) => {
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    }, theme === 'dark')
    await page.getByRole('button', { name: 'Switch direction', exact: true }).click()
    await page.getByRole('button', { name: 'Validate fixture', exact: true }).click()
    await expect(page.locator('#fixture-mixed')).toHaveAttribute('dir', 'auto')
    await expect(page.locator('#fixture-code')).toHaveAttribute('dir', 'ltr')
    await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark)/)
    await page.getByRole('tablist').scrollIntoViewIfNeeded()
    await page.screenshot({ path: `ui-screenshots/controls-rtl-${theme}.png` })
    await page.locator('#fixture-name').scrollIntoViewIfNeeded()
    await page.screenshot({ path: `ui-screenshots/controls-rtl-fields-${theme}.png` })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })
test('desktop RTL and large text do not introduce page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 })
  await page.goto(path)
  await page.getByRole('button', { name: 'Switch direction', exact: true }).click()
  await page.getByRole('button', { name: 'Toggle large text', exact: true }).click()
  await page.screenshot({ path: 'ui-screenshots/controls-rtl-desktop.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
})
