#!/usr/bin/env node
/**
 * Visual check for the palette contrast marks (ACC-022, THM-001 rule 2).
 *
 * The marks are a text list with parenthesised ratios and Arabic separators,
 * which is the shape that breaks bidi: a number inside parentheses inside an RTL
 * line can jump to the wrong end. This renders the real strings from the catalog,
 * with the real ratios for the real palettes, in both directions, and fails
 * non-zero if anything overflows.
 *
 * Stand-in, stated plainly: it does not run through the app, and the ratios are
 * computed here with a mirror of the same luminance formula the app uses (the
 * app reads its colours from the rendered stylesheet, which needs a browser
 * page). The markup and the type rules are the app's.
 *
 * Usage, from the repo root with playwright installed:
 *   node apps/web/tests/visual/contrast-marks-preview.mjs
 */
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = join(HERE, '../../../..')
const ARTIFACTS = join(HERE, 'artifacts')
const FONTS = join(ARTIFACTS, 'fonts')
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

const palettes = JSON.parse(
  readFileSync(join(REPO, 'apps/web/src/ui/theme/palettes.json'), 'utf8'),
).palettes

/** Mirror of hexToRgb + contrastRatio, used only to build this stand-in. */
const rgb = (hex) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The pairs a palette owns, with the threshold each needs at a level. */
const PAIRS = [
  { id: 'border-on-bg', fg: '--hub-border', bg: '--hub-bg', need: { aa: 3, aaa: 3 } },
  { id: 'border-strong-on-bg', fg: '--hub-border-strong', bg: '--hub-bg', need: { aa: 3, aaa: 3 } },
  {
    id: 'border-strong-on-panel-2',
    fg: '--hub-border-strong',
    bg: '--hub-panel-2',
    need: { aa: 3, aaa: 3 },
  },
  { id: 'accent-on-bg', fg: '--ac-strong', bg: '--hub-bg', need: { aa: 3, aaa: 4.5 } },
  { id: 'accent-on-panel-2', fg: '--ac-strong', bg: '--hub-panel-2', need: { aa: 3, aaa: 4.5 } },
  { id: 'accent-mid-on-bg', fg: '--ac-mid', bg: '--hub-bg', need: { aa: 3, aaa: 3 } },
]

const ORDER = ['atelier', 'calm', 'forest', 'ocean', 'sunset', 'blossom', 'midnight']
const LABEL = {
  atelier: 'Atelier',
  calm: 'Calm',
  forest: 'Forest',
  ocean: 'Ocean',
  sunset: 'Sunset',
  blossom: 'Blossom',
  midnight: 'Midnight',
}

function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l3-designer-settings.ts'),
    'utf8',
  )
  const start = src.indexOf(`export const ${locale}`)
  const stop = locale === 'en' ? src.indexOf('export const ar', start) : src.length
  const block = src.slice(start, stop > start ? stop : src.length)
  const out = {}
  const re = /'([^']+)':\s*(?:'((?:[^'\\]|\\.)*)'|\n\s*'((?:[^'\\]|\\.)*)')/g
  let m
  while ((m = re.exec(block))) out[m[1]] = (m[2] ?? m[3] ?? '').replace(/\\'/g, "'")
  return out
}

/** Every palette measured, plus the same summary rule the component uses. */
function measured(level) {
  return ORDER.map((id) => {
    const tokens = palettes[id]
    const failing = PAIRS.map((p) => ({
      id: p.id,
      fg: p.fg,
      r: ratio(tokens[p.fg], tokens[p.bg]),
      need: p.need[level],
    })).filter((x) => x.r < x.need)
    return { id, failing }
  })
}

function summary(level, t, locale) {
  const all = measured(level)
  const failing = all.filter((m) => m.failing.length > 0)
  if (failing.length === 0) {
    return {
      kind: 'all',
      line: t['settings.appearance.contrastMarks.summaryAll'].replace(
        '{level}',
        level.toUpperCase(),
      ),
    }
  }
  const count = failing.reduce((n, m) => n + m.failing.length, 0)
  const sets = failing.map((m) =>
    m.failing
      .map((f) => f.id)
      .sort()
      .join('|'),
  )
  if (new Set(sets).size === 1) {
    return {
      kind: 'shared-pairs',
      line: t['settings.appearance.contrastMarks.summaryShared']
        .replace('{level}', level.toUpperCase())
        .replace(
          '{areas}',
          failing[0].failing
            .map((f) => t[`settings.appearance.contrastMarks.area.${f.id}`])
            .join(locale === 'ar' ? '، ' : ', '),
        ),
    }
  }
  return {
    kind: 'mixed',
    line: t['settings.appearance.contrastMarks.summaryMixed']
      .replace('{level}', level.toUpperCase())
      .replace('{count}', String(count)),
  }
}

function details(level, t, locale) {
  const sep = locale === 'ar' ? '، ' : ', '
  return measured(level)
    .map(({ id, failing }) => {
      if (failing.length === 0) {
        return `<li data-passes="true"><b>${LABEL[id]}</b> ${t['settings.appearance.contrastMarks.passes'].replace('{level}', level.toUpperCase())}</li>`
      }
      const areas = failing
        .map((f) => `${t[`settings.appearance.contrastMarks.area.${f.id}`]} (${f.r.toFixed(2)}:1)`)
        .join(sep)
      return `<li data-passes="false"><b>${LABEL[id]}</b> ${t[
        'settings.appearance.contrastMarks.fails'
      ]
        .replace('{level}', level.toUpperCase())
        .replace('{areas}', areas)}</li>`
    })
    .join('\n')
}

function column(locale, level, dir) {
  const t = catalog(locale)
  return `
  <section class="col" lang="${locale}" dir="${dir}">
    <div class="tag">${locale} (${dir}), level ${level.toUpperCase()}</div>
    <div class="label">${t['settings.appearance.contrastMarks.heading']}</div>
    <p class="summary" data-summary="${summary(level, t, locale).kind}">${summary(level, t, locale).line}</p>
    <details><summary>${t['settings.appearance.contrastMarks.details']}</summary><ul>${details(level, t, locale)}</ul></details>
  </section>`
}

function page() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
body{margin:0;padding:20px;background:#faf9f5;color:#1f1d1a;font:14px/1.55 'IBM Plex Sans Arabic',system-ui,sans-serif;width:900px}
.col{border:1px solid #ddd;border-radius:10px;padding:14px;margin-bottom:16px}
.tag{font-size:11px;color:#777;margin-bottom:8px;direction:ltr;text-align:left}
.label{font-weight:600;margin-bottom:6px}
ul{margin:0;padding-inline-start:18px}
li{margin:2px 0;font-size:13px}
.ok{color:#555}
.bad{color:#92400e}
${readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8')
  .slice(
    readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8').indexOf(
      '/* ---- Arabic and RTL typography',
    ),
  )
  .split('\n/* ----')[0]
  .trim()}
</style></head><body>
${column('en', 'aaa', 'ltr')}
${column('ar', 'aaa', 'rtl')}
</body></html>`
}

async function main() {
  mkdirSync(FONTS, { recursive: true })
  const fontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent('IBM Plex Sans Arabic')}:wght@400;700&display=swap`
  const css = await (await fetch(fontUrl, { headers: { 'User-Agent': UA } })).text()
  const first = [...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)][0]?.[1]
  if (first) {
    const buf = Buffer.from(await (await fetch(first)).arrayBuffer())
    writeFileSync(join(FONTS, 'IBM-Plex-Sans-Arabic.woff2'), buf)
  }

  const htmlPath = join(ARTIFACTS, 'contrast-marks-preview.html')
  writeFileSync(htmlPath, page())

  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    args: ['--no-sandbox'],
  })
  const ctx = await browser.newContext({
    viewport: { width: 940, height: 900 },
    deviceScaleFactor: 2,
  })
  const p = await ctx.newPage()
  await p.goto(`file://${htmlPath}`, { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)

  const measured = await p.evaluate(() => {
    const out = {}
    for (const col of document.querySelectorAll('.col')) {
      const overflows = []
      for (const el of col.querySelectorAll('.summary, li')) {
        if (el.scrollWidth > el.clientWidth + 1) overflows.push(el.textContent.slice(0, 40))
      }
      out[col.getAttribute('lang')] = {
        direction: getComputedStyle(col).direction,
        summaryKind: col.querySelector('[data-summary]')?.getAttribute('data-summary'),
        summaryLine: col.querySelector('.summary')?.textContent,
        overflows,
      }
    }
    return out
  })

  const shot = join(ARTIFACTS, 'contrast-marks-preview.png')
  await p.screenshot({ path: shot, fullPage: true })
  await browser.close()
  console.log(JSON.stringify({ shot, measured }, null, 1))
  const bad = Object.entries(measured).filter(([, m]) => m.overflows.length)
  if (bad.length) {
    console.error('OVERFLOW:', bad.map(([k]) => k).join(', '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('FAIL', e.message)
  process.exit(1)
})
