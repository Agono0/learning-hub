/**
 * Standalone render of the reminder catch-up card (spec 13 RMD-005).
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
import { createTranslator, formatDate, formatNumber, formatTime } from '@learning-hub/core'
import { buildCatchup, reminderKey } from '@learning-hub/core/reminders/catchup'
import { MissedRemindersList } from '@/components/reminders/MissedRemindersCard'

const NOW = Date.parse('2026-12-03T09:00:00Z')
const h = (n) => NOW - n * 3_600_000

export function html(locale) {
  const plan = buildCatchup(
    [
      { id: reminderKey('task', 1), kind: 'task', title: 'Renew the library card', dueAt: h(5), sourceId: 1 },
      { id: reminderKey('task', 2), kind: 'task', title: 'Send the rent receipt to the landlord before the office closes', dueAt: h(3), sourceId: 2 },
      { id: reminderKey('task', 3), kind: 'task', title: 'Call the clinic back', dueAt: h(2), sourceId: 3 },
      { id: 'exam:9', kind: 'exam', title: 'Mock exam 3', dueAt: h(4), sourceId: 9 },
    ],
    NOW,
  )
  const { t, dir } = createTranslator(locale)
  // Digits pinned to Latin, as the app's default UI chrome does (spec 13.11).
  const markup = renderToStaticMarkup(
    React.createElement(MissedRemindersList, {
      plan,
      t,
      countText: formatNumber(plan.total, locale, undefined, 'latn'),
      formatDue: (iso) =>
        formatDate(new Date(iso), locale, { day: 'numeric', month: 'short', year: undefined }, 'latn') +
        ', ' +
        formatTime(new Date(iso), locale, undefined, 'latn'),
      onDismiss: () => {},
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
const bundlePath = resolve(webDir, '.harness-missed.cjs')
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

const shots = [
  { locale: 'en', width: 420, height: 900, name: 'missed-reminders-group-phone-en' },
  { locale: 'ar', width: 420, height: 900, name: 'missed-reminders-group-phone-ar' },
  { locale: 'ar', width: 1000, height: 900, name: 'missed-reminders-group-desktop-ar' },
]
const shotDir = resolve(webDir, 'ui-screenshots')
mkdirSync(shotDir, { recursive: true })
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
let failures = 0
for (const shot of shots) {
  const { markup, dir } = html(shot.locale)
  const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } })
  await page.setContent(
    `<!doctype html><html lang="${shot.locale}" dir="${dir}"><head><meta charset="utf-8"><style>${css}</style></head><body class="p-4"><main>${markup}</main></body></html>`,
    { waitUntil: 'load' },
  )
  const measure = await page.evaluate(() => {
    const card = document.querySelector('section.panel')
    return {
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      cardOverflow: card ? card.scrollWidth - card.clientWidth : null,
      height: card ? Math.round(card.getBoundingClientRect().height) : null,
    }
  })
  await page.screenshot({ path: resolve(shotDir, `${shot.name}.png`), fullPage: true })
  const bad = measure.pageOverflow > 0 || (measure.cardOverflow ?? 0) > 0
  if (bad) failures += 1
  console.log(JSON.stringify({ shot: shot.name, ...measure, ok: !bad }))
  await page.close()
}
await browser.close()
rmSync(bundlePath, { force: true })
if (failures > 0) {
  console.error(`${failures} render(s) clip`)
  process.exit(1)
}
console.log('all renders fit')
