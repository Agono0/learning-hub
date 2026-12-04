#!/usr/bin/env node
/**
 * Visual check for Settings > Security (spec 15.4 ADX-005) in both directions and both themes.
 *
 * The page is a client component that reads the workspace settings API, so this renders the panel's
 * real markup shapes and class names with the real catalog strings (read out of the l15 lane file)
 * in EN and AR, light and dark, and fails non-zero if anything overflows its row. Stand-in, stated
 * plainly: it does not run through the app.
 *
 * Usage, from the repo root: node apps/web/tests/visual/security-policy-preview.mjs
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

function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l15-security-settings.ts'),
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
/** The switch's On/Off word is the shared `ui.toggle.*` key, not this lane's; read it from there. */
function toggleWords(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/a15-settings-a11y.ts'),
    'utf8',
  )
  const start = src.indexOf(`export const ${locale}`)
  const stop = locale === 'en' ? src.indexOf('export const ar', start) : src.length
  const block = src.slice(start, stop > start ? stop : src.length)
  const pick = (k) => new RegExp(`'${k}':\\s*'([^']*)'`).exec(block)?.[1] ?? k
  return [pick('ui.toggle.on'), pick('ui.toggle.off')]
}

/** CLDR plural category, the same choice `formatMessage` makes per locale. */
function category(locale, count) {
  if (locale === 'ar') {
    if (count === 0) return 'zero'
    if (count === 1) return 'one'
    if (count === 2) return 'two'
    const n = count % 100
    if (n >= 3 && n <= 10) return 'few'
    if (n >= 11) return 'many'
    return 'other'
  }
  return count === 1 ? 'one' : 'other'
}

/**
 * Resolve the catalog's placeholders the way `formatMessage` does: a `{name, plural, ...}` block
 * picks its CLDR category for the number it is given and `#` becomes that number, then plain
 * `{name}` placeholders are filled. Without the plural step this harness drew the raw template into
 * the select, which is not what a reader sees.
 */
function fill(s, vars, locale) {
  let out = ''
  let i = 0
  while (i < s.length) {
    const open = s.indexOf('{', i)
    if (open < 0) {
      out += s.slice(i)
      break
    }
    const head = /^\{(\w+),\s*plural,/.exec(s.slice(open))
    if (!head) {
      const close = s.indexOf('}', open)
      if (close < 0) {
        out += s.slice(i)
        break
      }
      out += s.slice(i, open)
      const name = s.slice(open + 1, close).trim()
      out += vars[name] === undefined ? s.slice(open, close + 1) : String(vars[name])
      i = close + 1
      continue
    }
    let depth = 0
    let j = open
    for (; j < s.length; j++) {
      if (s[j] === '{') depth++
      else if (s[j] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    const body = s.slice(open + head[0].length, j)
    const cases = {}
    const re = /(zero|one|two|few|many|other|=?\d+)\s*\{([^{}]*)\}/g
    let m
    while ((m = re.exec(body))) cases[m[1]] = m[2]
    const count = Number(vars[head[1]])
    const chosen = cases[category(locale, count)] ?? cases.other ?? ''
    out += s.slice(i, open) + chosen.replace(/#/g, String(count))
    i = j + 1
  }
  return out
}

const RANGES = ['203.0.113.0/24', '198.51.100.7/32']

function section(title, body, inner) {
  return `<section class="sec">
    <h2>${title}</h2>
    <p class="hint">${body}</p>
    ${inner}
  </section>`
}

function toggle(label, on, onOff) {
  return `<div class="row-toggle"><span class="lbl">${label}</span>
    <span class="sw ${on ? 'on' : ''}"><span class="knob"></span><span class="state">${on ? onOff[0] : onOff[1]}</span></span></div>`
}

function select(label, value, options) {
  const list = options
    ? `<span class="opts">${options.map((o) => (o === value ? `<b>${o}</b>` : o)).join(' · ')}</span>`
    : ''
  return `<label class="field"><span class="lbl">${label}</span><span class="ctl">${value} ▾</span>${list}</label>`
}

function panel(t, locale) {
  const onOff = toggleWords(locale)
  return `<div class="panel">
    <p class="hint">${t['security.intro']}</p>
    <div class="callout">${t['security.saved']}</div>
    ${section(
      t['security.twoFactor.title'],
      t['security.twoFactor.body'],
      toggle(t['security.twoFactor.required'], true, onOff) +
        select(
          t['security.twoFactor.grace'],
          fill(t['security.twoFactor.days'], { days: 14 }, locale),
          [7, 14, 30].map((d) => fill(t['security.twoFactor.days'], { days: d }, locale)),
        ),
    )}
    ${section(
      t['security.sso.title'],
      t['security.sso.body'],
      select(t['security.sso.protocol'], 'SAML') + toggle(t['security.sso.active'], false, onOff),
    )}
    ${section(
      t['security.ip.title'],
      t['security.ip.body'],
      `<ul class="ranges">${RANGES.map(
        (r) =>
          `<li><span class="mono" dir="ltr">${r}</span><span class="btn-ghost">${fill(
            t['security.ip.remove'],
            { range: r },
          )}</span></li>`,
      ).join('')}</ul>
      <div class="inline"><label class="field grow"><span class="lbl">${t['security.ip.entry']}</span><span class="ctl mono" dir="ltr">10.0.0.0/8</span></label><span class="btn">${t['security.ip.add']}</span></div>`,
    )}
    ${section(
      t['security.session.title'],
      t['security.session.body'],
      select(
        t['security.session.window'],
        fill(t['security.session.hours'], { hours: 24 }, locale),
        [0, 8, 24, 168].map((h) =>
          h === 0
            ? t['security.session.browser']
            : fill(t['security.session.hours'], { hours: h }, locale),
        ),
      ),
    )}
    ${section(
      t['security.password.title'],
      t['security.password.body'],
      `<label class="field"><span class="lbl">${t['security.password.minLength']}</span><span class="ctl">12</span></label>` +
        toggle(t['security.password.breachCheck'], true, onOff) +
        `<label class="field"><span class="lbl">${t['security.password.reuse']}</span><span class="ctl">5</span></label>`,
    )}
  </div>`
}

function page(locale, dark) {
  const t = catalog(locale)
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html class="${dark ? 'dark' : ''}" lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
:root{--bg:#fafafa;--panel:#ffffff;--bd:#e5e5e5;--fg:#171717;--muted:#737373;--accent:#4f46e5;--btn-bg:#4f46e5}
.dark{--bg:#0c0d1b;--panel:#141530;--bd:#262858;--fg:#f5f5f5;--muted:#a5a5c0;--accent:#a5b4fc;--btn-bg:#4f46e5}
body{margin:0;padding:24px;font:14px/1.55 'IBM Plex Sans Arabic',system-ui,sans-serif;background:var(--bg);color:var(--fg);width:760px}
.panel{max-width:48rem;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.page-title{font-size:22px;font-weight:650;margin:0}
.hint{font-size:13px;color:var(--muted);margin:0}
.sec{border:1px solid var(--bd);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;background:var(--panel)}
.sec h2{font-size:16px;font-weight:600;margin:0}
.row-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px}
.lbl{font-size:14px;font-weight:500}
.field{display:flex;flex-direction:column;gap:6px}
.grow{flex:1;min-width:0}
.ctl{border:1px solid var(--bd);border-radius:8px;padding:8px 10px;font-size:14px;background:var(--bg)}
    .opts { display: block; margin-top: 4px; font-size: 12px; color: var(--muted, #666); }
    .opts b { font-weight: 600; }
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
.sw{display:inline-flex;align-items:center;gap:6px;font-size:12px}
.sw .knob{width:36px;height:20px;border-radius:999px;background:#9ca3af;display:inline-block;position:relative}
.sw.on .knob{background:var(--accent)}
.sw .knob::after{content:'';position:absolute;top:2px;inset-inline-start:2px;width:16px;height:16px;border-radius:999px;background:#fff}
.sw.on .knob::after{inset-inline-start:18px}
.ranges{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.ranges li{display:flex;align-items:center;justify-content:space-between;gap:12px}
.inline{display:flex;align-items:flex-end;gap:8px}
.btn{background:var(--btn-bg);color:#fff;border-radius:8px;padding:8px 12px;font-size:14px;white-space:nowrap}
.btn-ghost{color:var(--accent);font-size:13px;white-space:nowrap}
.callout{border-radius:16px;padding:8px 12px;font-size:13px;background:rgba(16,185,129,.18);color:var(--fg)}
</style></head><body>
<div class="panel"><h1 class="page-title">${t['security.title']}</h1>${panel(t, locale)}</div>
</body></html>`
}

async function main() {
  mkdirSync(FONTS, { recursive: true })
  try {
    readFileSync(join(FONTS, 'IBM-Plex-Sans-Arabic.woff2'))
  } catch {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${encodeURIComponent('IBM Plex Sans Arabic')}:wght@400;700&display=swap`,
        { headers: { 'User-Agent': UA } },
      )
    ).text()
    const first = [...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)][0]?.[1]
    if (first) {
      writeFileSync(
        join(FONTS, 'IBM-Plex-Sans-Arabic.woff2'),
        Buffer.from(await (await fetch(first)).arrayBuffer()),
      )
    }
  }

  const { chromium } = await import('playwright')
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
    args: ['--no-sandbox'],
  })
  const results = []
  for (const locale of ['en', 'ar']) {
    for (const dark of [false, true]) {
      const htmlPath = join(ARTIFACTS, `security-panel-${locale}-${dark ? 'dark' : 'light'}.html`)
      writeFileSync(htmlPath, page(locale, dark))
      const ctx = await browser.newContext({
        viewport: { width: 820, height: 1000 },
        deviceScaleFactor: 2,
        colorScheme: dark ? 'dark' : 'light',
      })
      const p = await ctx.newPage()
      await p.goto(`file://${htmlPath}`, { waitUntil: 'load' })
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(250)
      const measured = await p.evaluate(() => {
        const overflows = []
        for (const el of document.querySelectorAll(
          '.hint, .lbl, .state, .ctl, .mono, h1, h2, .callout, .btn, .btn-ghost',
        )) {
          if (el.scrollWidth > el.clientWidth + 1)
            overflows.push(el.textContent.trim().slice(0, 40))
        }
        const body = getComputedStyle(document.body)
        return {
          direction: getComputedStyle(document.documentElement).direction,
          bg: body.backgroundColor,
          fg: body.color,
          overflows,
        }
      })
      const shot = join(ARTIFACTS, `security-panel-${locale}-${dark ? 'dark' : 'light'}.png`)
      await p.screenshot({ path: shot, fullPage: true })
      await ctx.close()
      results.push({ locale, theme: dark ? 'dark' : 'light', shot, ...measured })
    }
  }
  await browser.close()
  console.log(JSON.stringify(results, null, 1))
  const bg = Object.fromEntries(results.map((r) => [`${r.locale}-${r.theme}`, r.bg]))
  for (const locale of ['en', 'ar']) {
    if (bg[`${locale}-light`] === bg[`${locale}-dark`]) {
      console.error('THEME NOT APPLIED:', locale)
      process.exit(1)
    }
  }
  const bad = results.filter(
    (r) => r.overflows.length || (r.locale === 'ar' && r.direction !== 'rtl'),
  )
  if (bad.length) {
    console.error('FAILED:', bad.map((r) => `${r.locale}-${r.theme}`).join(', '))
    process.exit(1)
  }
}

main().catch((e) => {
  console.error('FAIL', e.message)
  process.exit(1)
})
