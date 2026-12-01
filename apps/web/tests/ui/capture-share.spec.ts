/**
 * /capture/share (L6c): a shared link with tracking in it, then a pasted shortened link, in English
 * and Arabic RTL, light and dark. Checks the cleaned address, the large host with its warning as
 * text, the page not overflowing sideways, and writes one screenshot per look. No workspace is
 * created and nothing is saved.
 */
import { test, expect } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const SHARE =
  '/capture/share?title=Great%20article&text=Worth%20reading%20https%3A%2F%2Fexample.com%2Fa%3Futm_source%3Dx'

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`
  test(`share target and scan check (${name})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await prepare(page, look)
    await page.goto(SHARE)
    await applyLook(page, look)
    if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByText('https://example.com/a', { exact: true })).toBeVisible()
    await page.locator('textarea').nth(1).fill('https://bit.ly/abc')
    await expect(page.getByText('bit.ly', { exact: true })).toBeVisible()
    // The fixed bottom bar would cover the warning list in a full-page capture; hide it for the shot.
    await page.addStyleTag({ content: 'nav { visibility: hidden !important; }' })
    await expect(
      page.getByText('Shortened link', { exact: false }).or(page.getByText('رابط مختصر')),
    ).toBeVisible()
    await page.screenshot({ path: shotPath('capture-share', 'scan-warning', look), fullPage: true })
    expect(await fitsViewport(page)).toBe(true)
  })
}

test('a blocked scheme is not offered for saving or opening', async ({ page }) => {
  await prepare(page, LOOKS[0]!)
  await page.goto('/capture/share')
  await page.locator('textarea').first().fill('javascript:alert(1)')
  await expect(page.getByText('This code starts with a scheme')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open link' })).toHaveCount(0)
})
