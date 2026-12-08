// node render-preview/shoot-s64.mjs <outdir> [view...]
// Views: skills-hud, skills-studio, toulmin. Each is shot 360/1280 x light/dark x en/ar, and every
// shot is machine-checked: page errors, raw i18n keys, horizontal overflow, interactive targets
// under 44px, text contrast under 4.5:1 (computed from the cascade, alpha composited), and Latin
// chrome words on the Arabic page.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const [out = '/tmp/s64', ...rest] = process.argv.slice(2)
const views = rest.length ? rest : ['skills-hud', 'toulmin']
fs.mkdirSync(out, { recursive: true })

const probe = () => {
  const over = (top, bot) => {
    const a = top[3] + bot[3] * (1 - top[3])
    if (a === 0) return [0, 0, 0, 0]
    return [0, 1, 2].map((i) => (top[i] * top[3] + bot[i] * bot[3] * (1 - top[3])) / a).concat(a)
  }
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const cv = document.createElement('canvas')
  cv.width = cv.height = 1
  const canvas = cv.getContext('2d', { willReadFrequently: true })
  // Paint the computed colour and read the pixel back: handles oklch, color-mix and every other
  // syntax Chrome resolves, which a regex over getComputedStyle does not.
  const norm = (c) => {
    canvas.clearRect(0, 0, 1, 1)
    canvas.fillStyle = '#000'
    canvas.fillStyle = c
    canvas.fillRect(0, 0, 1, 1)
    const d = canvas.getImageData(0, 0, 1, 1).data
    if (d[3] === 0) return [0, 0, 0, 0]
    const a = d[3] / 255
    return [
      d[0] / a > 255 ? 255 : d[0] / a,
      d[1] / a > 255 ? 255 : d[1] / a,
      d[2] / a > 255 ? 255 : d[2] / a,
      a,
    ]
  }
  const bgOf = (el) => {
    const stack = []
    for (let e = el; e; e = e.parentElement) {
      const c = norm(getComputedStyle(e).backgroundColor)
      if (c && c[3] > 0) stack.push(c)
      if (c && c[3] >= 1) break
    }
    let acc = [255, 255, 255, 1]
    if (!stack.length || stack[stack.length - 1][3] < 1) {
      const root = norm(getComputedStyle(document.body).backgroundColor)
      acc = root && root[3] > 0 ? root : [255, 255, 255, 1]
    } else acc = stack.pop()
    while (stack.length) acc = over(stack.pop(), acc)
    return acc
  }
  const vw = document.documentElement.clientWidth
  const res = {
    overflow: document.documentElement.scrollWidth - vw,
    wide: [],
    small: [],
    contrast: [],
    latin: [],
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set()
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.trim()
    const el = n.parentElement
    if (!t || !el || seen.has(el)) continue
    seen.add(el)
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue
    let op = 1
    for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity)
    if (document.documentElement.lang === 'ar' && /[A-Za-z]{3,}/.test(t))
      res.latin.push(t.slice(0, 50))
    const fg = norm(cs.color)
    const bg = bgOf(el)
    const f = over([fg[0], fg[1], fg[2], fg[3] * op], bg)
    const L1 = lum(f),
      L2 = lum(bg)
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
    if (ratio < 4.5) res.contrast.push(`${ratio.toFixed(2)} "${t.slice(0, 28)}" ${cs.fontSize}`)
  }
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.width && (r.right > vw + 1 || r.left < -1)) {
      let clipped = false
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX
        if (o !== 'visible') {
          clipped = true
          break
        }
      }
      if (!clipped) res.wide.push(el.tagName + '.' + String(el.className).slice(0, 40))
    }
  }
  for (const el of document.querySelectorAll(
    'button,a[href],[role=button],input,select,textarea,summary,[onclick]',
  )) {
    const r = el.getBoundingClientRect()
    if (r.width && (r.height < 44 || r.width < 44))
      res.small.push(
        `${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}"`,
      )
  }
  res.raw = (
    document.body.innerText.match(/\b[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*){2,}\b/g) ?? []
  ).slice(0, 5)
  res.rawS = (document.body.innerText.match(/\bs\d+[a-z]*\.[a-z0-9.-]+/gi) ?? []).slice(0, 5)
  return res
}

const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
let bad = 0
for (const view of views)
  for (const lang of ['en', 'ar'])
    for (const w of [360, 1280])
      for (const theme of ['light', 'dark']) {
        const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 })
        const errs = []
        p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
        p.on(
          'console',
          (m) =>
            m.type() === 'error' &&
            !/404|Failed to load resource/.test(m.text()) &&
            errs.push('console: ' + m.text().slice(0, 160)),
        )
        await p.route('**/api/**', (r) =>
          r.fulfill({
            status: 404,
            contentType: 'application/json',
            body: '{"error":"harness: no server"}',
          }),
        )
        await p.goto(
          `file://${path.join(import.meta.dirname, 's64.html')}?view=${view}&lang=${lang}`,
        )
        await p.evaluate((t) => {
          const e = document.documentElement
          e.classList.toggle('dark', t === 'dark')
          if (t === 'dark') e.dataset.theme = 'atelier'
        }, theme)
        // animate-pulse moves opacity; contrast is judged at rest.
        await p.addStyleTag({
          content: '*,*::before,*::after{animation:none!important;transition:none!important}',
        })
        await p.waitForTimeout(500)
        const r = await p.evaluate(probe)
        const name = `${view}-${lang}-${w}-${theme}`
        // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
        // the font load is the right family at the wrong weight, which looks entirely right.
        await p.evaluate(() => document.fonts.ready)
        await p.screenshot({ path: `${out}/${name}.png`, fullPage: true })
        const flags = []
        if (errs.length) flags.push('ERR ' + errs.join(';'))
        if (r.overflow > 0 || r.wide.length)
          flags.push(`OVERFLOW ${r.overflow} ${r.wide.slice(0, 3)}`)
        if (r.raw.length || r.rawS.length) flags.push('RAW ' + [...r.raw, ...r.rawS])
        if (r.small.length)
          flags.push(`SMALL(${r.small.length}) ${r.small.slice(0, 6).join(' | ')}`)
        if (r.contrast.length)
          flags.push(`CONTRAST(${r.contrast.length}) ${r.contrast.slice(0, 6).join(' | ')}`)
        if (r.latin.length)
          flags.push(`LATIN(${r.latin.length}) ${r.latin.slice(0, 8).join(' | ')}`)
        if (flags.length) bad++
        console.log(name, flags.length ? flags.join('\n   ') : 'clean')
        await p.close()
      }
await b.close()
console.log('shots with findings:', bad)
