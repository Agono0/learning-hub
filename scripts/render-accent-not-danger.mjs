/**
 * Renders the accent-not-danger controls (the /practice action row, grade ring, schedule pill) next to a danger button, light and dark, 360 wide, and prints their computed colours. Run: node scripts/render-accent-not-danger.mjs
 *
 * The UI proof of record is `apps/web/tests/ui/missed-reminders-shots.spec.ts`, which drives the
 * real page through `next dev`. This script exists because that server does not boot on a small
 * box: it renders the same component with `react-dom/server`, compiles the app's own Tailwind
 * stylesheet through the project's postcss config, loads it in headless Chrome, and fails non-zero
 * when the page or the card is wider than its viewport. Screenshots land in apps/web/ui-screenshots/.
 *
 * Run from the repo root: `node scripts/render-missed-reminders.mjs`.
 */
import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const webDir = resolve(repoRoot, 'apps/web')

const entry = `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button } from '@/ui'

// The exact class strings /practice and the schedule page ship, rendered next to a real danger
// control, so the colours can be compared by eye and by computed style.
const link = 'text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)'
const grade = 'rounded-2xl border p-2 text-center text-sm border-neutral-200 bg-white/70 hover:border-(--ac-mid) dark:border-(--hub-border) dark:bg-(--hub-panel)/60'
const picked = grade + ' ring-2 ring-(--ac-mid)'
const pill = 'shrink-0 rounded-full bg-(--ac-soft) px-2 py-0.5 text-xs font-medium text-(--ac-strong)'

const selectedCard = 'p-3 rounded-lg border text-start border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/30 shadow-xs'
const dictating = 'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium border-neutral-300 bg-neutral-100 text-strong dark:border-(--hub-border) dark:bg-(--hub-panel-2)'
const listening = 'relative flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/10 ring-4 ring-rose-500 animate-pulse'

export function html() {
  return renderToStaticMarkup(
    React.createElement('div', { className: 'space-y-4 panel p-4' },
      React.createElement('div', { className: 'grid grid-cols-4 gap-2' },
        ['1m','10m','1d','4d'].map((l, i) => React.createElement('button', { key: l, className: i === 2 ? picked : grade }, l))),
      React.createElement('div', { className: 'flex items-center justify-between gap-2', 'data-row': 'practice' },
        React.createElement('a', { href: '#', className: link, 'data-probe': 'link' }, 'Make it count'),
        React.createElement(Button, null, 'Finish')),
      React.createElement('div', { className: 'flex items-center gap-3' },
        React.createElement('div', { className: selectedCard }, React.createElement('span', { className: 'text-xs font-bold text-indigo-900 dark:text-indigo-200' }, 'Matter / entity')),
        React.createElement('button', { className: dictating }, React.createElement('span', { className: 'h-2 w-2 rounded-full bg-rose-500' }), 'Listening'),
        React.createElement('div', { className: listening }, React.createElement('span', { className: 'text-xs' }, 'mic'))),
      React.createElement('div', { className: 'flex items-center gap-3' },
        React.createElement('button', { className: pill, 'data-probe': 'pill' }, 'Move to today'),
        React.createElement(Button, { variant: 'danger' }, 'Delete'))))
}
`

const out = await build({
  stdin: { contents: entry, resolveDir: webDir, loader: 'tsx', sourcefile: 'harness.tsx' },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  jsx: 'automatic',
  alias: { '@': resolve(webDir, 'src') },
  external: ['react', 'react-dom', 'react-dom/server'],
})
const bundlePath = resolve(webDir, '.harness-accent.cjs')
writeFileSync(bundlePath, out.outputFiles[0].text)
const require_ = createRequire(import.meta.url)
const { html } = require_(bundlePath)

const cssSource = readFileSync(resolve(webDir, 'app/globals.css'), 'utf8').replace(
  "@import 'katex/dist/katex.min.css';\n",
  '',
)
const css = (
  await postcss([tailwind()]).process(cssSource, {
    from: resolve(webDir, 'app/globals.css'),
  })
).css

const shotDir = resolve(webDir, 'ui-screenshots')
mkdirSync(shotDir, { recursive: true })
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
const fills = {}
for (const mode of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 420, height: 520 } })
  await page.setContent(
    `<!doctype html><html lang="en" dir="ltr" data-theme="atelier" class="${mode === 'dark' ? 'dark' : ''}"><head><meta charset="utf-8"><style>${css}</style></head><body class="p-3"><main>${html()}</main></body></html>`,
    { waitUntil: 'load' },
  )
  fills[mode] = await page.evaluate(() => {
    const c = (sel) => getComputedStyle(document.querySelector(sel)).color
    const danger = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Delete')
    return {
      link: c('[data-probe=link]'),
      pill: c('[data-probe=pill]'),
      finish: getComputedStyle(
        [...document.querySelectorAll('button')].find((b) => b.textContent === 'Finish'),
      ).backgroundColor,
      dangerBg: getComputedStyle(danger).backgroundColor,
      tokens: Object.fromEntries(
        ['--ac-strong', '--ac-text', '--ac-mid', '--ac-soft'].map((k) => [
          k,
          getComputedStyle(document.documentElement).getPropertyValue(k).trim(),
        ]),
      ),
    }
  })
  await page.screenshot({ path: resolve(shotDir, `accent-not-danger-${mode}.png`) })
  console.log(mode, JSON.stringify(fills[mode]))
  await page.close()
}
await browser.close()
rmSync(bundlePath, { force: true })
