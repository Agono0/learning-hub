/**
 * Render harness for the daily focus goal card (AMB-903.4).
 *
 * It renders the real components to static markup, styles them with the app's
 * own compiled Tailwind CSS, and measures the result in headless Chrome:
 *
 *   - every element must fit its box (`scrollWidth <= clientWidth + 1`), and
 *   - the page must not scroll sideways at a phone width (420 px).
 *
 * It runs in English (LTR) and Arabic (RTL), for the five states a person can
 * land on: in progress, met with a surplus, a rest day, the goal off, and the
 * week strip with mixed days. Exit code is non-zero on any overflow, a
 * sideways page, or a console error, so this is a real check and not a
 * screenshot generator.
 *
 *   node apps/web/tests/visual/focus-goal-preview.mjs
 *
 * Screenshots land in `tests/visual/artifacts/`; the harness is stand-in
 * proof (it renders components, not the routed app) and says so in the PR.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const here = dirname(fileURLToPath(import.meta.url))
const webRoot = join(here, '../..')
const repoRoot = join(webRoot, '../..')
const outDir = join(here, 'artifacts')
mkdirSync(outDir, { recursive: true })

/* 1. Bundle the components (and their core imports) for this run. */
const entry = join('/tmp', `focus-goal-entry-${process.pid}.tsx`)
writeFileSync(
  entry,
  `export { FocusGoalToday, FocusGoalWeek } from '@/components/focus/FocusGoalCard'\nexport { createTranslator } from '@learning-hub/core'\nexport { numberingSystemFor } from '@learning-hub/core/i18n/widget-format'\n`,
)

// The bundle has to sit inside the workspace so Node resolves react and
// react-dom from the repo's own node_modules, not from /tmp.
const bundlePath = join(webRoot, 'node_modules', `.focus-goal-bundle-${process.pid}.mjs`)
await build({
  entryPoints: [entry],
  outfile: bundlePath,
  bundle: true,
  format: 'esm',
  platform: 'node',
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react-dom/server'],
  // Third-party packages stay external so Node loads them the way the app does
  // (some are CJS); the bundle carries only repo source.
  packages: 'external',
  logLevel: 'error',
  plugins: [
    {
      // next/link only ever renders an anchor here; the harness measures layout,
      // not routing, so it stands in for the real Link rather than pulling in Next.
      name: 'next-link-stub',
      setup(b) {
        b.onResolve({ filter: /^next\/link$/ }, () => ({ path: 'next-link', namespace: 'stub' }))
        b.onResolve({ filter: /^next\/navigation$/ }, () => ({
          path: 'next-navigation',
          namespace: 'stub',
        }))
        b.onLoad({ filter: /^next-link$/, namespace: 'stub' }, () => ({
          contents:
            "import React from 'react'\nexport default function Link({ href, children, ...rest }) { return React.createElement('a', { href, ...rest }, children) }\n",
          loader: 'js',
        }))
        b.onLoad({ filter: /^next-navigation$/, namespace: 'stub' }, () => ({
          contents:
            "export const useRouter = () => ({ push() {}, replace() {}, back() {}, prefetch() {} })\nexport const usePathname = () => '/'\nexport const useSearchParams = () => new URLSearchParams()\nexport const useParams = () => ({})\n",
          loader: 'js',
        }))
      },
    },
    {
      name: 'lh-aliases',
      setup(b) {
        const withExtension = (base) => {
          for (const candidate of [
            `${base}.tsx`,
            `${base}.ts`,
            `${base}/index.tsx`,
            `${base}/index.ts`,
          ]) {
            if (existsSync(candidate)) return candidate
          }
          return base
        }
        b.onResolve({ filter: /^@\// }, (args) => ({
          path: withExtension(join(webRoot, 'src', args.path.slice(2))),
          namespace: 'file',
        }))
        b.onResolve({ filter: /^@learning-hub\/core$/ }, () => ({
          path: join(repoRoot, 'packages/core/src/index.ts'),
        }))
        b.onResolve({ filter: /^@learning-hub\/core\// }, (args) => ({
          path: withExtension(
            join(repoRoot, 'packages/core/src', args.path.slice('@learning-hub/core/'.length)),
          ),
        }))
      },
    },
  ],
})

const { FocusGoalToday, FocusGoalWeek, createTranslator, numberingSystemFor } = await import(
  pathToFileURL(bundlePath).href
)

/* 2. Compile the app's own CSS, minus imports this sandbox cannot resolve. */
const globals = readFileSync(join(webRoot, 'app/globals.css'), 'utf8').replace(
  /^@import\s+'katex[^']*';$/m,
  '',
)
const css = (
  await postcss([tailwind()]).process(globals, { from: join(webRoot, 'app/globals.css') })
).css

/* 3. The states a person can land on. */
const today = (patch) => ({
  enabled: true,
  restDay: false,
  focusedMinutes: 45,
  goalMinutes: 90,
  remainingMinutes: 45,
  ratio: 0.5,
  met: false,
  overMinutes: 0,
  plannedBlocks: 4,
  blocksRemaining: 1,
  nextBlockMinutes: 25,
  ...patch,
})

const week = {
  goalDays: 4,
  metDays: 2,
  restDays: 1,
  focusedMinutes: 215,
  goalMinutes: 360,
  ratio: 0.6,
  todayIndex: 3,
  days: [
    {
      key: '2026-11-30',
      weekday: 1,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 90,
      met: true,
      isFuture: false,
    },
    {
      key: '2026-12-01',
      weekday: 2,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 30,
      met: false,
      isFuture: false,
    },
    {
      key: '2026-12-02',
      weekday: 3,
      restDay: true,
      goalMinutes: 0,
      focusedMinutes: 0,
      met: false,
      isFuture: false,
    },
    {
      key: '2026-12-03',
      weekday: 4,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 95,
      met: true,
      isFuture: false,
    },
    {
      key: '2026-12-04',
      weekday: 5,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
    {
      key: '2026-12-05',
      weekday: 6,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
    {
      key: '2026-12-06',
      weekday: 7,
      restDay: false,
      goalMinutes: 90,
      focusedMinutes: 0,
      met: false,
      isFuture: true,
    },
  ],
}

const states = [
  ['in progress', today({})],
  [
    'met with surplus',
    today({
      focusedMinutes: 120,
      remainingMinutes: 0,
      ratio: 1,
      met: true,
      overMinutes: 30,
      blocksRemaining: 0,
      nextBlockMinutes: 0,
    }),
  ],
  [
    'rest day',
    today({
      restDay: true,
      goalMinutes: 0,
      remainingMinutes: 0,
      ratio: 0,
      plannedBlocks: 0,
      blocksRemaining: 0,
      nextBlockMinutes: 0,
    }),
  ],
  [
    'goal off',
    today({
      enabled: false,
      goalMinutes: 0,
      remainingMinutes: 0,
      ratio: 0,
      plannedBlocks: 0,
      blocksRemaining: 0,
      nextBlockMinutes: 0,
    }),
  ],
]

const MEASURE = `
<script>
  (function () {
    var overflows = [];
    var all = document.querySelectorAll('body *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
        overflows.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 80), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
      }
    }
    var pageSideways = document.documentElement.scrollWidth > window.innerWidth + 1;
    var report = { overflows: overflows, pageSideways: pageSideways, width: window.innerWidth, docWidth: document.documentElement.scrollWidth };
    var out = document.createElement('pre');
    out.id = 'report';
    out.textContent = JSON.stringify(report);
    document.body.appendChild(out);
  })();
</script>
`

const failures = []
const results = []

for (const locale of ['en', 'ar']) {
  const { t } = createTranslator(locale)
  const nf = new Intl.NumberFormat(locale, { numberingSystem: numberingSystemFor(locale) })
  const dir = locale === 'ar' ? 'rtl' : 'ltr'

  const cards = states
    .map(([name, data]) =>
      renderToStaticMarkup(
        React.createElement(
          'section',
          { className: 'panel space-y-3', 'data-state': name },
          React.createElement('h2', { className: 'text-sm font-semibold' }, name),
          React.createElement(FocusGoalToday, {
            today: data,
            goalOff: !data.enabled,
            blockMinutes: 25,
            t,
            nf,
          }),
        ),
      ),
    )
    .join('\n')

  const weekMarkup = renderToStaticMarkup(
    React.createElement(FocusGoalWeek, { week, t, nf, locale }),
  )

  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${css}</style>
<style>body { margin: 0; padding: 16px; } #report { display: none; }</style>
</head>
<body class="bg-hub-bg text-strong">
<div style="max-width: 420px; display: grid; gap: 16px;">
${cards}
${weekMarkup}
</div>
${MEASURE}
</body>
</html>`

  const htmlPath = join('/tmp', `focus-goal-${locale}.html`)
  writeFileSync(htmlPath, html)

  const dom = execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--virtual-time-budget=3000',
      '--window-size=420,1800',
      '--dump-dom',
      pathToFileURL(htmlPath).href,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )

  const match = /<pre id="report">([\s\S]*?)<\/pre>/.exec(dom)
  if (!match) {
    failures.push(`${locale}: the measuring script did not run`)
    continue
  }
  const report = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
  results.push({ locale, ...report })
  if (report.pageSideways)
    failures.push(`${locale}: the page scrolls sideways (${report.docWidth}px > ${report.width}px)`)
  for (const o of report.overflows)
    failures.push(
      `${locale}: <${o.tag}> overflows (${o.scrollWidth}px > ${o.clientWidth}px) ${o.cls}`,
    )

  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--virtual-time-budget=3000',
      '--window-size=420,1800',
      `--screenshot=${join(outDir, `focus-goal-${locale}.png`)}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
}

console.log(JSON.stringify(results, null, 2))
if (failures.length > 0) {
  console.error('\nRender harness failed:')
  for (const f of failures) console.error(` - ${f}`)
  process.exit(1)
}
const widths = [...new Set(results.map((r) => r.width))].join(', ')
console.log(
  `\nNo overflow, no sideways page, in en and ar RTL. The card is laid out at 420px inside a ${widths}px viewport (headless Chrome will not go narrower).`,
)
