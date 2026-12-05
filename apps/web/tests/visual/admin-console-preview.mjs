#!/usr/bin/env node
/**
 * Visual check for Settings > Admin console (spec 15.09 with 11.18, 15.09, 15.35 and 15.4) in both
 * directions and both themes.
 *
 * The page is a client component that reads four APIs, so this renders the panel's real markup
 * shapes and class names with the real catalog strings (read out of the l15b lane file) in EN and
 * AR, light and dark, and fails non-zero if anything overflows its row or the theme and direction
 * do not apply. Plural messages go through the same CLDR categories the translator uses, so the
 * Arabic plural text is what the reader would see.
 *
 * Stand-in, stated plainly: it does not run through the app.
 *
 * Usage, from the repo root: node apps/web/tests/visual/admin-console-preview.mjs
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

function catalog(locale, lane = 'l15b-admin-console') {
  const src = readFileSync(join(REPO, `packages/core/src/i18n/catalogs/lanes/${lane}.ts`), 'utf8')
  const start = src.indexOf(`export const ${locale}`)
  const stop = locale === 'en' ? src.indexOf('export const ar', start) : src.length
  const block = src.slice(start, stop > start ? stop : src.length)
  const out = {}
  const re = /'([^']+)':\s*(?:'((?:[^'\\]|\\.)*)'|\n\s*'((?:[^'\\]|\\.)*)')/g
  let m
  while ((m = re.exec(block))) out[m[1]] = (m[2] ?? m[3] ?? '').replace(/\\'/g, "'")
  return out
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

/** One MF1 plural message, the two-argument form the catalog uses. */
function plural(template, count, locale) {
  const open = template.indexOf('{count, plural,')
  if (open < 0) return template
  const body = template.slice(open + '{count, plural,'.length)
  const cases = {}
  const re = /(zero|one|two|few|many|other|=?\d+)\s*\{([^{}]*)\}/g
  let m
  while ((m = re.exec(body))) cases[m[1]] = m[2]
  const chosen = cases[category(locale, count)] ?? cases.other ?? ''
  return template.slice(0, open) + chosen.replace(/#/g, String(count))
}

function t(cat, key, params, locale) {
  let text = cat[key]
  if (text === undefined) throw new Error(`missing catalog key: ${key}`)
  if (params && params.count !== undefined) text = plural(text, params.count, locale)
  return text.replace(/\{(\w+)\}/g, (whole, name) =>
    params && params[name] !== undefined ? String(params[name]) : whole,
  )
}

const STATE_TONE = { healthy: 'healthy', attention: 'attention', unavailable: 'unavailable' }

const ROWS = [
  { key: 'plan_and_trial', state: 'healthy' },
  { key: 'meters', state: 'attention' },
  { key: 'retention', state: 'unavailable' },
  { key: 'webhooks', state: 'unavailable' },
  { key: 'backup', state: 'unavailable' },
  { key: 'members', state: 'healthy' },
]

const DETAILS = {
  plan: { plan: 'paid', source: 'billing', warnings: 1 },
  meters: [{ limitKey: 'hosted_storage_bytes', value: 5, limit: 5 }],
  members: { seats: 3, invited: 1 },
}

const MOMENT = { en: 'Dec 3, 2026, 3:00 AM', ar: '3 ديسمبر 2026، 3:00 ص' }

const REGIONS = ['eu-central', 'us-east', 'uk-south']

const IMPORT_ROWS = [
  { line: 1, address: 'sam@example.com', role: 'viewer', verdict: 'would_invite' },
  { line: 2, address: 'not-an-address', role: 'viewer', verdict: 'invalid_address' },
  { line: 3, address: 'owner@console.com', role: 'owner', verdict: 'already_member' },
]

function section(title, inner, body) {
  return `<section class="sec"><h2>${title}</h2>${body ? `<p class="hint">${body}</p>` : ''}${inner}</section>`
}

const SECURITY_TITLES = [
  ['security.twoFactor.title', 'security.twoFactor.body'],
  ['security.sso.title', 'security.sso.body'],
  ['security.ip.title', 'security.ip.body'],
  ['security.session.title', 'security.session.body'],
  ['security.password.title', 'security.password.body'],
]

function panel(cat, locale, sec) {
  const healthRows = ROWS.map(
    (row) =>
      `<li class="hrow"><span class="lbl">${t(cat, `admin.health.row.${row.key}`, null, locale)}</span><span class="state ${STATE_TONE[row.state]}">${t(cat, `admin.health.state.${row.state}`, null, locale)}</span></li>`,
  ).join('')
  const regionRows = REGIONS.map(
    (r) =>
      `<li><span class="mono" dir="ltr">${r}</span> — <span class="hint">${t(cat, 'admin.residency.state.live', null, locale)}</span></li>`,
  ).join('')
  const importRows = IMPORT_ROWS.map(
    (row) =>
      `<tr><td>${row.line}</td><td class="mono"><bdi dir="ltr">${row.address}</bdi></td><td>${row.role}</td><td>${t(cat, `admin.import.rowClass.${row.verdict}`, null, locale)}</td></tr>`,
  ).join('')
  const meterRows = DETAILS.meters
    .map(
      (meter) =>
        `<li>${t(cat, `admin.meter.${meter.limitKey}`, null, locale)}: <bdi dir="ltr">${meter.value} / ${meter.limit}</bdi></li>`,
    )
    .join('')
  const sentRows = `<ul class="space-y-1"><li><span class="hint">${t(
    cat,
    'admin.import.copyHint',
    null,
    locale,
  )} <bdi dir="ltr">sam@example.com</bdi></span><code class="mono block" dir="ltr">/invite/detail?token=2f8c1a9e4b</code></li></ul>`

  return `<div class="panel">
    <p class="hint">${t(cat, 'admin.intro', null, locale)}</p>
    ${section(
      t(cat, 'admin.health.title', null, locale),
      `<ul class="hrows">${healthRows}</ul>
       <div class="lines">
         <p>${t(cat, 'admin.health.plan.line', { plan: t(cat, `admin.plan.${DETAILS.plan.plan}`, null, locale), source: t(cat, `admin.health.source.${DETAILS.plan.source}`, null, locale) }, locale)} ${t(cat, 'admin.health.plan.warnings', { count: DETAILS.plan.warnings }, locale)}</p>
         <p>${t(cat, 'admin.health.meters.some', { count: DETAILS.meters.length }, locale)}</p>
         <ul class="ranges">${meterRows}</ul>
         <p>${t(cat, 'admin.health.members.seats', { count: DETAILS.members.seats }, locale)}, ${t(cat, 'admin.health.members.invited', { count: DETAILS.members.invited }, locale)}</p>
       </div>
       <p class="hint">${t(cat, 'admin.health.computedAt', null, locale)} ${MOMENT[locale]}</p>
       <div class="callout">${t(cat, 'admin.health.unread', null, locale)} ${[
         'retention',
         'webhooks',
         'backup',
       ]
         .map((key) => t(cat, `admin.health.row.${key}`, null, locale))
         .join(locale === 'ar' ? '، ' : ', ')}</div>`,
    )}
    ${section(
      t(cat, 'admin.residency.title', null, locale),
      `<p class="hint">${t(cat, 'admin.residency.current', null, locale)} <strong>eu-central</strong></p>
       <ul class="ranges">${regionRows}</ul>
       <p class="hint">${t(cat, 'admin.residency.fixed', null, locale)}</p>
       <p class="hint">${t(cat, 'admin.residency.noMovePath', null, locale)}</p>`,
    )}
    ${section(
      t(cat, 'admin.agreements.title', null, locale),
      `<p class="hint">${t(cat, 'admin.agreements.history', null, locale)}: 3, 4 (${t(cat, 'admin.agreements.current', null, locale)})</p>
       <span class="btn-ghost">${t(cat, 'admin.agreements.signedCopy', null, locale)}</span>
       <p class="hint">${t(cat, 'admin.agreements.once', null, locale)}</p>
       <span class="btn">${t(cat, 'admin.agreements.accept', null, locale)} 4</span>`,
    )}
    ${section(
      t(cat, 'admin.import.title', null, locale),
      `<p class="hint">${t(cat, 'admin.import.example', null, locale)} <span class="mono" dir="ltr">address,role</span></p>
       <div class="callout">${t(cat, 'admin.import.noEmail', null, locale)}</div>
       <div class="ctl mono" dir="ltr">sam@example.com,viewer</div>
       <div class="inline"><span class="btn">${t(cat, 'admin.import.check', null, locale)}</span><span class="btn">${t(cat, 'admin.import.create', null, locale)}</span></div>
       <p class="hint">${t(cat, 'admin.import.createsNothing', null, locale)}</p>
       <table><thead><tr><th>${t(cat, 'admin.import.line', null, locale)}</th><th>${t(cat, 'admin.import.address', null, locale)}</th><th>${t(cat, 'admin.import.role', null, locale)}</th><th>${t(cat, 'admin.import.verdict', null, locale)}</th></tr></thead><tbody>${importRows}</tbody></table>
       <p class="lbl">${t(cat, 'admin.import.sent', null, locale)}</p>
       <p class="hint">${t(cat, 'admin.import.sentCount', { count: 1 }, locale)}, ${t(cat, 'admin.import.failedCount', { count: 0 }, locale)}, ${t(cat, 'admin.import.skippedCount', { count: 2 }, locale)}</p>
       ${sentRows}`,
      t(cat, 'admin.import.body', null, locale),
    )}
    ${section(
      t(cat, 'admin.security.title', null, locale),
      `<p class="hint">${t(cat, 'admin.security.body', null, locale)}</p>
       <ul class="hrows">${SECURITY_TITLES.map(
         ([title, body]) =>
           `<li class="hrow"><span class="lbl">${t(sec, title, null, locale)}</span><span class="hint">${t(sec, body, null, locale)}</span></li>`,
       ).join('')}</ul>`,
    )}
  </div>`
}

function page(locale, dark) {
  const cat = catalog(locale)
  const sec = catalog(locale, 'l15-security-settings')
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html class="${dark ? 'dark' : ''}" lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
:root{--bg:#fafafa;--panel:#ffffff;--bd:#e5e5e5;--fg:#171717;--muted:#737373;--accent:#4f46e5;--btn-bg:#4f46e5}
.dark{--bg:#0c0d1b;--panel:#141530;--bd:#262858;--fg:#f5f5f5;--muted:#a5a5c0;--accent:#a5b4fc;--btn-bg:#4f46e5}
body{margin:0;padding:24px;font:14px/1.55 'IBM Plex Sans Arabic',system-ui,sans-serif;background:var(--bg);color:var(--fg);width:760px}
.panel{max-width:56rem;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.page-title{font-size:22px;font-weight:650;margin:0}
.hint{font-size:13px;color:var(--muted);margin:0}
.sec{border:1px solid var(--bd);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;background:var(--panel)}
.sec h2{font-size:16px;font-weight:600;margin:0}
.hrows{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.hrow{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:1px solid var(--bd);padding-bottom:6px}
.lines{margin:0;display:flex;flex-direction:column;gap:6px}
.lines p{margin:0}
.lbl{font-size:14px;font-weight:500;margin:0}
.state{font-size:13px;white-space:nowrap}
.state.healthy{color:#047857}.state.attention{color:#b45309}.state.unavailable{color:var(--muted)}
.ranges{margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px}
.inline{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap}
.ctl{border:1px solid var(--bd);border-radius:8px;padding:8px 10px;font-size:14px;background:var(--bg)}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
.block{display:block;margin:4px 0 0}
.btn{background:var(--btn-bg);color:#fff;border-radius:8px;padding:8px 12px;font-size:14px;white-space:nowrap}
.btn-ghost{color:var(--accent);font-size:13px;white-space:nowrap}
.callout{border-radius:16px;padding:8px 12px;font-size:13px;background:rgba(79,70,229,.14);color:var(--fg)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:start;padding:6px 8px;border-top:1px solid var(--bd)}
th+th,td+td{border-inline-start:1px solid var(--bd)}
ul.space-y-1{margin:0;padding:0;list-style:none}
</style></head><body>
<div class="panel"><h1 class="page-title">${t(cat, 'admin.title', null, locale)}</h1>${panel(cat, locale, sec)}</div>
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
      const htmlPath = join(ARTIFACTS, `admin-console-${locale}-${dark ? 'dark' : 'light'}.html`)
      writeFileSync(htmlPath, page(locale, dark))
      const ctx = await browser.newContext({
        viewport: { width: 820, height: 1400 },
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
          '.hint, .lbl, .state, .ctl, .mono, h1, h2, .callout, .btn, .btn-ghost, td, th, .lines p, li',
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
      const shot = join(ARTIFACTS, `admin-console-${locale}-${dark ? 'dark' : 'light'}.png`)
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
