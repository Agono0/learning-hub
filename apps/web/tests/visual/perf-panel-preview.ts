#!/usr/bin/env node
/**
 * Render the performance panel in a real browser, in both directions, and fail when it clips.
 *
 *   npx tsx apps/web/tests/visual/perf-panel-preview.ts
 *   CHROME_PATH=/usr/bin/google-chrome npx tsx apps/web/tests/visual/perf-panel-preview.ts
 *
 * Why a harness instead of the app: `next dev` never finishes compiling on a 2 GB box, so the screen
 * cannot be opened through the router here. The panel is presentational — it takes its whole model as a
 * prop — so it can be rendered directly with `react-dom/server`, which is the same component the route
 * mounts, with the same strings from the same catalog.
 *
 * What it proves: no horizontal overflow of the document, no element whose content is wider than its box,
 * and the same in Arabic with `dir="rtl"`. A screenshot alone would not fail a re-run; the measurements
 * below do, with a non-zero exit.
 *
 * What it does not prove, said plainly: this is not the app's stylesheet. Tailwind utilities are mirrored
 * in `PREVIEW_CSS` below (the app's own build compiles them), and the colour tokens are read out of
 * `app/globals.css` so the palette is the real one. The layout rules that decide clipping — flex wrap,
 * table layout, padding, max-width — are the ones mirrored here.
 *
 * Artefacts land beside this file in `artifacts/`: one screenshot and one measurement per direction.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PerfBudgetPanel, type PerfPanelModel } from '../../src/components/perf/PerfBudgetPanel'
import { createTranslator } from '../../../../packages/core/src/i18n'
import { ar, en } from '../../../../packages/core/src/i18n/catalogs/lanes/l8e-perf'

const HERE = dirname(new URL(import.meta.url).pathname)
const WEB = join(HERE, '../..')
const ARTIFACTS = join(HERE, 'artifacts')
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'

const css = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
/** The palette, read from the app's own stylesheet rather than retyped. */
function token(name: string, fallback: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css)
  return match ? match[1].trim() : fallback
}

const PREVIEW_CSS = `
/* Mirrors the utilities the panel uses. The app compiles these from Tailwind; here they are written
   out so the harness can run without a build. */
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: var(--hub-bg); color: var(--hub-text); }
.text-start { text-align: start; }
.text-2xl { font-size: 1.5rem; line-height: 2rem; }
.text-sm { font-size: 0.875rem; line-height: 1.25rem; }
.text-xs { font-size: 0.75rem; line-height: 1rem; }
.font-semibold { font-weight: 600; }
.font-medium { font-weight: 500; }
.uppercase { text-transform: uppercase; }
.tracking-wide { letter-spacing: 0.025em; }
.tabular-nums { font-variant-numeric: tabular-nums; }
.whitespace-nowrap { white-space: nowrap; }
.space-y-8 > * + * { margin-top: 2rem; }
.space-y-3 > * + * { margin-top: 0.75rem; }
.space-y-2 > * + * { margin-top: 0.5rem; }
.space-y-1 > * + * { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }
.mt-1 { margin-top: 0.25rem; }
.ms-2 { margin-inline-start: 0.5rem; }
.max-w-2xl { max-width: 42rem; }
.rounded-xl { border-radius: 0.75rem; }
.rounded-lg { border-radius: 0.5rem; }
.rounded-full { border-radius: 9999px; }
.border { border: 1px solid var(--hub-border); }
.border-t { border-top: 1px solid var(--hub-border); }
.border-hub-border { border-color: var(--hub-border); }
.bg-hub-panel { background: var(--hub-panel); }
.bg-hub-panel-2 { background: var(--hub-panel-2); }
.text-tertiary { color: var(--hub-text-3, #a5a8c8); }
.text-faint { color: var(--hub-text-4, #8b8fb5); }
.p-4 { padding: 1rem; }
.p-3 { padding: 0.75rem; }
.p-2 { padding: 0.5rem; }
.pt-3 { padding-top: 0.75rem; }
.px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
.py-0\\.5 { padding-top: 0.125rem; padding-bottom: 0.125rem; }
.flex { display: flex; }
.flex-wrap { flex-wrap: wrap; }
.items-baseline { align-items: baseline; }
.gap-x-3 { column-gap: 0.75rem; }
.gap-y-1 { row-gap: 0.25rem; }
.gap-x-2 { column-gap: 0.5rem; }
.overflow-x-auto { overflow-x: auto; }
.w-full { width: 100%; }
.border-collapse { border-collapse: collapse; }
.align-top { vertical-align: top; }
.block { display: block; }
code { font-family: ui-monospace, monospace; }
table { table-layout: auto; }
th, td { word-break: break-word; }
`

const base: Omit<PerfPanelModel, 't'> = {
  route: {
    path: '/settings/performance',
    surface: 'settings',
    budgetKb: 220,
    verdict: { status: 'over', detail: '268.4 KB of 220 KB, 48.4 KB over.' },
  },
  live: { kb: 268.4, requests: 21, note: null },
  budgets: [
    { surface: 'study', budgetKb: 250, why: 'The daily loop. A learner opens it several times a day on a phone, often on mobile data.', routes: 26 },
    { surface: 'reader', budgetKb: 200, why: 'Reading is the lightest surface in the product: text, a highlight layer and nothing else.', routes: 9 },
    { surface: 'studio', budgetKb: 380, why: 'A studio is a working surface with a canvas, a graph or a 3D scene.', routes: 66 },
    { surface: 'scene', budgetKb: 700, why: 'A 3D scene route paints a WebGL canvas as its content: the engine is the page.', routes: 1 },
    { surface: 'settings', budgetKb: 220, why: 'Settings is visited rarely and read slowly. A large first load here buys nothing.', routes: 10 },
    { surface: 'admin', budgetKb: 260, why: 'Owner and workspace surfaces are used on a desktop by an administrator.', routes: 4 },
    { surface: 'auth', budgetKb: 150, why: 'A sign-in or public share page is the first thing a person sees.', routes: 6 },
    { surface: 'other', budgetKb: 250, why: 'The default for a route no rule names.', routes: 0 },
  ],
  heavy: [
    { pkg: 'three', publishedUnpackedKb: 20538, exempt: false, eagerOn: ['/palace-3d'] },
    { pkg: '@huggingface/transformers', publishedUnpackedKb: 9757, exempt: false, eagerOn: [] },
    { pkg: 'framer-motion', publishedUnpackedKb: 8310, exempt: true, eagerOn: [] },
    { pkg: 'gsap', publishedUnpackedKb: 6127, exempt: false, eagerOn: [] },
    { pkg: 'katex', publishedUnpackedKb: 3950, exempt: false, eagerOn: [] },
    { pkg: 'cmdk', publishedUnpackedKb: 80, exempt: false, eagerOn: [] },
  ],
  debt: [
    { pkg: 'three', kind: 'direct', routeCount: 1, importedBy: 'apps/web/app/palace-3d/page.tsx', why: 'A WebGL engine. Only a 3D route needs it.' },
    { pkg: '@dnd-kit/core', kind: 'direct', routeCount: 1, importedBy: 'apps/web/app/games/page.tsx', why: 'Drag and drop. Only a surface that actually drags something needs it.' },
    { pkg: 'react-markdown', kind: 'indirect', routeCount: 167, importedBy: 'apps/web/src/ui/Markdown.tsx', why: 'A markdown renderer with a remark/rehype pipeline.' },
  ],
  scan: { dateLabel: '2026-12-03', commit: 'abc1234', pages: 180 },
}

/**
 * The budget reasons live in `budgets.json`, which is English today. For the Arabic run they are given in
 * Arabic so the proof exercises long shaped prose, not Latin text inside an RTL frame.
 */
const AR_COPY = {
  verdict: '268.4 كيلوبايت من أصل 220 كيلوبايت، أي 48.4 كيلوبايت فوق الميزانية.',
  why: {
    study: 'الحلقة اليومية. يفتحها المتعلّم عدة مرات في اليوم على الهاتف، وغالبًا على بيانات الجوال.',
    reader: 'القراءة أخف سطح في المنتج: نص وطبقة تظليل ولا شيء آخر.',
    studio: 'الاستوديو سطح عمل فيه لوحة رسم أو رسم بياني أو مشهد ثلاثي الأبعاد.',
    scene: 'مسار مشهد ثلاثي الأبعاد يرسم لوحة WebGL كمحتواه: المحرّك هو الصفحة نفسها.',
    settings: 'الإعدادات تُزار نادرًا وتُقرأ ببطء. تحميل أولي كبير هنا لا يشتري شيئًا.',
    admin: 'سطوح المالك ومساحة العمل تُستخدم على مكتبي بواسطة مسؤول.',
    auth: 'صفحة الدخول أو المشاركة العامة هي أول ما يراه الشخص، ولا يجوز أن تثقل.',
    other: 'الافتراضي لأي مسار لا تسمّيه قاعدة.',
  } as Record<string, string>,
}

const MEASURE = `
<script>
  window.addEventListener('load', () => {
    const clipped = []
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el)
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') continue
      if (el.clientWidth === 0) continue
      if (el.scrollWidth > el.clientWidth + 1) {
        clipped.push({ tag: el.tagName.toLowerCase(), cls: el.className, scroll: el.scrollWidth, client: el.clientWidth })
      }
    }
    const result = {
      dir: document.documentElement.getAttribute('dir'),
      lang: document.documentElement.getAttribute('lang'),
      documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
      documentHeight: document.documentElement.scrollHeight,
      clipped,
      text: document.body.innerText.slice(0, 120),
    }
    const pre = document.createElement('pre')
    // Hidden: a long unbroken JSON line would widen the body and, in RTL, shift what the screenshot
    // captures. It is read out of the DOM, so it never needs to be painted.
    pre.style.display = 'none'
    pre.id = 'perf-result'
    pre.textContent = 'PERF_RESULT:' + JSON.stringify(result)
    document.body.appendChild(pre)
  })
</script>`

function modelFor(locale: 'en' | 'ar'): Omit<PerfPanelModel, 't'> {
  if (locale === 'en') return base
  return {
    ...base,
    route: { ...base.route, verdict: { ...base.route.verdict, detail: AR_COPY.verdict } },
    budgets: base.budgets.map((row) => ({ ...row, why: AR_COPY.why[row.surface] ?? row.why })),
  }
}

function page(locale: 'en' | 'ar'): string {
  const t = createTranslator(locale, { en, ar }).t
  const markup = renderToStaticMarkup(
    React.createElement(PerfBudgetPanel, { model: { ...modelFor(locale), t } }),
  )
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${locale}" dir="${dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>:root { --hub-bg: ${token('hub-bg', '#090a16')}; --hub-panel: ${token('hub-panel', '#141530')}; --hub-panel-2: ${token('hub-panel-2', '#1b1c3c')}; --hub-border: ${token('hub-border', '#262858')}; --hub-text: ${token('hub-text', '#e9eaf6')}; }${PREVIEW_CSS}</style>
</head><body><main style="max-width: 56rem; margin: 0 auto; padding: 1rem;">${markup}</main>${MEASURE}</body></html>`
}

function run(args: string[]): string {
  return execFileSync(CHROME, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

mkdirSync(ARTIFACTS, { recursive: true })
let failures = 0

for (const locale of ['en', 'ar'] as const) {
  const htmlPath = join(ARTIFACTS, `perf-panel-${locale}.html`)
  writeFileSync(htmlPath, page(locale))
  const common = ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--virtual-time-budget=4000']
  const dom = run([...common, '--dump-dom', `file://${htmlPath}`])
  const match = /PERF_RESULT:(\{.*?\})<\/pre>/s.exec(dom)
  if (!match) {
    console.error(`${locale}: the page did not report a measurement`)
    failures += 1
    continue
  }
  const result = JSON.parse(match[1]) as {
    dir: string
    lang: string
    documentOverflow: number
    documentHeight: number
    clipped: Array<{ tag: string; cls: string; scroll: number; client: number }>
    text: string
  }
  // Chrome scales a capture whose window is taller than 2000px, which silently shrinks the type in the
  // artefact. The height below is the measured document height, capped, so the shot is 1:1 or it says so.
  const shotHeight = Math.min(Math.max(result.documentHeight, 600), 2000)
  const png = join(ARTIFACTS, `perf-panel-${locale}.png`)
  run([...common, `--window-size=900,${shotHeight}`, `--screenshot=${png}`, `file://${htmlPath}`])

  const problems: string[] = []
  if (result.documentOverflow > 0) problems.push(`document overflows by ${result.documentOverflow}px`)
  if (result.clipped.length) {
    for (const item of result.clipped.slice(0, 5)) {
      problems.push(`<${item.tag} class="${item.cls}"> is ${item.scroll}px wide in a ${item.client}px box`)
    }
  }
  if (result.dir !== (locale === 'ar' ? 'rtl' : 'ltr')) problems.push(`dir is ${result.dir}`)
  if (locale === 'ar' && !/[ء-ي]/.test(result.text)) problems.push('no Arabic text rendered')

  if (result.documentHeight > 2000) {
    console.warn(`note ${locale}: page is ${result.documentHeight}px tall; the shot covers the top 2000px`)
  }

  const line = `${locale}: dir=${result.dir} overflow=${result.documentOverflow}px clipped=${result.clipped.length} height=${result.documentHeight}px`
  if (problems.length) {
    failures += 1
    console.error(`FAIL ${line}\n  ${problems.join('\n  ')}`)
  } else {
    console.log(`ok   ${line}`)
  }
  writeFileSync(join(ARTIFACTS, `perf-panel-${locale}.json`), `${JSON.stringify(result, null, 2)}\n`)
}

if (failures > 0) {
  console.error(`perf-panel-preview: ${failures} direction(s) failed`)
  process.exit(1)
}
console.log(`perf-panel-preview: both directions rendered, no clipping (artifacts in ${ARTIFACTS})`)
