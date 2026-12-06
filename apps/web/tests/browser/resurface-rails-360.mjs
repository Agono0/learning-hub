/**
 * The resurface queue strip at 360 says it scrolls, in both modes.
 *
 * Same reason as `reading-rails-360.mjs`: the gate sees the class, this sees the layout. Here the
 * scroller wraps the `nav`, so the check also proves the landmark survived the wrapper and that the
 * element carrying the mask is the one whose `scrollWidth` is larger than its `clientWidth`.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/resurface-rails-360.mjs
 */
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

const mount = (page, theme) =>
  page.evaluate((t) => {
    window.__mountResurface({ variant: 'b', lang: 'en', state: 'picked' })
    document.documentElement.classList.toggle('dark', t === 'dark')
    document.documentElement.style.colorScheme = t
    document.documentElement.dir = 'ltr'
  }, theme)

/**
 * The fixture holds two excerpts, and two chips fit a 360 card, so the strip cannot overflow from
 * the data alone. This appends copies of the real chip markup until the strip is wider than its box:
 * the cue is a property of the scroller, not of how many items today's queue happens to hold.
 */
const widen = (page) =>
  page.evaluate(() => {
    const nav = document.querySelector('[data-scroller] nav')
    if (!nav) return
    const chips = Array.from(nav.children)
    for (const chip of chips.slice(0, 3)) {
      const clone = chip.cloneNode(true)
      clone.setAttribute('data-cloned', 'true')
      nav.appendChild(clone)
    }
  })

const readStrip = (page) =>
  page.evaluate(() => {
    const scroller = document.querySelector('[data-scroller]')
    const nav = scroller?.querySelector('nav')
    if (!scroller || !nav) return null
    const rail = getComputedStyle(scroller)
    return {
      overflow: scroller.scrollWidth - scroller.clientWidth,
      mask: rail.maskImage || rail.webkitMaskImage || 'none',
      navLabel: nav.getAttribute('aria-label'),
      chips: nav.querySelectorAll('span').length,
      railIsScroller: scroller.classList.contains('overflow-x-auto'),
    }
  })

const assertStrip = (strip, check, where) => {
  check(strip !== null, `${where}: no queue strip found`)
  if (!strip) return
  check(strip.railIsScroller, `${where}: the strip is not the scroller`)
  check(strip.navLabel !== null, `${where}: the nav lost its label`)
  check(strip.chips > 3, `${where}: fixture has ${strip.chips} chips, too few to overflow`)
  check(strip.overflow > 0, `${where}: the strip does not overflow (${strip.overflow}px)`)
  check(strip.mask !== 'none', `${where}: the scroller carries no fade mask`)
}

export default {
  entry: 'apps/web/tests/browser/entries/reading-resurface.tsx',
  viewport: { width: 360, height: 780 },
  external: ['better-sqlite3'],
  steps: [
    {
      name: 'the queue strip at 360 in light',
      run: async ({ page, check }) => {
        await page.addStyleTag({ content: APP_CSS })
        await page.setViewportSize({ width: 360, height: 780 })
        await mount(page, 'light')
        await page.waitForSelector('[data-scroller] nav')
        await widen(page)
        await page.waitForTimeout(250)
        assertStrip(await readStrip(page), check, 'light')
      },
    },
    {
      name: 'the queue strip at 360 in dark',
      run: async ({ page, check }) => {
        await mount(page, 'dark')
        await widen(page)
        await page.waitForTimeout(250)
        assertStrip(await readStrip(page), check, 'dark')
      },
    },
  ],
}
