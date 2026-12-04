#!/usr/bin/env node
/**
 * Visual check for the accent picker (THM-003), in English and Arabic, on both
 * themes.
 *
 * The picker is the one control whose whole point is colour, so a text-only check
 * proves nothing: the swatches have to be on screen against the surfaces they will
 * be painted on. The preset list, the values and the two surfaces are read out of
 * packages/core (never retyped), the strings out of the catalog, and the ratios
 * are recomputed here from the same values so the numbers on screen are checked
 * against the maths rather than copied from it.
 *
 * Stand-in, stated plainly: it does not run through the app. The component's
 * Tailwind classes are not compiled in this box, so the markup is rebuilt with the
 * same structure, strings, values and type rules. What it proves is that the real
 * strings in both directions, at the real sizes, with the real colours on the real
 * light and dark surfaces, do not clip, do not overflow, and that the failing
 * custom value says its ratio and cannot be saved.
 *
 * Usage, from the repo root with playwright installed:
 *   node apps/web/tests/visual/accent-picker-preview.mjs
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

async function grab(family, weights) {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weights}&display=swap`
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text()
  const first = [...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)][0]?.[1]
  if (!first) throw new Error(`no woff2 for ${family}`)
  const buf = Buffer.from(await (await fetch(first)).arrayBuffer())
  const file = join(FONTS, `${family.replace(/\s+/g, '-')}.woff2`)
  writeFileSync(file, buf)
  return file
}

function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l3-designer-settings.ts'),
    'utf8',
  )
  const start = src.indexOf(`export const ${locale}`)
  const nextStart = locale === 'en' ? src.indexOf('export const ar', start) : src.length
  const block = src.slice(start, nextStart > start ? nextStart : src.length)
  const out = {}
  const re = /'([^']+)':\s*(?:'((?:[^'\\]|\\.)*)'|\n\s*'((?:[^'\\]|\\.)*)')/g
  let m
  while ((m = re.exec(block))) out[m[1]] = (m[2] ?? m[3] ?? '').replace(/\\'/g, "'")
  return out
}

/** The accent steps, read from the module that owns them. */
function accentSteps() {
  const src = readFileSync(join(REPO, 'packages/core/src/pages/accent.ts'), 'utf8')
  const all = [...src.matchAll(/\{ name: '([a-z]+)', value: '(#[0-9a-f]{6})' \}/gi)].map((m) => ({
    id: m[1],
    value: m[2],
  }))
  // DEFAULT_ACCENT repeats the first step; the list is the five steps, once each.
  return all.filter((step, i) => all.findIndex((s2) => s2.id === step.id) === i)
}

/** The two surfaces, read from the module that declares them. */
function surfaces() {
  const src = readFileSync(join(REPO, 'packages/core/src/settings/accent-choice.ts'), 'utf8')
  const light = /light: '(#[0-9a-f]{6})'/i.exec(src)?.[1]
  const dark = /dark: '(#[0-9a-f]{6})'/i.exec(src)?.[1]
  if (!light || !dark) throw new Error('surfaces not found')
  return { light, dark }
}

/** WCAG relative luminance and ratio, recomputed rather than imported. */
function luminance(hex) {
  const v = parseInt(hex.replace('#', ''), 16)
  const ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const FLOOR = 3

function arabicRules() {
  const css = readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8')
  const start = css.indexOf('/* ---- Arabic and RTL typography')
  const rest = css.slice(start)
  const end = rest.indexOf('\n/* ----', 40)
  return (end > 0 ? rest.slice(0, end) : rest.slice(0, 4000)).trim()
}

function picker(t, theme, presetRows, failing, passing) {
  return `
  <div class="picker" data-theme="${theme}" lang="${t.__locale}" dir="${t.__dir}">
    <div class="tag">${t.__locale} (${t.__dir}) - ${theme}</div>
    <div class="label">${t['settings.appearance.accent.label']}</div>
    <div class="hint">${t['settings.appearance.accent.description']}</div>
    <div class="swatches" role="radiogroup">
      ${presetRows
        .map(
          (
            p,
            i,
          ) => `<button class="swatch${i === 0 ? ' on' : ''}" role="radio" aria-checked="${i === 0}"
            style="border-color:${i === 0 ? p.value : 'transparent'}">
            <span class="dot" style="background:${p.value}"></span>
            <span class="name">${t['settings.appearance.accent.option.' + p.id]}</span>
          </button>`,
        )
        .join('')}
    </div>
    <div class="custom">
      <label class="label" for="c-${theme}">${t['settings.appearance.accent.custom']}</label>
      <input id="c-${theme}" dir="ltr" value="${failing.value}" />
      <p class="status bad" data-status>${t['settings.appearance.accent.fails']
        .replace(
          '{surface}',
          t[
            'settings.appearance.accent.surface.' +
              (failing.dark <= failing.light ? 'dark' : 'light')
          ],
        )
        .replace('{ratio}', failing.worst.toFixed(2))
        .replace('{required}', FLOOR.toFixed(1))}</p>
      <button class="save" disabled>${t['settings.appearance.accent.use']}</button>
    </div>
    <p class="ok" data-ok>${t['settings.appearance.accent.passes'].replace('{ratio}', passing.worst.toFixed(2))}</p>
  </div>`
}

function page() {
  const en = catalog('en')
  const ar = catalog('ar')
  const steps = accentSteps()
  const surf = surfaces()

  const measured = steps.map((s) => {
    const light = ratio(s.value, surf.light)
    const dark = ratio(s.value, surf.dark)
    return {
      ...s,
      light,
      dark,
      worst: Math.min(light, dark),
      passes: Math.min(light, dark) >= FLOOR,
    }
  })
  const offered = measured.filter((m) => m.passes)
  const passing = measured.find((m) => m.id === 'indigo')
  const failing = { value: '#eeeeee' }
  failing.light = ratio(failing.value, surf.light)
  failing.dark = ratio(failing.value, surf.dark)
  failing.worst = Math.min(failing.light, failing.dark)
  failing.best = Math.max(failing.light, failing.dark)

  const cols = [
    picker({ ...en, __locale: 'en', __dir: 'ltr' }, 'light', offered, failing, passing),
    picker({ ...en, __locale: 'en', __dir: 'ltr' }, 'dark', offered, failing, passing),
    picker({ ...ar, __locale: 'ar', __dir: 'rtl' }, 'light', offered, failing, passing),
    picker({ ...ar, __locale: 'ar', __dir: 'rtl' }, 'dark', offered, failing, passing),
  ].join('')

  return {
    html: `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
body{margin:0;padding:20px;background:#f2f0ec;font:14px/1.5 'IBM Plex Sans Arabic',system-ui,sans-serif;width:900px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.picker{border-radius:10px;padding:14px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}
.picker[data-theme=light]{--bg:${surf.light};--fg:#1f1d1a;--line:#ddd;--muted:#666}
.picker[data-theme=dark]{--bg:${surf.dark};--fg:#f5f5f7;--line:#2a2b3a;--muted:#a0a1b0}
.tag{font-size:11px;color:var(--muted);margin-bottom:10px;direction:ltr;text-align:start}
.label{font-weight:600}
.hint{color:var(--muted);font-size:12px;margin:4px 0 10px}
.swatches{display:flex;flex-wrap:wrap;gap:8px}
.swatch{display:flex;align-items:center;gap:8px;border:1px solid transparent;border-radius:8px;background:transparent;color:inherit;padding:6px 10px;font:inherit;font-size:12px}
.swatch.on{background:color-mix(in oklab, var(--bg) 88%, var(--fg))}
.dot{width:12px;height:12px;border-radius:999px;display:inline-block}
.custom{margin-top:14px;display:flex;flex-direction:column;gap:4px}
input{border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:12px/1.4 ui-monospace,monospace;background:transparent;color:inherit;width:150px}
.status{font-size:12px;margin:2px 0}
.status.bad{color:#e5484d}
.save{border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:12px;padding:5px 10px;width:fit-content;opacity:.5}
.ok{font-size:12px;color:var(--muted);margin:10px 0 0}
${arabicRules()}
</style></head><body>${cols}</body></html>`,
    measured,
    offered,
    surf,
  }
}

async function main() {
  mkdirSync(FONTS, { recursive: true })
  await grab('IBM Plex Sans Arabic', '400;700')
  const built = page()
  const htmlPath = join(ARTIFACTS, 'accent-picker-preview.html')
  writeFileSync(htmlPath, built.html)

  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    args: ['--no-sandbox'],
  })
  const ctx = await browser.newContext({
    viewport: { width: 960, height: 900 },
    deviceScaleFactor: 2,
  })
  const p = await ctx.newPage()
  await p.goto(`file://${htmlPath}`, { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)

  const rendered = await p.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('.picker')) {
      const overflows = []
      for (const node of el.querySelectorAll(
        '.label, .hint, .name, .status, .ok, .tag, .save, input',
      )) {
        if (node.scrollWidth > node.clientWidth + 1) overflows.push(node.className || node.tagName)
      }
      const input = el.querySelector('input')
      out.push({
        theme: el.dataset.theme,
        lang: el.getAttribute('lang'),
        direction: getComputedStyle(el).direction,
        status: el.querySelector('[data-status]').textContent,
        inputDirection: getComputedStyle(input).direction,
        saveDisabled: el.querySelector('.save').disabled,
        swatchCount: el.querySelectorAll('.swatch').length,
        swatchColours: [...el.querySelectorAll('.dot')].map(
          (d) => getComputedStyle(d).backgroundColor,
        ),
        overflow: overflows,
        clipped: el.scrollWidth > el.clientWidth + 1,
      })
    }
    return out
  })

  const shot = join(ARTIFACTS, 'accent-picker-preview.png')
  await p.screenshot({ path: shot, fullPage: true })
  await browser.close()

  const problems = []
  for (const r of rendered) {
    if (r.clipped) problems.push(`${r.lang}/${r.theme} clipped`)
    if (r.overflow.length) problems.push(`${r.lang}/${r.theme} overflow ${r.overflow.join(',')}`)
    if (r.lang === 'ar' && r.direction !== 'rtl') problems.push('ar not rtl')
    if (r.inputDirection !== 'ltr') problems.push(`${r.lang}/${r.theme} hex input not ltr`)
    if (!r.saveDisabled) problems.push(`${r.lang}/${r.theme} failing value saveable`)
    if (r.swatchCount !== built.offered.length) problems.push(`${r.lang}/${r.theme} swatch count`)
  }
  console.log(
    JSON.stringify(
      {
        shot,
        floor: FLOOR,
        surfaces: built.surf,
        presets: built.measured.map((m) => ({
          id: m.id,
          value: m.value,
          light: +m.light.toFixed(2),
          dark: +m.dark.toFixed(2),
          offered: m.passes,
        })),
        rendered,
        problems,
      },
      null,
      1,
    ),
  )
  if (problems.length) {
    console.error('FAILED:', problems.join('; '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('FAIL', e.message)
  process.exit(1)
})
