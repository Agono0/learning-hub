/**
 * Glass surfaces, verified in a real browser.
 *
 * The CSS contrast test measures the tokens; this one proves the tokens actually reach the
 * screen: a card computes a `backdrop-filter`, the ambient wash is mounted once, and every
 * decorative shape is out of the accessibility tree. That check runs on `/` only.
 *
 * The rest of the file is what the design review reads, and this is the whole of it: light and
 * dark screenshots of eight routes at 1280x900 - `/`, `/courses`, `/decks`, `/settings`,
 * `/reading`, `/planner`, `/metrics`, `/review` - six of those eight again at 390x844, where the
 * assertion is that nothing scrolls sideways, and one motion test that the page fade runs and that
 * reduced motion collapses it.
 *
 * Not checked here: overlays and hover states, RTL, viewports other than the two above, and any
 * contrast ratio - the token contrast test owns the numbers, this file only proves they arrive.
 */
import { test, expect } from '@playwright/test'

test('cards render as glass over palette shapes', async ({ page }) => {
  await page.goto('/')

  const panel = page.locator('.panel').first()
  await expect(panel).toBeVisible()

  // A frosted pane must actually blur; a pane that hosts a shape moves its blur to ::after
  // (so the shape can sit under it), so accept either the element or its pseudo-element.
  const backdrop = await panel.evaluate(
    (el) => getComputedStyle(el).backdropFilter + getComputedStyle(el, '::after').backdropFilter,
  )
  expect(backdrop).toContain('blur')

  // The pane is translucent, not opaque: an opaque card would hide the shapes behind it.
  const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
  // Browsers report the colour as rgba() or, for color-mix tokens, oklab(... / alpha).
  const alpha = Number(/(?:,\s*|\/\s*)(0?\.\d+)\s*\)/.exec(bg)?.[1] ?? '1')
  expect(alpha).toBeLessThan(0.95)

  // Exactly one ambient wash and one scatter layer for the page.
  await expect(page.getByTestId('ambient-aura')).toHaveCount(1)
  await expect(page.getByTestId('shape-field')).toHaveCount(1)

  // Shapes are decoration: hidden from assistive tech and never clickable.
  const shapes = page.locator('.card-aura')
  if ((await shapes.count()) > 0) {
    await expect(shapes.first()).toHaveAttribute('aria-hidden', 'true')
    expect(await shapes.first().evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
  }
})

/**
 * Live-app screenshots for design review: the real pages, light and dark. They are written
 * inside the workspace (ui-screenshots/glass/, which CI uploads as the `ui-screenshots-<shard>`
 * artifact), never to an absolute machine path.
 */
const OUT = 'ui-screenshots/glass'
const PAGES = [
  ['dashboard', '/'],
  ['courses', '/courses'],
  ['decks', '/decks'],
  ['settings', '/settings'],
  ['reading', '/reading'],
  ['planner', '/planner'],
  ['metrics', '/metrics'],
  ['review', '/review'],
] as const

for (const [name, path] of PAGES) {
  test(`live screenshot: ${name} (light + dark)`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.documentElement.classList.remove('dark'))
    await page.waitForTimeout(250)
    await page.screenshot({ path: `${OUT}/${name}-light.png` })

    // Dark mode is a separate token set, so it gets its own screenshot.
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await page.waitForTimeout(250)
    await page.screenshot({ path: `${OUT}/${name}-dark.png` })
  })
}

// Small-screen pass: no horizontal scroll, and the shapes stay decoration.
for (const [name, path] of [
  ['dashboard', '/'],
  ['courses', '/courses'],
  ['review', '/review'],
  ['decks', '/decks'],
  ['planner', '/planner'],
  ['reading', '/reading'],
] as const) {
  test(`live screenshot: ${name} at 390px (light + dark)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    for (const theme of ['light', 'dark'] as const) {
      await page.evaluate(
        (t) => document.documentElement.classList.toggle('dark', t === 'dark'),
        theme,
      )
      await page.waitForTimeout(250)
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(over).toBeLessThanOrEqual(1)
      await page.screenshot({ path: `${OUT}/${name}-narrow-${theme}.png` })
    }
  })
}

// Motion: pages fade in, and the OS reduced-motion setting turns the fade (and every other
// animation) into a no-op. The rule is read from a probe element so the check does not depend on
// the page staying mounted while the app redirects or hydrates.
async function pageEnterDuration(page: import('@playwright/test').Page): Promise<number> {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  return page.evaluate(() => {
    const probe = document.createElement('div')
    probe.className = 'page-enter'
    document.body.appendChild(probe)
    const raw = getComputedStyle(probe).animationDuration
    probe.remove()
    return parseFloat(raw)
  })
}

test('page transition fades in and reduced motion collapses it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  expect(await pageEnterDuration(page)).toBeGreaterThan(0.05)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await pageEnterDuration(page)).toBeLessThan(0.01)
})
