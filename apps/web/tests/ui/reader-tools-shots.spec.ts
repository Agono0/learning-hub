import { expect, test } from '@playwright/test'

/**
 * Visual capture of /reading/tools in light mode, at desktop and phone widths,
 * with content and empty. Not an assertion suite: it exists to produce screenshots
 * that a person (or an agent) can look at, and it fails loudly if the page throws.
 */
const SHOTS: { path: string; width: number; height: number; name: string }[] = [
  { path: '/reading/tools', width: 1280, height: 900, name: 'content-1280' },
  { path: '/reading/tools', width: 390, height: 844, name: 'content-390' },
  { path: '/reading/tools?state=empty', width: 1280, height: 900, name: 'empty-1280' },
  { path: '/reading/tools?state=empty', width: 390, height: 844, name: 'empty-390' },
]

for (const shot of SHOTS) {
  test(`capture ${shot.name}`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.setViewportSize({ width: shot.width, height: shot.height })
    await page.goto(shot.path, { waitUntil: 'load' })
    await expect(page.getByRole('heading', { name: 'Reader tools', level: 1 })).toBeVisible({
      timeout: 420_000,
    })
    await page.waitForTimeout(800)
    await page.screenshot({ path: `/tmp/shots/${shot.name}.png`, fullPage: true })
    expect(errors, errors.join('\n')).toHaveLength(0)
  })
}
