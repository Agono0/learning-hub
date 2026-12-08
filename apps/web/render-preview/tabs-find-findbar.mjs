#!/usr/bin/env node
/**
 * The browser check for #3836: does a real browser reveal an inactive tab panel, and does the block
 * switch to it, or does the page end up with two panels open?
 *
 * Run it with a display and a window manager substitute:
 *
 *   cd apps/web
 *   node render-preview/build.mjs tabs-find --no-css
 *   xvfb-run -a node render-preview/tabs-find-findbar.mjs
 *
 * It exits non-zero unless the reveal and the switch both happened.
 *
 * Why headed and why xdotool: headless Chromium cannot drive find-in-page. This build has no
 * `Page.findInPage` CDP command, and `window.find()` reports the match without performing the
 * reveal, so a headless run shows nothing happening and reads as "the feature is broken". The find
 * bar is browser UI, outside the page's renderer, so the keys have to go to the window: Xvfb gives
 * the browser a display, `xdotool` types ctrl+f and the word into it. The page is a `file://`
 * document, so no server is involved.
 *
 * The page is `tabs-find.html`, which loads `tabs-find-bundle.js` from `tabs-find-entry.tsx`: the
 * real `TabsBlock`, three tabs, and the word `needle` in the second one.
 */
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { chromium } from 'playwright'

const here = import.meta.dirname
const url = `file://${path.join(here, 'tabs-find.html')}`
const NEEDLE = 'needle'
const TITLE = 'tabs block'

const browser = await chromium.launch({
  channel: 'chromium',
  headless: false,
  args: ['--no-sandbox', '--disable-gpu'],
})
const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
await page.goto(url)
await page.waitForSelector('[role="tabpanel"]')
await page.bringToFront()

const read = () =>
  page.evaluate(() => ({
    selected: [...document.querySelectorAll('[role="tab"]')].map((tab) =>
      tab.getAttribute('aria-selected'),
    ),
    hidden: [...document.querySelectorAll('[role="tabpanel"]')].map((panel) =>
      panel.getAttribute('hidden'),
    ),
    shown: (document.body.innerText || '').replace(/\s+/g, ' ').trim(),
  }))

const before = await read()

/** The keys go to the browser window, not to the page: the find bar is browser UI. */
const xdo = (...args) => execFileSync('xdotool', args, { encoding: 'utf8' }).trim()
const windowId = xdo('search', '--sync', '--name', TITLE).split('\n')[0]
xdo('windowfocus', '--sync', windowId)
xdo('key', '--clearmodifiers', 'ctrl+f')
await page.waitForTimeout(500)
xdo('type', '--delay', '120', NEEDLE)

let after = before
let waited = 0
while (waited < 20000) {
  await page.waitForTimeout(250)
  waited += 250
  after = await read()
  if (after.selected[1] === 'true' || after.selected[2] === 'true') break
}

const out = path.join(here, 'tabs-find-findbar.png')
// Wait for the vendored faces before the pixels are taken (#8044): a shot that races
// the font load is the right family at the wrong weight, which looks entirely right.
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: out, fullPage: true })
console.log(
  JSON.stringify({ version: browser.version(), before, after, waitedMs: waited, out, errors }, null, 2),
)
await browser.close()

const revealed = after.hidden.filter((value) => value === null).length === 1
const switched = after.selected[1] === 'true' || after.selected[2] === 'true'
if (!revealed || !switched || errors.length > 0) {
  console.error('FAIL: the find did not reveal exactly one panel and switch to its tab')
  process.exit(1)
}
