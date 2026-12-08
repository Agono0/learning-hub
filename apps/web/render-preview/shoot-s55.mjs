#!/usr/bin/env node
/**
 * S4-S55 runner: photographs the database layouts and the analytics page, and measures each shot.
 *
 *   cd apps/web
 *   node render-preview/build.mjs s55-db s55-analytics
 *   node render-preview/shoot-s55.mjs --out DIR [--surface db|analytics] [--only calendar,chart]
 *
 * Writes DIR/<surface>-<state>-<width>-<theme>-<lang>.png and s55-report.json beside them. The
 * numbers printed per shot are the ones that decide whether the frame is usable: whether the
 * document scrolls sideways, how many raw i18n keys are on screen, which English lines survive on an
 * Arabic shot, which text lands under 3:1 contrast, and which touch targets are under 44px.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/s55-shots')
const surface = arg('surface', 'both')
const only = arg('only', '')
const themes = arg('themes', 'light,dark').split(',')
const widths = arg('widths', '360,1280').split(',').map(Number)
const langs = arg('langs', 'en,ar').split(',')

const DB_LAYOUTS = ['calendar', 'gallery', 'feed', 'form', 'timeline', 'chart']
let layouts = DB_LAYOUTS
if (only) layouts = layouts.filter((l) => only.split(',').includes(l))

const SURFACES = []
if (surface === 'db' || surface === 'both')
  SURFACES.push({
    name: 'db',
    page: 's55-db.html',
    states: layouts,
    query: (state, lang) => `?surface=${process.env.S55_SURFACE || 'page'}&layout=${state}&lang=${lang}`,
  })
if (surface === 'analytics' || surface === 'both')
  SURFACES.push({
    name: 'analytics',
    page: 's55-analytics.html',
    states: ['page'],
    query: (_state, lang) => `?lang=${lang}`,
  })

fs.mkdirSync(out, { recursive: true })

/** Runs in the page: layout numbers, raw keys, English-on-Arabic lines, contrast, touch targets. */
function probe({ arabic }) {
  const root = document.getElementById('root')
  const text = root?.innerText || ''
  const keys = text.match(/\b(?:s55|s4\.el|database)\.[a-z0-9.\-]+/gi) || []
  const latin = arabic
    ? text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 2 && /[A-Za-z]/.test(l) && !/[\u0600-\u06FF]/.test(l))
    : []

  // Contrast: every element that paints its own text, against the first opaque background above it.
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean)
    return { r: +r, g: +g, b: +b, a: +a }
  }
  const lum = ({ r, g, b }) => {
    const f = (v) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  const background = (el) => {
    let node = el
    while (node && node !== document.documentElement) {
      const bg = parse(getComputedStyle(node).backgroundColor)
      if (bg && bg.a > 0.5) return bg
      node = node.parentElement
    }
    const body = parse(getComputedStyle(document.body).backgroundColor)
    return body && body.a > 0.5 ? body : { r: 255, g: 255, b: 255, a: 1 }
  }
  const lowContrast = []
  for (const el of document.querySelectorAll('#root *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)
    if (!own) continue
    const style = getComputedStyle(el)
    if (style.visibility === 'hidden' || style.display === 'none' || +style.opacity < 0.2) continue
    const fg = parse(style.color)
    if (!fg) continue
    const value = ratio(fg, background(el))
    if (value < 3)
      lowContrast.push({
        text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 60),
        ratio: Math.round(value * 100) / 100,
      })
  }

  const small = []
  for (const el of document.querySelectorAll(
    '#root a, #root button, #root select, #root input, #root [role="button"], #root [role="tab"]',
  )) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.height < 44 || r.width < 24)
      small.push({
        tag: el.tagName.toLowerCase(),
        w: Math.round(r.width),
        h: Math.round(r.height),
        text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
      })
  }

  const clipped = []
  for (const el of document.querySelectorAll('#root *')) {
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible') {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && el.children.length === 0)
        clipped.push({
          tag: el.tagName.toLowerCase(),
          text: (el.textContent || '').trim().slice(0, 50),
          sw: el.scrollWidth,
          cw: el.clientWidth,
        })
    }
  }

  return {
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight,
    textLen: text.length,
    head: text.replace(/\s+/g, ' ').slice(0, 200),
    rawKeys: [...new Set(keys)].slice(0, 12),
    latinLines: latin.slice(0, 16),
    lowContrast: lowContrast.slice(0, 12),
    lowContrastCount: lowContrast.length,
    smallTargets: small.slice(0, 12),
    smallTargetCount: small.length,
    clipped: clipped.slice(0, 8),
  }
}

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome',
})
const report = []
for (const s of SURFACES)
  for (const state of s.states)
    for (const width of widths)
      for (const theme of themes)
        for (const lang of langs) {
          const file = `${s.name}-${state}-${width}-${theme}-${lang}.png`
          const ctx = await browser.newContext({ viewport: { width, height: 900 } })
          const page = await ctx.newPage()
          const errors = []
          page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
          page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
          await page.addInitScript(
            ({ t, l }) => {
              try {
                window.localStorage.setItem('language.locale', JSON.stringify(l))
              } catch {}
              document.addEventListener('DOMContentLoaded', () => {
                document.documentElement.classList.toggle('dark', t === 'dark')
                document.documentElement.lang = l
                document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'
              })
            },
            { t: theme, l: lang },
          )
          const base = 'file://' + path.join(import.meta.dirname, s.page)
          await page.goto(base + s.query(state, lang))
          await page.waitForTimeout(900)
          const m = await page.evaluate(probe, { arabic: lang === 'ar' })
          // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
          // the font load is the right family at the wrong weight, which looks entirely right.
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(out, file), fullPage: true })
          report.push({ surface: s.name, state, width, theme, lang, file, ...m, errors: errors.slice(0, 3) })
          console.log(
            file,
            `sw=${m.sw} cw=${m.cw}`,
            `keys=${m.rawKeys.length}`,
            `latin=${m.latinLines.length}`,
            `low=${m.lowContrastCount}`,
            `small=${m.smallTargetCount}`,
            errors.length ? `err=${errors[0].slice(0, 70)}` : '',
          )
          await ctx.close()
        }
await browser.close()
fs.writeFileSync(path.join(out, 's55-report.json'), JSON.stringify(report, null, 1))
console.log(`${report.length} shots -> ${out}`)
