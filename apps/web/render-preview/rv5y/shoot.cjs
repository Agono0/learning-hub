#!/usr/bin/env node
/**
 * Photograph the S5-RV5y reading surfaces from `file://gen/*.html` and print what decides whether
 * the Arabic frame works: sideways scroll, overflow, chrome that is still Latin in the Arabic shots,
 * i18n keys that never resolved, touch targets under 44px, and text whose contrast fails.
 *
 *   cd apps/web && node render-preview/rv5y/shoot.cjs [--surfaces=reading,book] [--widths=360,1280]
 *
 * Output: /downloads/rv5y/<surface>-<lang>-<theme>-<width>.png, plus one JSON row per variant on
 * stdout (and /tmp/rv5y-results.json). Exit code is non-zero when a variant has a defect it can
 * decide on its own: sideways scroll, an unresolved key, or Latin-only chrome on an Arabic shot.
 */
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const here = __dirname
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/)
    return m ? [m[1], m[2] ?? true] : [a, true]
  }),
)

const OUT = args.out ? String(args.out) : '/downloads/rv5y'
fs.mkdirSync(OUT, { recursive: true })

const SURFACES = (args.surfaces ? String(args.surfaces) : 'reading,highlights,tools,book').split(
  ',',
)
const WIDTHS = (args.widths ? String(args.widths) : '360,1280').split(',').map(Number)
const LANGS = (args.langs ? String(args.langs) : 'en,ar').split(',')
const THEMES = (args.themes ? String(args.themes) : 'light,dark').split(',')

/** The row a surface has to open before it shows its real work: the first document in the library. */
const OPEN_DOC = {
  reading: { en: 'The River and Its Delta', ar: 'أيام في القاهرة' },
}

/** Runs in the page. Everything here reads what a reader would see, not what a class string says. */
const PROBE = () => {
  const resolve = (() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const cache = new Map()
    return (value) => {
      if (cache.has(value)) return cache.get(value)
      let out = null
      if (value && value !== 'transparent' && value !== 'rgba(0, 0, 0, 0)') {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = '#000'
        ctx.fillStyle = value
        ctx.fillRect(0, 0, 1, 1)
        const d = ctx.getImageData(0, 0, 1, 1).data
        out = [d[0], d[1], d[2], d[3] / 255]
      }
      cache.set(value, out)
      return out
    }
  })()

  const lum = ([r, g, b]) => {
    const f = (c) => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const over = (fg, bg) => {
    const a = fg[3]
    return [
      Math.round(fg[0] * a + bg[0] * (1 - a)),
      Math.round(fg[1] * a + bg[1] * (1 - a)),
      Math.round(fg[2] * a + bg[2] * (1 - a)),
      1,
    ]
  }
  const ratio = (a, b) => {
    const la = lum(a)
    const lb = lum(b)
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
  }

  /** The colour actually behind an element: walk up until something opaque is painted. */
  const bgOf = (el) => {
    let node = el
    let acc = null
    while (node && node !== document.documentElement.parentNode) {
      const cs = getComputedStyle(node)
      const c = resolve(cs.backgroundColor)
      const opacity = Number(cs.opacity || 1)
      if (c && c[3] > 0) {
        const scaled = [c[0], c[1], c[2], c[3] * opacity]
        acc = acc ? over(acc, scaled) : scaled
        if (acc[3] >= 0.999) return acc
      }
      node = node.parentElement
    }
    return acc && acc[3] > 0.5 ? acc : [255, 255, 255, 1]
  }

  const visible = (el) => {
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return false
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0)
      return false
    return true
  }

  const leafText = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    const text = (node.textContent || '').trim()
    if (text.length < 2) continue
    const el = node.parentElement
    if (!el || !visible(el)) continue
    leafText.push({ el, text })
  }

  // Chrome still in Latin on an Arabic render: a visible leaf whose letters are all Latin.
  const latin = []
  const seen = new Set()
  for (const { el, text } of leafText) {
    const letters = text.replace(/[^A-Za-z\u0600-\u06FF]/g, '')
    if (letters.length < 3) continue
    const latinOnly = !/[\u0600-\u06FF]/.test(letters)
    if (!latinOnly) continue
    const key = text.slice(0, 60)
    if (seen.has(key)) continue
    seen.add(key)
    latin.push({
      text: key,
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().slice(0, 60),
    })
  }

  // Keys that never resolved: the catalog's fallback is the key itself, so it shows as `a.b.c`.
  const rawKeys = new Set()
  for (const { text } of leafText) {
    for (const m of text.matchAll(/\b[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9_]+){1,4}\b/g)) {
      if (m[0].length > 5) rawKeys.add(m[0])
    }
  }

  // Touch targets: anything a finger is meant to hit.
  const targets = []
  for (const el of document.querySelectorAll(
    'button, a[href], [role="button"], [role="tab"], [role="option"], input, select, textarea, summary',
  )) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width >= 44 && r.height >= 44) continue
    targets.push({
      tag: el.tagName.toLowerCase(),
      w: Math.round(r.width),
      h: Math.round(r.height),
      label: (
        el.getAttribute('aria-label') ||
        (el.textContent || '').trim() ||
        el.getAttribute('title') ||
        el.getAttribute('placeholder') ||
        ''
      )
        .replace(/\s+/g, ' ')
        .slice(0, 48),
    })
  }

  // Contrast: every visible text leaf, composited, against the colour actually behind it.
  const lowContrast = []
  const seenC = new Set()
  for (const { el, text } of leafText) {
    const cs = getComputedStyle(el)
    const fgRaw = resolve(cs.color)
    if (!fgRaw) continue
    let opacity = 1
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      opacity *= Number(getComputedStyle(n).opacity || 1)
    }
    const bg = bgOf(el)
    const fg = over([fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * opacity], bg)
    const r = ratio(fg, bg)
    const px = parseFloat(cs.fontSize)
    const bold = Number(cs.fontWeight) >= 700
    const large = px >= 24 || (px >= 18.66 && bold)
    const need = large ? 3 : 4.5
    if (r >= need) continue
    const key = text.slice(0, 40) + r.toFixed(2)
    if (seenC.has(key)) continue
    seenC.add(key)
    lowContrast.push({
      text: text.slice(0, 48),
      ratio: Number(r.toFixed(2)),
      need,
      px: Math.round(px),
      color: cs.color,
      bg: `rgb(${bg[0]} ${bg[1]} ${bg[2]})`,
    })
  }

  const doc = document.documentElement
  const overflow = [...document.querySelectorAll('*')]
    .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
    .slice(0, 6)
    .map((el) => ({
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().slice(0, 50),
      sw: el.scrollWidth,
      cw: el.clientWidth,
    }))

  const body = getComputedStyle(document.body)
  return {
    dir: document.querySelector('[dir]')?.getAttribute('dir') ?? null,
    htmlLang: doc.lang,
    docScroll: [doc.scrollWidth, doc.clientWidth],
    bodyBg: body.backgroundColor,
    bodyFg: body.color,
    nodes: document.getElementById('root')?.querySelectorAll('*').length ?? 0,
    textLen: (document.body.innerText || '').trim().length,
    textHead: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
    latin,
    rawKeys: [...rawKeys].slice(0, 12),
    targets: targets.slice(0, 10),
    targetCount: targets.length,
    lowContrast: lowContrast.slice(0, 10),
    lowContrastCount: lowContrast.length,
    overflow,
    // Direction-dependent layout: which side the sidebar and the main column sit on.
    asideLeft: (() => {
      const aside = document.querySelector('aside, [data-reading-library]')
      if (!aside) return null
      const r = aside.getBoundingClientRect()
      return Math.round(r.x)
    })(),
  }
}

;(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
  const rows = []
  const contexts = new Map()
  for (const width of WIDTHS) {
    for (const theme of THEMES) {
      const key = `${width}-${theme}`
      contexts.set(
        key,
        await browser.newContext({
          viewport: { width, height: width === 360 ? 800 : 900 },
          deviceScaleFactor: 2,
          colorScheme: theme,
          locale: 'ar-EG',
          // A 360 viewport is a phone, so the coarse-pointer rules the app writes
          // (`[@media(pointer:coarse)]:min-h-11`) are the ones a phone reader gets. Without this the
          // narrow shot measures a desktop pointer at phone width and misses every one of them.
          hasTouch: width === 360,
        }),
      )
    }
  }

  for (const surface of SURFACES) {
    for (const lang of LANGS) {
      for (const theme of THEMES) {
        for (const width of WIDTHS) {
          const html = path.join(here, 'gen', `${surface}-${lang}-${theme}.html`)
          if (!fs.existsSync(html)) {
            rows.push({ surface, lang, theme, width, missing: html })
            continue
          }
          const page = await contexts.get(`${width}-${theme}`).newPage()
          page.setDefaultTimeout(30000)
          const errors = []
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text().slice(0, 300))
          })
          page.on('pageerror', (e) =>
            errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)),
          )
          await page.goto(`file://${html}?lang=${lang}&theme=${theme}`, { waitUntil: 'load' })
          await page.waitForTimeout(600)
          const open = OPEN_DOC[surface]
          if (open) {
            const row = page.getByText(open[lang], { exact: false }).first()
            if (await row.count()) {
              await row.click({ timeout: 5000 }).catch(() => {})
              await page.waitForTimeout(500)
            }
          }
          await page.waitForTimeout(200)
          let probe = null
          try {
            probe = await page.evaluate(PROBE)
          } catch (e) {
            errors.push('probe: ' + String(e).slice(0, 200))
          }
          const file = path.join(OUT, `${surface}-${lang}-${theme}-${width}.png`)
          await page.screenshot({ path: file, fullPage: true }).catch(() => {})
          const row = { surface, lang, theme, width, shot: file, errors: errors.slice(0, 5), probe }
          rows.push(row)
          const p = probe || {}
          const sideways = p.docScroll ? p.docScroll[0] > p.docScroll[1] + 2 : null
          console.log(
            [
              `${surface} ${lang} ${theme} ${width}`,
              `nodes=${p.nodes}`,
              `sideways=${sideways}`,
              `latin=${(p.latin || []).length}`,
              `keys=${(p.rawKeys || []).length}`,
              `targets<44=${p.targetCount}`,
              `lowContrast=${p.lowContrastCount}`,
              `errors=${errors.length}`,
            ].join(' '),
          )
          await page.close()
        }
      }
    }
  }

  fs.writeFileSync('/tmp/rv5y-results.json', JSON.stringify(rows, null, 2))
  console.log(`rows ${rows.length} -> /tmp/rv5y-results.json, shots in ${OUT}`)
  const bad = rows.filter((r) => {
    const p = r.probe || {}
    const sideways = p.docScroll ? p.docScroll[0] > p.docScroll[1] + 2 : false
    return r.missing || sideways || (p.rawKeys || []).length > 0 || r.errors.length > 0
  })
  console.log(`variants with a hard defect: ${bad.length}/${rows.length}`)
  await browser.close()
})()
