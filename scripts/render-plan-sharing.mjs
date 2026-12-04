/**
 * Standalone renders of the three plan-sharing surfaces (spec 19.14 sharing, 19.08 import).
 *
 * Why this and not the page: `next dev` does not serve a route on this box inside one call (a 100s
 * request to /study-plan/share returns nothing), and the same is true of the reminder card's
 * script. So each panel is rendered with `react-dom/server`, the app's own Tailwind stylesheet is
 * compiled through the project's postcss config, and the markup is loaded into headless Chrome at
 * both widths and both themes. The panels are pure props, which is what makes this honest: the
 * pixels are the panel the pages render, with fixture props instead of a live fetch.
 *
 * Each render also fails when the page or the panel is wider than its viewport, so a layout that
 * clips is caught rather than looked at.
 *
 * Run from the repo root: `node scripts/render-plan-sharing.mjs`.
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
import { createTranslator } from '@learning-hub/core'
import { PlanSharesPanel } from '@/components/plan-sharing/PlanSharesPanel'
import { PlanImportPanel } from '@/components/plan-sharing/PlanImportPanel'
import { SharedPlanPanel } from '@/components/plan-sharing/SharedPlanPanel'

const NOW = Date.parse('2026-12-04T09:00:00Z')

const shares = [
  {
    id: 'share-1',
    visibility: 'link',
    scope: { mode: 'plan', includeExamDate: false, includeTargets: true, allowCopy: false },
    createdAt: NOW - 3 * 86_400_000,
    revokedAt: null,
    facts: { accepted: [], copies: 0, empty: true },
  },
  {
    id: 'share-2',
    visibility: 'invite',
    scope: { mode: 'countdown', includeExamDate: true, includeTargets: false, allowCopy: false },
    createdAt: NOW - 86_400_000,
    revokedAt: null,
    facts: { accepted: [{ handle: '@study.buddy', at: NOW - 3_600_000 }], copies: 0, empty: false },
  },
  {
    id: 'share-3',
    visibility: 'link',
    scope: { mode: 'plan', includeExamDate: false, includeTargets: false, allowCopy: false },
    createdAt: NOW - 9 * 86_400_000,
    revokedAt: NOW - 8 * 86_400_000,
    facts: { accepted: [], copies: 0, empty: true },
  },
]

const invites = [
  { id: 'inv-1', shareId: 'share-2', recipientHandle: '@study.buddy', state: 'accepted' },
  { id: 'inv-2', shareId: 'share-2', recipientHandle: 'friend@example.com', state: 'pending' },
]

const preview = {
  rows: [
    { row: 2, action: 'create', title: 'Read chapter 4', dueDate: '2027-01-20', minutes: 45 },
    { row: 3, action: 'merge', title: 'Problem set 3', dueDate: '2027-01-22', minutes: 60, fills: ['minutes'] },
    { row: 4, action: 'skip', reason: 'missing-title' },
  ],
  counts: { create: 1, merge: 1, skip: 1 },
  skipped: [{ row: 4, reason: 'missing-title' }],
}

const batches = [
  { id: 'batch-1', rowCount: 3, createdAt: NOW - 3_600_000, undoneAt: null, created: 2, filled: 1 },
  { id: 'batch-0', rowCount: 12, createdAt: NOW - 6 * 86_400_000, undoneAt: NOW - 5 * 86_400_000, created: 12, filled: 0 },
]

const payload = {
  mode: 'plan',
  publishedAt: NOW,
  title: 'Study plan',
  examDate: '2027-01-20',
  daysRemaining: 47,
  blocks: [
    { title: 'Algebra: quadratics', dailyTarget: 60 },
    { title: 'Physics: mechanics problems', dailyTarget: 45 },
    { title: 'Biology: cell division', dailyTarget: 90 },
    { title: 'Arabic: reading passage', dailyTarget: 60 },
  ],
  completion: { done: 6, total: 14 },
  copyAllowed: true,
  notes: ['anyoneWithLink'],
  excluded: ['noteText', 'cardContents', 'answerHistory', 'dayTargets'],
}

const noop = () => {}

export function html(panel, locale) {
  const { t, dir } = createTranslator(locale)
  // The panels take the app's translator wrapper shape ({ t(key, vars) }), not the bare function.
  const shared = { t: { t: (key, vars) => t(key, vars) }, lang: locale, busy: false }
  const markup = renderToStaticMarkup(
    panel === 'plan-share'
      ? React.createElement(PlanSharesPanel, {
          ...shared,
          shares,
          invites,
          tokenOnce: { token: 'UjDsQZWLdX0dNB7YgghPKeOPbReMMSj3', shareId: 'share-1' },
          onCreate: noop,
          onWithdraw: noop,
          onInvite: noop,
          onCopyLink: noop,
        })
      : panel === 'task-import'
        ? React.createElement(PlanImportPanel, {
            ...shared,
            preview,
            batches,
            onPreview: noop,
            onCommit: noop,
            onUndo: noop,
          })
        : React.createElement(SharedPlanPanel, {
            ...shared,
            payload,
            copied: false,
            onCopy: noop,
          }),
  )
  return { markup, dir }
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
const bundlePath = resolve(webDir, '.harness-plan-sharing.cjs')
writeFileSync(bundlePath, out.outputFiles[0].text)
const require_ = createRequire(import.meta.url)
const { html } = require_(bundlePath)

const cssSource = readFileSync(resolve(webDir, 'app/globals.css'), 'utf8').replace(
  "@import 'katex/dist/katex.min.css';\n",
  '',
)
const css = (await postcss([tailwind()]).process(cssSource, {
  from: resolve(webDir, 'app/globals.css'),
})).css

const PANELS = ['plan-share', 'task-import', 'shared-plan']
const WIDTHS = [360, 1280]
const THEMES = ['dark', 'light']
const shotDir = resolve(webDir, 'ui-screenshots')
mkdirSync(shotDir, { recursive: true })
const browser = await chromium.launch()
let failures = 0
try {
  for (const panel of PANELS) {
    for (const width of WIDTHS) {
      for (const theme of THEMES) {
        const { markup, dir } = html(panel, 'en')
        const page = await browser.newPage({ viewport: { width, height: 900 } })
        await page.setContent(
          `<!doctype html><html lang="en" dir="${dir}" class="${theme === 'dark' ? 'dark' : ''}"><head><meta charset="utf-8"><style>${css}</style></head><body>${markup}</body></html>`,
          { waitUntil: 'load' },
        )
        const measure = await page.evaluate(() => {
          const boxes = [...document.querySelectorAll('main section, main > div')].map((el) => ({
            client: el.clientWidth,
            scroll: el.scrollWidth,
            right: Math.round(el.getBoundingClientRect().right),
          }))
          return {
            pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
            height: document.documentElement.scrollHeight,
            // The widest box that overflows its own content, so a clipped card is named not guessed.
            widestOverflow: boxes.reduce((n, b) => Math.max(n, b.scroll - b.client), 0),
            widestRight: boxes.reduce((n, b) => Math.max(n, b.right), 0),
          }
        })
        const name = `${panel}-${width}-${theme}`
        await page.screenshot({ path: resolve(shotDir, `${name}.png`), fullPage: true })
        const ok = measure.pageOverflow <= 0 && measure.widestOverflow <= 0
        if (!ok) failures += 1
        console.log(JSON.stringify({ shot: name, ...measure, ok }))
        await page.close()
      }
    }
  }
} finally {
  await browser.close()
  rmSync(bundlePath, { force: true })
}
if (failures > 0) {
  console.error(`${failures} render(s) clip`)
  process.exit(1)
}
console.log('all renders fit')
