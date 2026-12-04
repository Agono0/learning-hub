#!/usr/bin/env node
/**
 * Visual check for the capture-organize pages in both directions (MSC-001..005, DGS-001/002).
 *
 * /inbox/organize and /inbox/digest are dense list-and-detail surfaces, which is where RTL
 * breaks silently: a meta line mixes an Arabic capture preview, a latin folder path, #tags and
 * numbers, and a parenthesised count can jump to the wrong end. This renders the real strings
 * from the cap-capture-organize catalog (en and ar) in the pages' real markup shapes, with
 * realistic mixed-direction content, and fails non-zero if anything overflows its row.
 *
 * Stand-in, stated plainly: it does not run through the app (the pages need the hub worker or
 * the API for data), so the rows are built by hand to the same markup and class names the pages
 * emit, and the catalog strings are read out of the lane file itself. The type and direction
 * rules are the app's own globals.css, inlined whole.
 *
 * Usage, from the repo root with playwright installed:
 *   node apps/web/tests/visual/capture-organize-preview.mjs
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

/** Read one locale block out of the lane catalog source (single-line string entries). */
function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/cap-capture-organize.ts'),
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

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`))

/** Sample captures: Arabic text with the exact bidi traps (latin path, hash tags, numbers). */
const CAPTURES = [
  {
    id: 412,
    en: 'Cell respiration summary: glycolysis yields 2 ATP (net), the Krebs cycle runs in the matrix',
    ar: 'ملخص التنفس الخلوي: تخمير السكر يعطي 2 ATP (صافي)، ودورة كريبس تعمل في المصفوفة',
    course: 'BIO 101',
    folder: 'bio/unit 1',
    tags: ['respiration', 'exam'],
    tagsAr: ['تنفس', 'امتحان'],
  },
  {
    id: 418,
    en: 'https://example.com/articles/photosynthesis?utm_source=reader saved from the extension',
    ar: 'محاضرة 12: التمثيل الضوئي (الجزء الثاني) — مراجعة قبل الامتحان يوم الخميس 2026/12/10',
    course: null,
    folder: null,
    tags: [],
    tagsAr: [],
  },
]

function organizeRow(c, t, locale) {
  const text = locale === 'ar' ? c.ar : c.en
  const tags = locale === 'ar' ? c.tagsAr : c.tags
  const meta =
    `#${c.id} · new` +
    (c.course ? ` · ${c.course}` : '') +
    (c.folder ? ` · ${c.folder}` : '') +
    (tags.length ? ` · ${tags.map((x) => `#${x}`).join(' ')}` : '')
  return `<li class="row">
    <input type="checkbox" aria-label="#${c.id}">
    <div class="cell">
      <p class="text" dir="auto">${text}</p>
      <p class="meta">${meta}</p>
    </div>
    <button class="ghost" aria-label="${t['caporg.split']}">⧉</button>
  </li>`
}

function digestGroup(t, locale) {
  const heading = locale === 'ar' ? 'أحياء 101' : 'BIO 101'
  const items = CAPTURES.map(
    (c) =>
      `<li class="ditem" dir="auto">#${c.id} · ${(locale === 'ar' ? c.ar : c.en).slice(0, 80)}</li>`,
  ).join('\n')
  return `<section class="panel group">
    <h2>${heading} (2)</h2>
    <ul class="dlist">${items}</ul>
  </section>`
}

function column(locale, dir) {
  const t = catalog(locale)
  return `
  <section class="col" lang="${locale}" dir="${dir}">
    <div class="tag">${locale} (${dir}) — /inbox/organize</div>
    <h1 class="page-title">${t['caporg.title']}</h1>
    <p class="subtitle">${t['caporg.subtitle']}</p>
    <p class="sel">${fill(t['caporg.selected'], { n: 2 })}</p>
    <ul class="list">${CAPTURES.map((c) => organizeRow(c, t, locale)).join('\n')}</ul>
    <div class="panel">
      <h2>${t['caporg.mergesTitle']}</h2>
      <p class="line">${fill(t['caporg.mergeCount'], { n: 3 })} · ${fill(t['caporg.mergeDaysLeft'], { n: 30 })}</p>
      <p class="line">${fill(t['caporg.archiveDone'], { n: 5 })}</p>
      <p class="line">${fill(t['caporg.linksSkipped'], { n: 2 })}</p>
    </div>
    <div class="tag">${locale} (${dir}) — /inbox/digest</div>
    <p class="line">${fill(t['capdg.total'], { n: 2 })}</p>
    <p class="line">${t['capdg.topTags']}: #${locale === 'ar' ? 'تنفس' : 'respiration'} (2)، #${locale === 'ar' ? 'امتحان' : 'exam'} (1)</p>
    ${digestGroup(t, locale)}
  </section>`
}

function page() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'IBM Plex Sans Arabic';src:url('file://${FONTS}/IBM-Plex-Sans-Arabic.woff2') format('woff2');font-weight:400 700;font-display:block}
body{margin:0;padding:20px;background:#faf9f5;color:#1f1d1a;font:14px/1.55 'IBM Plex Sans Arabic',system-ui,sans-serif;width:900px}
.col{max-width:48rem;margin:0 auto 24px}
.tag{font-size:11px;color:#777;margin:12px 0 4px;direction:ltr;text-align:left}
.page-title{font-size:20px;font-weight:650;margin:0}
.subtitle{font-size:13px;color:#666;margin:2px 0 8px}
.sel{font-size:13px;font-weight:500}
.list{margin:0;list-style:none;padding:0;display:flex;flex-direction:column;gap:8px}
.row{display:flex;align-items:flex-start;gap:8px;padding:12px;border:1px solid #ddd;border-radius:16px;background:#fff}
.cell{min-width:0;flex:1}
.text{margin:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.meta{margin:0;font-size:12px;color:#777}
.panel{border:1px solid #ddd;border-radius:16px;padding:12px;margin-top:8px;background:#fff}
.panel h2{font-size:14px;font-weight:500;margin:0 0 6px}
.line{font-size:12px;color:#555;margin:2px 0}
.group h2{font-size:14px;font-weight:500;margin:0 0 6px}
.dlist{margin:0;list-style:none;padding:0}
.ditem{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:2px 0}
.ghost{background:none;border:0;font-size:14px;cursor:pointer}
${readFileSync(join(REPO, 'apps/web/app/globals.css'), 'utf8')}
</style></head><body>
${column('en', 'ltr')}
${column('ar', 'rtl')}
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

  const htmlPath = join(ARTIFACTS, 'capture-organize-preview.html')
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
      for (const el of col.querySelectorAll('.text, .meta, .line, .ditem, h1, h2, .sel')) {
        if (el.scrollWidth > el.clientWidth + 1) overflows.push(el.textContent.slice(0, 40))
      }
      out[col.getAttribute('lang')] = {
        direction: getComputedStyle(col).direction,
        title: col.querySelector('h1')?.textContent,
        overflows,
      }
    }
    return out
  })

  const shot = join(ARTIFACTS, 'capture-organize-preview.png')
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
