/**
 * The boards move proof, in a real browser, against the harness's own bundle.
 *
 * A screenshot of a move shows that the page accepted the action. This asserts the two things it
 * cannot: the request that left the page, and the row the next read answers with. The fixture's
 * state lives at `boards-entry.tsx:72` and is exposed as `window.__boards`.
 *
 * Run: node render-preview/boards-proof.mjs   (from apps/web)
 */
import path from 'node:path'
import { chromium } from 'playwright'

const here = path.resolve('render-preview')
const page_url = `file://${here}/boards.html`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))

await page.goto(page_url)
await page.waitForSelector('[aria-label^="Fractions worksheet"]', { timeout: 30000 })

const before = await page.evaluate(() => {
  const s = window.__boards
  return { row: s.tasks.find((t) => t.id === 1), calls: s.calls.length }
})
console.log('row before:', JSON.stringify(before.row))
console.log('calls before:', before.calls)

// The page's own coarse-pointer fallback: one select per column, whose value is a task id.
const target = page.locator('select').filter({ has: page.locator('option[value="1"]') }).first()
const column = await target.getAttribute('aria-label')
console.log('moving through the select labelled:', column)
await target.selectOption('1')

await page.waitForFunction(
  () => window.__boards.calls.some((c) => c.method === 'PATCH' && c.url.includes('/api/tasks/1')),
  { timeout: 15000 },
)

const after = await page.evaluate(() => {
  const s = window.__boards
  const patch = s.calls.find((c) => c.method === 'PATCH' && c.url.includes('/api/tasks/1'))
  return { row: s.tasks.find((t) => t.id === 1), patch, reads: s.calls.filter((c) => c.method === 'GET').length }
})
console.log('PATCH sent:', JSON.stringify(after.patch))
console.log('row after:', JSON.stringify(after.row))
console.log('reads since load:', after.reads)
console.log('state changed:', JSON.stringify(before.row) !== JSON.stringify(after.row))

await page.screenshot({ path: '/downloads/boards-after-move.png', fullPage: true })
console.log('screenshot: /downloads/boards-after-move.png')
console.log('page errors:', errors.length ? errors.slice(0, 3) : 'none')
await browser.close()
