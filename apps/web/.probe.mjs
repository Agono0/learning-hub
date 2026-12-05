import { chromium } from 'playwright-core'
import path from 'node:path'
const dir = process.argv[2]
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })
await ctx.addInitScript(() => { window.localStorage.setItem('pages-active-workspace', 'ws-1') })
const p = await ctx.newPage()
await p.goto(`file://${path.resolve(dir, 'index.html')}?lang=en&theme=light`)
await p.waitForTimeout(1200)
const facts = await p.evaluate(() => {
  const root = document.documentElement
  const cs = getComputedStyle(root)
  const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim())
  const bcs = btn ? getComputedStyle(btn) : null
  return {
    theme: root.dataset.theme ?? null,
    classes: root.className,
    accent: cs.getPropertyValue('--accent').trim(),
    accentStrong: cs.getPropertyValue('--accent-strong').trim(),
    accentSoft: cs.getPropertyValue('--accent-soft').trim(),
    primary: cs.getPropertyValue('--primary').trim(),
    shapeField: document.querySelectorAll('.shape-field').length,
    shapeItems: document.querySelectorAll('.shape-field__item').length,
    shapeDisplay: (() => { const f = document.querySelector('.shape-field'); return f ? getComputedStyle(f).display : 'absent' })(),
    auraNodes: document.querySelectorAll('[data-aura], .ambient-aura').length,
    buttonBg: bcs ? bcs.backgroundColor : null,
    buttonText: btn ? btn.textContent.trim().slice(0, 30) : null,
  }
})
console.log(dir, JSON.stringify(facts, null, 1))
await b.close()
