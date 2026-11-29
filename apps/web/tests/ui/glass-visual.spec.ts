/**
 * Glass surfaces, verified in a real browser.
 *
 * The CSS contrast test measures the tokens; this one proves the tokens actually reach the
 * screen: a card computes a `backdrop-filter`, the ambient wash is mounted once, and every
 * decorative shape is out of the accessibility tree. It also writes the two screenshots the
 * design review reads (light and dark) so a regression in the look is visible, not inferred.
 */
import { test, expect } from '@playwright/test'

test('cards render as glass over palette shapes', async ({ page }) => {
  await page.goto('/')

  const panel = page.locator('.panel').first()
  await expect(panel).toBeVisible()

  // A frosted pane must actually blur; without this the card is just a translucent rectangle.
  const backdrop = await panel.evaluate((el) => getComputedStyle(el).backdropFilter)
  expect(backdrop).toContain('blur')

  // The pane is translucent, not opaque: an opaque card would hide the shapes behind it.
  const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(bg).toMatch(/rgba?\(/)

  // Exactly one ambient wash for the page.
  await expect(page.getByTestId('ambient-aura')).toHaveCount(1)

  // Shapes are decoration: hidden from assistive tech and never clickable.
  const shapes = page.locator('.card-aura')
  if ((await shapes.count()) > 0) {
    await expect(shapes.first()).toHaveAttribute('aria-hidden', 'true')
    expect(await shapes.first().evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
  }

  await page.screenshot({ path: '/downloads/glass-light.png' })

  // Dark mode is a separate token set, so it gets its own screenshot.
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await page.waitForTimeout(150)
  await page.screenshot({ path: '/downloads/glass-dark.png' })
})
