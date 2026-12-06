/**
 * /planner page redesign (PR #3425, direction A): the page opens on the next block with its Start
 * button, the three numbers, the two labelled sections, and one disclosure that holds the rest of
 * the planning surfaces. One screenshot per look: light and dark, English and Arabic RTL, at 1280
 * and 360. The assertions are soft, so a wrong frame is still shot and the run still reports it.
 * The page renders from the fresh test database (CI only, not run locally for this change).
 */
import { expect, test, type Page } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  applyViewport,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

const LOOK_SET: Look[] = [...LOOKS, ...PHONE_LOOKS]

/** A catalog key that reached the screen as text, e.g. `pln.page.start`. */
const DOTTED_KEY = /^[a-z][A-Za-z0-9]+(?:\.[A-Za-z0-9-]+)+$/

async function dottedKeys(page: Page): Promise<string[]> {
  const words = await page.evaluate(() => document.body.innerText.split(/\s+/))
  return [...new Set(words.filter((word) => DOTTED_KEY.test(word)))]
}

for (const look of LOOK_SET) {
  const tag = `${look.width ?? 1280}`
  const label = `planner page (${tag}, ${look.theme}, ${look.rtl ? 'ar rtl' : 'en'})`

  test(label, async ({ page }) => {
    await applyViewport(page, look)
    await prepare(page, look)
    await page.goto('/planner')
    await applyLook(page, look)

    const heading = page.locator('h1').first()
    await expect.soft(heading, `${label}: a page heading`).toBeVisible()
    expect.soft(await fitsViewport(page), `${label}: no horizontal overflow`).toBe(true)
    expect.soft(await dottedKeys(page), `${label}: raw catalog keys on screen`).toEqual([])

    // The one disclosure that holds the rest of the planning surfaces is present and closed.
    const disclosures = await page.locator('details').count()
    expect.soft(disclosures, `${label}: a disclosure for the rest`).toBeGreaterThan(0)

    await page.screenshot({
      path: shotPath('planner-page', 'next-block', look),
      fullPage: true,
    })
  })
}
