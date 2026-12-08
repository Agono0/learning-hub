#!/usr/bin/env node
/**
 * Shooter for the pale-text sweep harness (sweep.html + sweep-bundle.js).
 *
 *   node render-preview/shoot-sweep.mjs --out /tmp/sweep-shots [--studios classes,socratic,...] [--themes dark,light]
 *
 * Serves render-preview over http (localStorage needs a real origin for the stored locale), then for
 * each studio and theme writes one PNG at phone width plus the numbers that decide whether the sweep
 * is right:
 *
 *   - `pairs`: for the class fixture, every swept pair's computed colour, the surface it sits on, and
 *     the contrast ratio, before and after, in that mode. This is the measurement; the frame is the
 *     illustration.
 *   - `lowContrast`: any element on the page whose own text has under 3:1 against the background it
 *     actually sits on. A sweep that leaves a pale step behind shows up here.
 *
 * Light mode is `.dark` absent and no `data-theme`; dark is the app's real default, `class="dark"`
 * with `data-theme="atelier"` (what `app/layout.tsx` sets), so a dark frame is the app and a light
 * frame is the light token block.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { chromium } from 'playwright'

const here = import.meta.dirname

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}

const out = arg('out', '/tmp/sweep-shots')
const studios = arg('studios', 'classes,socratic,pretesting,constellation,mindmap,breathing').split(',')
const themes = arg('themes', 'dark,light').split(',')
const width = Number(arg('width', 390))
const height = Number(arg('height', 844))

fs.mkdirSync(out, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const file = path.join(here, path.normalize(url.pathname).replace(/^\/+/, ''))
  if (!file.startsWith(here) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

/** Everything the probe needs, evaluated in the page: sRGB compositing and WCAG contrast. */
const PROBE = () => {
  // This Chrome resolves token colours to oklch(), so a regex over rgb() is not enough: paint the
  // value on a 1x1 canvas and read the pixel back, which is what the reader's eye gets.
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const parse = (value) => {
    if (!value) return null
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = '#000000'
    ctx.fillStyle = value
    ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data
    if (!d || (d[3] === 0 && !String(value).includes('transparent'))) {
      const m = String(value).match(/rgba?\(([^)]+)\)/)
      if (!m) return null
      const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 }
    }
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }
  }
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  })
  const lin = (c) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
  const ratio = (a, b) => {
    const la = lum(a)
    const lb = lum(b)
    const hi = Math.max(la, lb)
    const lo = Math.min(la, lb)
    return (hi + 0.05) / (lo + 0.05)
  }
  /** The colour a reader sees behind this element: every translucent ancestor composited down. */
  const backgroundOf = (el) => {
    const stack = []
    let node = el
    while (node) {
      const c = parse(getComputedStyle(node).backgroundColor)
      if (c && c.a > 0) stack.push(c)
      if (c && c.a >= 1) break
      node = node.parentElement
    }
    let base = { r: 255, g: 255, b: 255, a: 1 }
    const rootBg = parse(getComputedStyle(document.body).backgroundColor)
    if (rootBg && rootBg.a === 1) base = rootBg
    for (let i = stack.length - 1; i >= 0; i -= 1) base = over(stack[i], base)
    return base
  }
  const hex = (c) =>
    '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  const text = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)

  const pairs = [...document.querySelectorAll('[data-probe]')].map((el) => {
    const fg = parse(getComputedStyle(el).color)
    const bg = backgroundOf(el)
    const painted = fg && fg.a < 1 ? over(fg, bg) : (fg ?? bg)
    return {
      where: el.getAttribute('data-where') ?? '',
      side: el.getAttribute('data-probe') ?? '',
      color: hex(painted),
      surface: hex(bg),
      ratio: Number(ratio(painted, bg).toFixed(2)),
    }
  })

  const lowContrast = [...document.querySelectorAll('body *')]
    .filter((el) => {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2)
      const r = el.getBoundingClientRect()
      return own && r.width > 0 && r.height > 0
    })
    .map((el) => {
      const fg = parse(getComputedStyle(el).color)
      const bg = backgroundOf(el)
      const painted = fg && fg.a < 1 ? over(fg, bg) : fg
      return painted
        ? {
            text: text(el),
            color: hex(painted),
            surface: hex(bg),
            ratio: Number(ratio(painted, bg).toFixed(2)),
            cls: String(el.className).slice(0, 60),
          }
        : null
    })
    .filter((row) => row && row.ratio < 3)
    .slice(0, 12)

  return {
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
    bg: hex(parse(getComputedStyle(document.body).backgroundColor) ?? { r: 0, g: 0, b: 0, a: 1 }),
    pairs,
    lowContrast,
  }
}

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

const rows = []
for (const studio of studios) {
  for (const theme of themes) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      locale: 'en-US',
    })
    const page = await context.newPage()
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160))
    })
    page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`http ${r.status()} ${r.url()}`)
    })

    await page.addInitScript(
      ([mode]) => {
        localStorage.setItem('language.locale', JSON.stringify('en'))
        localStorage.setItem('language.numerals', JSON.stringify('auto'))
        document.addEventListener('DOMContentLoaded', () => {
          const el = document.documentElement
          const dark = mode === 'dark'
          el.classList.toggle('dark', dark)
          // app/layout.tsx sets the palette in BOTH modes (`data-theme="atelier"` plus the
          // THEME_INIT_SCRIPT), so a light frame that drops it is not the app: the components that
          // read the palette fall back to a dark set and the frame lies.
          el.dataset.theme = 'atelier'
          el.style.colorScheme = dark ? 'dark' : 'light'
        })
      },
      [theme],
    )

    await page.goto(`${base}/sweep.html?studio=${studio}`, { waitUntil: 'load' })
    await page.waitForSelector('#root main', { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(900)

    const numbers = await page.evaluate(PROBE)
    const file = path.join(out, `sweep-${studio}-${theme}-${width}.png`)
    // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
    // the font load is the right family at the wrong weight, which looks entirely right.
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: file, fullPage: true })

    const before = numbers.pairs.filter((p) => p.side === 'before')
    const after = numbers.pairs.filter((p) => p.side === 'after')
    const line = `sweep ${studio} ${width}px ${theme}: overflow=${numbers.overflow}px bg=${numbers.bg} pairs=${after.length} lowContrast=${numbers.lowContrast.length}${errors.length ? ` errors=${errors.length}` : ''} ${path.basename(file)}`
    console.log(line)
    for (const a of after) {
      const b = before.find((x) => x.where === a.where)
      console.log(
        `   ${a.where}: ${b ? `${b.color} ${b.ratio}:1 -> ` : ''}${a.color} ${a.ratio}:1 on ${a.surface}`,
      )
    }
    for (const l of numbers.lowContrast) {
      console.log(`   LOW ${l.ratio}:1 ${l.color} on ${l.surface} "${l.text}" ${l.cls}`)
    }
    for (const e of errors.slice(0, 3)) console.log(`   ERR ${e}`)

    rows.push({ studio, theme, ...numbers, file: path.basename(file), errors })
    await context.close()
  }
}

await browser.close()
server.close()

fs.writeFileSync(path.join(out, 'sweep.json'), JSON.stringify(rows, null, 2))
const bad = rows.filter((r) => r.overflow > 0 || r.errors.length > 0)
console.log(`\n${rows.length} shots, ${bad.length} with overflow or errors`)
if (bad.length > 0) {
  for (const r of bad) console.log(`  ${r.file}: overflow=${r.overflow} errors=${r.errors.length}`)
  process.exitCode = 1
}
