/**
 * The reading shelf rail at 360 says it scrolls, and the bar keeps its own background.
 *
 * `tests/scroller-cue.test.ts` holds the source line: no file owns a bare `overflow-x-auto` without
 * declaring it. That gate cannot see the two things this change turns on, which are both pixels: the
 * element that carries the mask has to be the one that actually scrolls, and the bar around it has
 * to keep its `bg-white/95`, its `backdrop-blur` and its safe-area padding instead of fading at its
 * own edge. happy-dom has no layout, so `scrollWidth` there is always 0 and every assertion about
 * overflow is vacuous; this runs in Chromium at a phone width with the app's own stylesheet.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/reading-rails-360.mjs
 */
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

/** Apply a mode the way the app shell does. */
const look = (page, theme) =>
  page.evaluate((t) => {
    document.documentElement.classList.toggle('dark', t === 'dark')
    document.documentElement.style.colorScheme = t
    document.documentElement.dir = 'ltr'
  }, theme)

/** The rail the reader swipes, and the bar it sits in. */
const readRail = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Shelf"]')
    const scroller = nav?.querySelector('[data-scroller]')
    if (!nav || !scroller) return null
    const rail = getComputedStyle(scroller)
    const bar = getComputedStyle(nav)
    return {
      overflow: scroller.scrollWidth - scroller.clientWidth,
      railMask: rail.maskImage || rail.webkitMaskImage || 'none',
      barMask: bar.maskImage || bar.webkitMaskImage || 'none',
      barBackground: bar.backgroundColor,
      chips: scroller.querySelectorAll('li').length,
      railIsScroller: scroller.classList.contains('overflow-x-auto'),
    }
  })

const mount = (page, theme) =>
  page.evaluate((t) => {
    window.__mountReading({ variant: 'b', lang: 'en', state: 'picked' })
    document.documentElement.classList.toggle('dark', t === 'dark')
    document.documentElement.style.colorScheme = t
    document.documentElement.dir = 'ltr'
  }, theme)

const assertRail = (rail, check, where) => {
  check(rail !== null, `${where}: no shelf rail found`)
  if (!rail) return
  check(rail.chips > 2, `${where}: fixture has ${rail.chips} chips, too few to overflow`)
  check(rail.railIsScroller, `${where}: the rail is not the scroller`)
  check(rail.overflow > 0, `${where}: the rail does not overflow (${rail.overflow}px)`)
  check(rail.railMask !== 'none', `${where}: the scroller carries no fade mask`)
  check(rail.barMask === 'none', `${where}: the bar itself is masked (${rail.barMask})`)
  check(
    rail.barBackground !== 'rgba(0, 0, 0, 0)',
    `${where}: the bar has no background (${rail.barBackground})`,
  )
}

export default {
  entry: 'apps/web/tests/browser/entries/reading-directions.tsx',
  viewport: { width: 360, height: 780 },
  external: ['better-sqlite3'],
  steps: [
    {
      name: 'the shelf rail at 360 in light',
      run: async ({ page, check }) => {
        await page.addStyleTag({ content: APP_CSS })
        await page.setViewportSize({ width: 360, height: 780 })
        await mount(page, 'light')
        await page.waitForSelector('nav[aria-label="Shelf"]')
        await page.waitForTimeout(250)
        assertRail(await readRail(page), check, 'light')
      },
    },
    {
      name: 'the shelf rail at 360 in dark',
      run: async ({ page, check }) => {
        await mount(page, 'dark')
        await page.waitForTimeout(250)
        assertRail(await readRail(page), check, 'dark')
      },
    },
  ],
}
