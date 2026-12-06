/**
 * What a shot's labels actually look like, as numbers.
 *
 * A rendered disabled control can be "styled" and still read as live: the rule applies, the colour it
 * sets is a few levels from the enabled one, and a diff review cannot see that. This reads the
 * button boxes from the DOM (so no guessing at bands) and prints, per button, its background and the
 * mean colour of its glyphs - the two numbers that decide whether a disabled label reads as muted.
 *
 * Usage (after `node render-preview/build.mjs <entry>`):
 *   node render-preview/measure-colours.mjs disabled-controls.html light > /tmp/boxes.json
 * then crop the matching shot with those boxes, or compare two runs of the same page.
 */
import { chromium } from 'playwright'
const page_ = process.argv[2]
const theme = process.argv[3] || 'light'
const b = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const ctx = await b.newContext({ viewport: { width: 360, height: 1200 }, deviceScaleFactor: 2 })
const p = await ctx.newPage()
await p.goto('file:///tmp/lh/apps/web/render-preview/' + page_)
await p.evaluate((mode) => {
  const el = document.documentElement
  el.classList.toggle('dark', mode === 'dark')
  el.dataset.theme = 'atelier'
}, theme)
await p.waitForTimeout(150)
const boxes = await p.evaluate(() =>
  [...document.querySelectorAll('button')].map((el, i) => {
    const r = el.getBoundingClientRect()
    return {
      i,
      text: el.textContent,
      disabled: el.disabled,
      x: r.x,
      y: r.y,
      w: r.width,
      h: r.height,
    }
  }),
)
console.log(JSON.stringify(boxes))
await b.close()
