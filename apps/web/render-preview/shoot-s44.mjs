#!/usr/bin/env node
/**
 * S4-S44 runner: node render-preview/build.mjs s44 && node render-preview/shoot-s44.mjs --out DIR [--only name,name]
 * Shots are { name, route, search, click: [button text...] }; each is taken at 360 and 1280, light and dark.
 * Writes DIR/<name>-<width>-<theme>.png and DIR/s44-report.json (overflow, errors, unfixtured requests).
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/downloads/s44')
const only = arg('only', '')
const SHOTS = [
  { name: 'databases', route: '/databases' },
  { name: 'databases-board', route: '/databases', click: ['By status'] },
  { name: 'databases-list', route: '/databases', click: ['List'] },
  { name: 'journal-meta-gibbs', route: '/journal' },
  { name: 'journal-meta-friction', route: '/journal', click: ['Cognitive Friction Audit'] },
  { name: 'journal-meta-calibration', route: '/journal', click: ['JOL Calibration Radar'] },
  { name: 'journal-daily', route: '/journal', search: '?tab=daily' },
  { name: 'journal-weekly', route: '/journal', search: '?tab=weekly' },
  { name: 'journal-history', route: '/journal', search: '?tab=history' },
  { name: 'journal-log', route: '/journal', search: '?tab=log' },
  { name: 'habits', route: '/habits' },
  { name: 'ideas', route: '/ideas' },
  { name: 'quotes', route: '/quotes' },
  { name: 'focus-goal', route: '/focus/goals' },
  { name: 'focus-goal-met', route: '/focus/goals', search: '?state=met' },
  { name: 'retention-planner', route: '/retention-planner' },
  { name: 'retention-planner-run', route: '/retention-planner', click: ['Model my cards'] },
]
const list = only ? SHOTS.filter((s) => only.split(',').includes(s.name)) : SHOTS
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const s of list)
  for (const width of [360, 1280])
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 } })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
      await page.addInitScript((t) => {
        document.addEventListener('DOMContentLoaded', () =>
          document.documentElement.classList.toggle('dark', t === 'dark'),
        )
      }, theme)
      await page.goto(
        'file://' + path.join(import.meta.dirname, 's44.html') + (s.search ?? '') + '#' + s.route,
      )
      await page.waitForTimeout(500)
      for (const text of s.click ?? []) {
        const byRole = page.getByRole('tab', { name: text })
        if (await byRole.count()) await byRole.first().click()
        else await page.getByRole('button', { name: text }).first().click()
        await page.waitForTimeout(400)
      }
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        head: (document.getElementById('root')?.innerText || '').replace(/\s+/g, ' ').slice(0, 120),
        misses: [...new Set(window.__misses)],
      }))
      const file = `${s.name}-${width}-${theme}.png`
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(out, file), fullPage: true })
      report.push({ file, sideways: m.sw > m.cw, ...m, errors: errors.slice(0, 3) })
      await ctx.close()
    }
await browser.close()
fs.writeFileSync(path.join(out, 's44-report.json'), JSON.stringify(report, null, 1))
for (const r of report)
  if (r.file.includes('-1280-light') || r.sideways || r.errors.length)
    console.log(
      r.file,
      r.sideways ? 'SIDEWAYS' : '',
      JSON.stringify(r.errors),
      r.head.slice(0, 60),
      '\n   misses:',
      r.misses.join(' | '),
    )
