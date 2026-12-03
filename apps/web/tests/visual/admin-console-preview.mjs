#!/usr/bin/env node
/**
 * Visual check for Settings > Admin console (spec 15.09 with 11.18, 15.09, 15.35 and 15.4) in both
 * directions and both themes.
 *
 * The page is a client component that reads four APIs, so this renders the panel's real markup
 * shapes and class names with the real catalog strings (read out of the l15b lane file) in EN and
 * AR, light and dark, and fails non-zero if anything overflows its row or the theme and direction
 * do not apply. Stand-in, stated plainly: it does not run through the app.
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

function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'),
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

const HEALTH = [
  ['plan_and_trial', 'healthy', 'The paid plan resolved from billing, with no warnings.'],
  ['meters', 'attention', '1 meters need attention: hosted_storage_bytes is at 5 of 5.'],
  ['retention', 'unavailable', 'This source could not be read.'],
  ['members', 'healthy', '3 billable seats in use and 1 pending invitation.'],
]

const REGIONS = ['eu-central', 'us-east', 'uk-south']

const ROWS = [
  { line: 1, address: 'sam@example.com', role: 'viewer', verdict: 'would_invite', detail: 'Will be invited with this role.' },
  { line: 2, address: 'not-an-address', role: 'viewer', verdict: 'invalid_address', detail: 'This is not an email address.' },
  { line: 3, address: 'owner@console.com', role: 'owner', verdict: 'already_member', detail: 'Already a member of this workspace.' },
]

function section(title, inner, body) {
  return `<section class="sec"><h2>${title}</h2>${body ? `<p class="hint">${body}</p>` : ''}${inner}</section>`
}

function panel(t) {
  const healthRows = HEALTH.map(
    (row) =>
      `<li class="hrow"><span class="lbl">${row[0]}</span><span class="state ${row[1]}">${t[`admin.health.state.${row[1]}`]}: ${row[2]}</span><span class="btn-ghost">${t['admin.health.open']}</span></li>`,
  ).join('')
  const regionRows = REGIONS.map(
    (r) =>
      `<li><span class="mono" dir="ltr">${r}</span><span class="hint">${t['admin.residency.status']}: live</span></li>`,
  ).join('')
  const importRows = ROWS.map(
    (row) =>
      `<tr><td>${row.line}</td><td class="mono" dir="ltr">${row.address}</td><td>${row.role}</td><td>${t[`admin.import.rowClass.${row.verdict}`]} — ${row.detail}</td></tr>`,
  ).join('')
  return `<div class="panel">
    <p class="hint">${t['admin.intro']}</p>
    ${section(
      t['admin.health.title'],
      `<ul class="hrows">${healthRows}</ul>
       <p class="hint">${t['admin.health.computedAt']} 2026-12-03T01:00:00.000Z</p>
       <div class="callout">${t['admin.health.unread']} retention, webhooks, backup</div>`,
      'Every number is read from the source that owns it.',
    )}
    ${section(
      t['admin.residency.title'],
      `<p class="hint">${t['admin.residency.current']} <strong>eu-central</strong></p>
       <ul class="ranges">${regionRows}</ul>
       <p class="hint">${t['admin.residency.fixed']}</p>
       <p class="hint">${t['admin.residency.noMovePath']}</p>`,
    )}
    ${section(
      t['admin.agreements.title'],
      `<p class="hint">Version 4 of 2026-04-15 was accepted by Sam Rivera on 2026-05-01.</p>
       <span class="btn-ghost">${t['admin.agreements.signedCopy']}</span>
       <p class="hint">${t['admin.agreements.once']}</p>
       <span class="btn">${t['admin.agreements.accept']} 4</span>`,
    )}
    ${section(
      t['admin.import.title'],
      `<p class="hint">${t['admin.import.example']} <span class="mono" dir="ltr">address,role</span></p>
       <div class="ctl mono" dir="ltr">sam@example.com,viewer</div>
       <div class="inline"><span class="btn">${t['admin.import.check']}</span><span class="btn">${t['admin.import.send']}</span></div>
       <p class="hint">${t['admin.import.createsNothing']}</p>
       <table><thead><tr><th>${t['admin.import.line']}</th><th>${t['admin.import.address']}</th><th>${t['admin.import.role']}</th><th>${t['admin.import.verdict']}</th></tr></thead><tbody>${importRows}</tbody></table>`,
      t['admin.import.body'],
    )}
    ${section(t['admin.security.title'], `<div class="callout">${t['admin.security.body']}</div>`)}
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
.panel{max-width:56rem;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.page-title{font-size:22px;font-weight:650;margin:0}
.hint{font-size:13px;color:var(--muted);margin:0}
.sec{border:1px solid var(--bd);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;background:var(--panel)}
.sec h2{font-size:16px;font-weight:600;margin:0}
.hrows{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
.hrow{display:flex;flex-direction:column;gap:4px}
.lbl{font-size:14px;font-weight:500}
.state{font-size:13px}
.state.healthy{color:#047857}.state.attention{color:#b45309}.state.unavailable{color:var(--muted)}
.ranges{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.ranges li{display:flex;align-items:center;justify-content:space-between;gap:12px}
.inline{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap}
.ctl{border:1px solid var(--bd);border-radius:8px;padding:8px 10px;font-size:14px;background:var(--bg)}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
.btn{background:var(--btn-bg);color:#fff;border-radius:8px;padding:8px 12px;font-size:14px;white-space:nowrap}
.btn-ghost{color:var(--accent);font-size:13px;white-space:nowrap}
.callout{border-radius:16px;padding:8px 12px;font-size:13px;background:rgba(79,70,229,.14);color:var(--fg)}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:start;padding:6px 4px;border-top:1px solid var(--bd)}
</style></head><body>
<div class="panel"><h1 class="page-title">${t['admin.title']}</h1>${panel(t)}</div>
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
        viewport: { width: 820, height: 1200 },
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
          '.hint, .lbl, .state, .ctl, .mono, h1, h2, .callout, .btn, .btn-ghost, td, th',
        )) {
          if (el.scrollWidth > el.clientWidth + 1) overflows.push(el.textContent.trim().slice(0, 40))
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
