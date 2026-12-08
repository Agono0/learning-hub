#!/usr/bin/env node
/**
 * Shots for the liquid-glass change: /access in light and dark, the frosted fallback, and one clip
 * of the glass answering the background.
 *
 * Why not a preset in shoot.mjs: two of these are not "the page at a width". The fallback is the same
 * page in a browser that reports no `backdrop-filter: url()` support (the component decides that
 * itself, from the user agent, so the honest way to photograph it is to be a Safari user), and the
 * clip is a screencast of the pointer moving, which is a different capture entirely.
 *
 *   cd apps/web
 *   node render-preview/build.mjs glass-access          # bundle + panel.css
 *   node render-preview/shoot-liquid-glass.mjs --out /downloads/glass
 *
 * Every frame is a `file://` document, not the app served by Next. Nothing is fetched. The theme is
 * put on `<html>` the way app/layout.tsx does it (`class="dark" data-theme="atelier"`).
 *
 * The contrast numbers printed at the end are read back from the pixels: for each probe, the text
 * colour comes from the DOM (through a canvas, because this build resolves tokens to `oklab()`) and
 * the surface comes from five text-free strips of the same card, decoded with ffmpeg. They measure
 * the composite the reader actually gets, not a token.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const here = import.meta.dirname
const CHROME = process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome'
const SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}
const out = arg('out', '/downloads/glass')
const url = `file://${path.join(here, 'glass-access.html')}`
const W = 1280
const H = 900
fs.mkdirSync(out, { recursive: true })

const setTheme = (mode) => `(() => {
  const el = document.documentElement
  el.classList.toggle('dark', ${mode === 'dark'})
  if (${mode === 'dark'}) el.dataset.theme = 'atelier'
  else delete el.dataset.theme
})()`

/** LiquidGlass paints `data-refract="true"` only once its displacement map is attached. */
const waitForGlass = (page, expected) =>
  page.waitForFunction(
    (want) => {
      const all = Array.from(document.querySelectorAll('[data-refract]'))
      return all.length > 0 && all.every((el) => el.dataset.refract === want)
    },
    expected,
    { timeout: 20000 },
  )

const lin = (c) => {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
function contrast(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

/** The surface under a glyph: text-free strips of the same card, decoded from the pixels. */
async function measureContrast(page) {
  const probes = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    const toRgb = (color) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1, 1)
      const d = ctx.getImageData(0, 0, 1, 1).data
      return [d[0], d[1], d[2]]
    }
    const items = []
    const push = (label, el) => {
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const card = el.closest('.glass-panel')
      if (!card) return
      const cardRect = card.getBoundingClientRect()
      // Sample the card's own top padding row, not the text's baseline: a strip at the text's
      // centre height lands on glyphs at the left gutter and reads a bright average that is the
      // letters, not the surface (that mistake is why a first pass reported 2.6:1 in dark).
      const y = Math.round(cardRect.top + 5)
      const xs = [0.06, 0.3, 0.55, 0.8, 0.94].map((f) =>
        Math.round(cardRect.left + cardRect.width * f),
      )
      items.push({
        label,
        text: toRgb(getComputedStyle(el).color),
        samples: xs.map((x) => ({ x, y })),
      })
    }
    push('card title (strong)', document.querySelector('.glass-panel h2'))
    push('card body (faint)', document.querySelector('.glass-panel p'))
    push('list row', document.querySelector('.glass-panel li'))
    return items
  })

  const results = []
  for (const probe of probes) {
    const measured = []
    for (const point of probe.samples) {
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await page.evaluate(() => document.fonts.ready)
      const png = await page.screenshot({
        clip: { x: point.x - 8, y: point.y - 3, width: 16, height: 6 },
      })
      const raw = execFileSync(
        'ffmpeg',
        ['-v', 'error', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'],
        { input: png, maxBuffer: 1 << 24 },
      )
      let r = 0
      let g = 0
      let b = 0
      const n = raw.length / 3
      for (let i = 0; i < raw.length; i += 3) {
        r += raw[i]
        g += raw[i + 1]
        b += raw[i + 2]
      }
      measured.push([r / n, g / n, b / n])
    }
    const ratios = measured.map((surface) => contrast(probe.text, surface))
    const worst = ratios.indexOf(Math.min(...ratios))
    results.push({
      label: probe.label,
      text: `rgb(${probe.text.join(' ')})`,
      worstSurface: `rgb(${measured[worst].map((v) => Math.round(v)).join(' ')})`,
      worstRatio: Number(ratios[worst].toFixed(2)),
      allRatios: ratios.map((v) => Number(v.toFixed(2))),
    })
  }
  return results
}

async function shot(browser, { name, mode, ua, width = W, height = H, query = '' }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    ...(ua ? { userAgent: ua } : {}),
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url + query)
  await page.evaluate(setTheme(mode))
  // The fallback path renders no filter at all: it settles on `data-refract="false"`.
  await waitForGlass(page, ua ? 'false' : 'true')
  await page.waitForTimeout(400)
  const file = path.join(out, `${name}.png`)
  // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
  // the font load is the right family at the wrong weight, which looks entirely right.
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file, fullPage: false })
  const refract = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-refract]')).map((el) => el.dataset.refract),
  )
  const ratios = await measureContrast(page)
  await context.close()
  return { name, file, mode, refract: [...new Set(refract)], errors, ratios }
}

/**
 * The clip: the pointer travels once across the page. Every pane it passes answers the pool moving
 * underneath it. Captured from the CDP screencast, so the frames are what the compositor produced.
 */
async function clip(browser) {
  const context = await browser.newContext({ viewport: { width: W, height: H } })
  const page = await context.newPage()
  await page.goto(url)
  await page.evaluate(setTheme('light'))
  await waitForGlass(page, 'true')
  await page.waitForTimeout(300)

  const cdp = await context.newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', (frame) => {
    frames.push({ data: frame.data, ts: frame.metadata.timestamp })
    // Not awaited: an ack that waits on a round trip holds the next frame back, which is what
    // turned the first attempt into 8fps.
    cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 85,
    maxWidth: W,
    maxHeight: H,
    everyNthFrame: 1,
  })

  const y = 470
  const steps = 26
  await page.mouse.move(80, y)
  for (let i = 0; i <= steps; i++) {
    await page.mouse.move(80 + ((W - 160) * i) / steps, y + Math.sin(i / 9) * 40)
    await page.waitForTimeout(10)
  }
  await page.waitForTimeout(200)
  await cdp.send('Page.stopScreencast')
  await context.close()

  if (frames.length < 8) throw new Error(`screencast produced ${frames.length} frames`)
  const dir = path.join(out, 'frames')
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  frames.forEach((frame, i) => {
    fs.writeFileSync(
      path.join(dir, `f${String(i).padStart(4, '0')}.jpg`),
      Buffer.from(frame.data, 'base64'),
    )
  })
  const span = frames[frames.length - 1].ts - frames[0].ts
  const fps = Math.max(8, Math.min(30, Math.round(frames.length / span)))
  const file = path.join(out, 'glass-answers-the-field.mp4')
  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-framerate', String(fps),
    '-i', path.join(dir, 'f%04d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '-vf', `scale=${W}:-2`,
    file,
  ])
  fs.rmSync(dir, { recursive: true, force: true })
  return { file, frames: frames.length, seconds: Number(span.toFixed(2)), fps }
}

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] })
const rows = []
try {
  rows.push(await shot(browser, { name: 'access-light', mode: 'light' }))
  rows.push(await shot(browser, { name: 'access-dark', mode: 'dark' }))
  rows.push(await shot(browser, { name: 'access-fallback-frosted', mode: 'light', ua: SAFARI_UA }))
  // Arabic, right to left, at phone width. The strings stay English: this entry registers the
  // English lane catalog only, so what this frame proves is the RTL layout of the pane and the
  // field, not the translation.
  rows.push(
    await shot(browser, {
      name: 'access-360-ar',
      mode: 'light',
      width: 360,
      height: 800,
      query: '?lang=ar',
    }),
  )
  rows.push({ name: 'clip', ...(await clip(browser)) })
} finally {
  await browser.close()
}

fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify(rows, null, 2))
for (const row of rows) {
  if (row.ratios) {
    console.log(`${row.name} [${row.mode}] refract=${row.refract.join(',')}`)
    for (const r of row.ratios) {
      console.log(
        `  worst ${r.worstRatio}:1  ${r.label}  text=${r.text} on ${r.worstSurface}  all=${r.allRatios.join('/')}`,
      )
    }
    if (row.errors.length) console.log(`  errors: ${JSON.stringify(row.errors.slice(0, 3))}`)
  } else {
    console.log(`${row.name}: ${row.frames} frames, ${row.seconds}s, ${row.fps}fps -> ${row.file}`)
  }
}
console.log(`written to ${out}`)
