/**
 * Light-theme sweep runner. For each target it mounts the component at 1280px in light and in dark
 * (both with data-theme="atelier" on <html>, the app's default palette), then prints:
 *   - whether it mounted at all (a throw is "not mounted", never "clean"),
 *   - every text element's contrast against the colour it is really painted on, composited through
 *     translucent ancestors, computed colours resolved through a canvas (this Chrome returns oklab/oklch),
 *   - a fingerprint of every visible element's resolved colours, so a dark render can be diffed
 *     between two commits (dark must not move).
 *
 *   BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-light.cjs \
 *     --targets LIST --out DIR [--json RESULT.json] [--no-shots]
 */
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const arg = (n, d) => {
  const i = process.argv.indexOf(n)
  return i >= 0 ? process.argv[i + 1] : d
}
const targets = fs.readFileSync(arg('--targets'), 'utf8').split('\n').map((s) => s.trim()).filter(Boolean)
const outDir = path.resolve(arg('--out', '/downloads'))
const jsonOut = arg('--json', null)
const shots = !process.argv.includes('--no-shots')
const only = arg('--only', null)

const probe = () => {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (css) => {
    cx.clearRect(0, 0, 1, 1)
    cx.fillStyle = '#000'
    cx.fillStyle = css
    cx.fillRect(0, 0, 1, 1)
    const d = cx.getImageData(0, 0, 1, 1).data
    // getImageData premultiplies away alpha for fillRect over transparent: recover it
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const over = (top, bottom) => {
    const a = top[3] + bottom[3] * (1 - top[3])
    if (a === 0) return [0, 0, 0, 0]
    return [0, 1, 2].map((i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat([a])
  }
  const lum = (c) => {
    const f = (v) => {
      v /= 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  const page = rgba(getComputedStyle(document.body).backgroundColor)
  const root = rgba(getComputedStyle(document.documentElement).backgroundColor)
  let base = over(page, over(root, [255, 255, 255, 1]))
  const rows = []
  const fp = []
  const all = [...document.querySelectorAll('#root *')]
  for (const el of all) {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden') continue
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    // effective background: composite ancestors' backgrounds from the element up
    let bg = [0, 0, 0, 0]
    let unresolved = false
    let opac = 1
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n)
      opac *= parseFloat(s.opacity)
      if (s.backgroundImage !== 'none') unresolved = true
      const c = rgba(s.backgroundColor)
      bg = over(bg, c)
      if (bg[3] >= 0.999) break
    }
    bg = over(bg, base)
    const col = rgba(cs.color)
    const fg = over([col[0], col[1], col[2], col[3] * opac], bg)
    fp.push(`${el.tagName}|${rgba(cs.color).map((v) => Math.round(v)).join(',')}|${rgba(cs.backgroundColor).map((v) => Math.round(v)).join(',')}|${rgba(cs.borderTopColor).map((v) => Math.round(v)).join(',')}`)
    if (!own) continue
    const size = parseFloat(cs.fontSize)
    rows.push({
      t: (el.textContent || '').trim().slice(0, 40),
      cls: String(el.getAttribute('class') || '').slice(0, 120),
      ratio: Math.round(ratio(fg, bg) * 100) / 100,
      fg: fg.slice(0, 3).map(Math.round).join(','),
      bg: bg.slice(0, 3).map(Math.round).join(','),
      size,
      unresolved,
    })
  }
  const low = rows.filter((r) => r.ratio < 3)
  const mid = rows.filter((r) => r.ratio >= 3 && r.ratio < 4.5)
  return {
    n: rows.length,
    below3: low.length,
    below45: low.length + mid.length,
    unresolvedBelow3: low.filter((r) => r.unresolved).length,
    rows: rows.map((r, i) => ({ i, t: r.t, ratio: r.ratio, fg: r.fg, bg: r.bg, cls: r.cls })),
    worst: rows.slice().sort((a, b) => a.ratio - b.ratio).slice(0, 6),
    fp: fp.join('\n'),
    err: document.body.getAttribute('data-mount-error'),
    mounted: document.body.getAttribute('data-mounted') === '1',
    textLen: (document.getElementById('root').innerText || '').length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
  const result = {}
  for (const key of targets) {
    if (only && !key.includes(only)) continue
    result[key] = {}
    for (const mode of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })
      const page = await ctx.newPage()
      page.setDefaultTimeout(15000)
      await page.addInitScript((m) => {
        document.documentElement.dataset.theme = 'atelier'
        document.documentElement.classList.toggle('dark', m === 'dark')
        document.documentElement.style.colorScheme = m
      }, mode)
      try {
        await page.goto(`file://${path.join(arg('--dir', __dirname), 'light.html')}?c=${encodeURIComponent(key)}`, { waitUntil: 'load' })
        await page.waitForTimeout(450)
        await page.evaluate((m) => {
          document.documentElement.dataset.theme = 'atelier'
          document.documentElement.classList.toggle('dark', m === 'dark')
        }, mode)
        await page.waitForTimeout(150)
        const p = await page.evaluate(probe)
        result[key][mode] = p
        if (shots && p.mounted && !p.err) {
          const name = key.replace(/[^\w]+/g, '_') + '-' + mode + '.png'
          await page.screenshot({ path: path.join(outDir, name), fullPage: true })
          p.shot = name
        }
      } catch (e) {
        result[key][mode] = { err: String(e).slice(0, 160), mounted: false }
      }
      await ctx.close()
    }
    const l = result[key].light || {}
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result))
    console.log(`${key} mounted=${l.mounted && !l.err} text=${l.textLen} <3:1=${l.below3} <4.5:1=${l.below45}${l.err ? ' err=' + l.err : ''}`)
  }
  await browser.close()
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result))
})()
