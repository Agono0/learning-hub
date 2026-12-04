/**
 * Render proof for the room host tools (spec SOC-1301 to SOC-1304), English and Arabic RTL.
 *
 * This is stand-in proof, not a running app: it renders the real component with react-dom/server,
 * loads the markup in headless Chrome twice (en, ar with dir=rtl) and fails non-zero when the page
 * or any element clips its content horizontally. It is here because `next build` and a dev server
 * do not fit on a 2 GB box, and because a screenshot alone cannot fail a build.
 *
 * What it does not cover, and the PR body says so: Tailwind's utility classes are not compiled in
 * this environment (the oxide binary crashes on this box), so spacing and flex utilities are not
 * applied here. The component CSS from `apps/web/app/globals.css` (the panel, button and input
 * rules) is real, and the direction, markup, labels and roles are the ones the app ships.
 *
 * Usage: node scripts/rooms-render-proof.mjs [--keep]
 * Exit: 0 when both renders load and nothing clips, 1 otherwise.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { compile } from 'tailwindcss'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const out = '/tmp/rooms-render-proof'
mkdirSync(out, { recursive: true })

const entry = `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { writeFileSync } from 'node:fs'
import { RoomHostPanel } from '${join(root, 'apps/web/src/components/rooms/RoomHostPanel.tsx')}'
import { createTranslator } from '@learning-hub/core/i18n/index'

const room = {
  code: 'ABC234',
  title: 'Arabic reading circle',
  topic: 'Unit 4: the argument essay',
  timerMode: 'pomodoro',
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  isBreak: false,
  timer: { status: 'idle', startedAtMs: null, durationMs: 0, startedBy: null, permission: 'host' },
  hostId: 'h1',
  capacity: 3,
  locked: true,
  queue: [
    { id: 'q1', alias: 'سارة عبد الرحمن', requestedAt: 1, offeredAt: null },
    { id: 'q2', alias: 'Omar', requestedAt: 2, offeredAt: 3 },
  ],
  mutedIds: ['p2'],
  removedIds: [],
  coHostIds: ['p3'],
  participants: [
    { id: 'h1', alias: 'Ahmed', status: 'studying', streak: 4, cardsReviewed: 31, joinedAt: '2026-12-02T20:00:00.000Z', verified: true },
    { id: 'p2', alias: 'محمود', status: 'studying', streak: 1, cardsReviewed: 4, joinedAt: '2026-12-02T20:01:00.000Z' },
    { id: 'p3', alias: 'Layla', status: 'break', streak: 9, cardsReviewed: 120, joinedAt: '2026-12-02T20:02:00.000Z', verified: true },
  ],
}

for (const locale of ['en', 'ar']) {
  const { t, dir } = createTranslator(locale)
  const markup = renderToStaticMarkup(
    React.createElement(RoomHostPanel, { room, ownId: 'h1', t, onAction: () => {} }),
  )
  writeFileSync('/tmp/rooms-render-proof/' + locale + '.markup.html', markup)
  writeFileSync(
    '/tmp/rooms-render-proof/' + locale + '.dir.txt',
    dir,
  )
}
`

// The entry lives inside the repo so node resolution finds the workspace's node_modules, and it
// is removed again below; nothing temporary is left in the tree.
const entryFile = join(root, '.rooms-render-proof.entry.tsx')
const uiShim = join(root, '.rooms-render-proof.ui.ts')
const renderFile = join(root, '.rooms-render-proof.render.mjs')
writeFileSync(entryFile, entry)
writeFileSync(
  uiShim,
  "export { Button } from './apps/web/src/ui/Button'\nexport { Panel } from './apps/web/src/ui/Panel'\nexport { Badge } from './apps/web/src/ui/Feedback'\n",
)
await build({
  entryPoints: [entryFile],
  alias: { '@/ui': uiShim },
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  // React itself stays external: it ships CommonJS server entry points that an ESM bundle cannot
  // carry, and node resolves them from this repo's node_modules because the file sits in the repo.
  external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime'],
  outfile: renderFile,
  tsconfig: join(root, 'apps/web/tsconfig.json'),
  logLevel: 'error',
})
rmSync(entryFile, { force: true })
rmSync(uiShim, { force: true })
execFileSync(process.execPath, [renderFile], { stdio: 'inherit' })
rmSync(renderFile, { force: true })

// The app's real stylesheet. Tailwind's own compiler is used through its JavaScript API with the
// candidate classes taken from the rendered markup: the native scanner that `@tailwindcss/postcss`
// uses crashes on this box, and `next build` cannot run here at all, so this is the only way to get
// the real utilities into the page. `globals.css` is compiled as-is (theme, components, media
// queries) against the classes the component actually emits.
const globalsPath = join(root, 'apps/web/app/globals.css')
const globals = readFileSync(globalsPath, 'utf8')
const modules = join(root, 'node_modules')

function candidatesIn(markup) {
  const found = new Set()
  for (const match of markup.matchAll(/class="([^"]*)"/g)) {
    for (const token of match[1].split(/\s+/)) {
      if (token) found.add(token)
    }
  }
  return [...found]
}

const compiler = await compile(globals, {
  base: join(root, 'apps/web'),
  loadStylesheet: async (id) => {
    const path = id === 'tailwindcss' ? join(modules, 'tailwindcss/index.css') : join(modules, id)
    return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
  },
})

const measure = `(() => {
  const doc = document.documentElement
  const clipped = []
  for (const el of document.querySelectorAll('*')) {
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') {
      clipped.push((el.tagName + '.' + (el.className || '')).slice(0, 120))
    }
  }
  const pageOverflow = doc.scrollWidth > doc.clientWidth + 1
  const buttons = document.querySelectorAll('button').length
  const labelled = document.querySelectorAll('[aria-label]').length
  document.title = JSON.stringify({ dir: doc.getAttribute('dir'), pageOverflow, clipped: clipped.length, firstClipped: clipped[0] || null, buttons, labelled })
})()`

let failed = false
const results = {}
for (const locale of ['en', 'ar']) {
  const markup = readFileSync(join(out, `${locale}.markup.html`), 'utf8')
  const dir = readFileSync(join(out, `${locale}.dir.txt`), 'utf8').trim()
  const css = compiler.build(candidatesIn(markup))
  const html = `<!doctype html><html lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><title>pending</title><style>${css}</style></head><body><main style="max-width:390px;margin:0 auto;padding:12px">${markup}</main><script>${measure}</script></body></html>`
  const file = join(out, `${locale}.html`)
  writeFileSync(file, html)
  const dom = execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=1500',
      '--window-size=390,1200',
      '--dump-dom',
      `file://${file}`,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  )
  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=1500',
      '--window-size=390,1400',
      `--screenshot=${join(out, `${locale}.png`)}`,
      `file://${file}`,
    ],
    { stdio: ['ignore', 'pipe', 'ignore'] },
  )
  const title = /<title>([^<]*)<\/title>/.exec(dom)?.[1] ?? 'pending'
  let parsed
  try {
    parsed = JSON.parse(title.replace(/&quot;/g, '"'))
  } catch {
    console.error(`render proof: ${locale} did not report a measurement (title: ${title})`)
    failed = true
    continue
  }
  results[locale] = parsed
  if (parsed.dir !== dir) {
    console.error(`render proof: ${locale} rendered dir=${parsed.dir}, expected ${dir}`)
    failed = true
  }
  if (parsed.pageOverflow) {
    console.error(`render proof: ${locale} overflows the page horizontally`)
    failed = true
  }
  if (parsed.clipped > 0) {
    console.error(
      `render proof: ${locale} clips ${parsed.clipped} element(s), first: ${parsed.firstClipped}`,
    )
    failed = true
  }
  if (parsed.buttons < 8) {
    console.error(
      `render proof: ${locale} rendered ${parsed.buttons} buttons, expected the host controls`,
    )
    failed = true
  }
  console.log(`${locale}: ${JSON.stringify(parsed)}`)
}

console.log(`render proof: ${failed ? 'FAILED' : 'ok'} (artifacts in ${out})`)
process.exit(failed ? 1 : 0)
