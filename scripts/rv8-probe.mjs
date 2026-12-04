/**
 * RV-8 probe: the sweep's capture path plus the docs/render-verification.md checks, as data.
 *
 * The sweep (scripts/ux-shots.mjs, RV-1) answers "is there a picture". RV-8 has to answer "what
 * does the picture show", for 80 routes, and a person reading 320 PNGs cannot say why a page is
 * wrong. This runs the same capture (same waits, same scroll, same file names through
 * `shotName`) and records, per shot, the facts a verdict line needs: sideways scroll at the
 * width, raw i18n keys rendered as text, dark surfaces on a light page, console and page errors,
 * the resolved `--hub-bg`, and the document direction.
 *
 * Usage (a dev server must be answering on --base; this is an audit aid, not a gate):
 *   node scripts/rv8-probe.mjs --out /tmp/rv8/shots --log /tmp/rv8/progress.jsonl
 *   node scripts/rv8-probe.mjs --only analogy,cards --only-shots light-1280
 *
 * One JSON line per shot is appended to --log, so an interrupted run resumes where it stopped:
 * a route with a logged shot is skipped. PNGs are written outside the repository and never
 * committed; docs/render-shots.json stays the record of what has been looked at.
 */
import { mkdir, appendFile, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { discoverRoutes, selectRoutes, shotName } from './ux-shots.mjs'

const require = createRequire(import.meta.url)

/** RV-8's 80 routes, grouped by the area the verdict table is read in. */
export const GROUPS = {
  'method core 1': [
    'analogy',
    'anchored',
    'apprenticeship',
    'argumentation',
    'causal',
    'chunks',
    'cognitive-load',
    'conceptual-change',
    'consistency',
    'context-variability',
    'contrasting',
    'deliberate',
    'difficulty',
  ],
  'method core 2': [
    'dual-coding',
    'dual-process',
    'elaborative-interrogation',
    'epistemic',
    'equilibrium',
    'feedback-studio',
    'feynman',
    'flexibility',
    'generation',
    'implementation-intentions',
    'inquiry',
    'interactivity',
    'interference',
  ],
  'method core 3': [
    'interleaving',
    'model-inquiry',
    'motivation',
    'online',
    'pair',
    'peer-instruction',
    'physiology',
    'productive-failure',
    'prototype-exemplar',
    'reciprocal-teaching',
    'retrieval-forgetting',
    'scaffolding',
    'self-explanation',
  ],
  'method core 4': [
    'skills',
    'sleep-tmr',
    'srl',
    'step-up',
    'successive-relearning',
    'system-dynamics',
    'threshold',
    'tutor',
    'voice-tutor',
    'weakness',
    'weekly',
    'workload',
    'zpd',
  ],
  'inbox and tasks': [
    'inbox',
    'inbox/automation',
    'inbox/digest',
    'inbox/organize',
    'inbox/rules',
    'tasks/finish-day',
    'tasks/projects',
    'tasks/projects/detail',
    'tasks/tags',
    'tasks/tags/detail',
  ],
  'idea tools': [
    'audio-commute',
    'capture/share',
    'card-schedule',
    'cards',
    'categorization',
    'collaborative',
    'comments',
    'complex-problem-solving',
    'curiosity',
    'databases',
    'debate',
    'focus/goals',
    'free-recall',
    'habits',
    'ideas',
    'journal',
    'quotes',
    'retention-planner',
  ],
}

export const ALL_ROUTES = Object.values(GROUPS).flat()

/** The probe, evaluated in the page. Every list is capped so one broken route cannot flood a line. */
export function probe() {
  const de = document.documentElement
  const out = {
    scrollWidth: de.scrollWidth,
    clientWidth: de.clientWidth,
    scrollHeight: document.body.scrollHeight,
    hubBg: getComputedStyle(de).getPropertyValue('--hub-bg').trim(),
    dir: de.dir,
    title: document.title,
    h1: (document.querySelector('h1')?.innerText || '').slice(0, 120),
    textLen: (document.body.innerText || '').length,
    keys: [],
    dark: [],
  }
  // A catalog key rendered as text: three or more dot-separated segments and no spaces.
  const keyRe = /^[a-z][A-Za-z0-9]*(\.[a-zA-Z0-9_-]+){2,}$/
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    const text = (node.nodeValue || '').trim()
    if (text && keyRe.test(text) && out.keys.length < 6) out.keys.push(text.slice(0, 80))
    node = walker.nextNode()
  }
  const luminance = (colour) => {
    const match = colour.match(/rgba?\(([^)]+)\)/)
    if (!match) return null
    const [r, g, b, a] = match[1].split(',').map(Number)
    if (a === 0) return null
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }
  // A dark painted box on a light page is the dark-token bug: the light half of the surface is
  // missing, so a navy panel sits on cream.
  for (const el of document.body.querySelectorAll('*')) {
    const box = el.getBoundingClientRect()
    if (box.width * box.height < 8000) continue
    const bg = getComputedStyle(el).backgroundColor
    const lum = luminance(bg)
    if (lum !== null && lum < 0.22 && out.dark.length < 8)
      out.dark.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 120),
        bg,
        w: Math.round(box.width),
        h: Math.round(box.height),
      })
  }
  return out
}

/** The sweep's scroll pass: reveal-on-scroll surfaces are only composed once they have been seen. */
async function scrollPage(page) {
  await page.evaluate(async () => {
    const step = Math.max(600, Math.round(window.innerHeight * 0.8))
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 180))
    }
    window.scrollTo(0, document.body.scrollHeight)
    await new Promise((r) => setTimeout(r, 250))
    window.scrollTo(0, 0)
    await new Promise((r) => setTimeout(r, 250))
  })
}

function flag(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return undefined
  return argv.splice(i, 2)[1]
}

export async function runCli(argv = process.argv.slice(2)) {
  const args = [...argv]
  const base = flag(args, '--base') ?? 'http://localhost:3000'
  const out = resolve(flag(args, '--out') ?? resolve(tmpdir(), 'rv8-shots'))
  const log = resolve(flag(args, '--log') ?? resolve(tmpdir(), 'rv8-progress.jsonl'))
  const only = flag(args, '--only')?.split(',').filter(Boolean)
  const onlyShots = (flag(args, '--only-shots') ?? '').split(',').filter(Boolean)
  const widths = [1280, 360].filter(
    (w) => !onlyShots.length || onlyShots.some((s) => s.endsWith(String(w))),
  )
  const themes = ['light', 'dark'].filter(
    (t) => !onlyShots.length || onlyShots.some((s) => s.startsWith(t)),
  )

  const routes = selectRoutes(discoverRoutes(), { only })
  await mkdir(out, { recursive: true })
  const done = new Set()
  if (existsSync(log))
    for (const line of (await readFile(log, 'utf8')).split('\n'))
      if (line.trim()) {
        const row = JSON.parse(line)
        if (!row.error) done.add(`${row.name}|${row.shot}`)
      }
  const record = (row) => appendFile(log, `${JSON.stringify(row)}\n`)

  const { chromium } = require('@playwright/test')
  const browser = await chromium.launch({
    ...(process.env.BROWSER_RENDER_CHROME
      ? { executablePath: process.env.BROWSER_RENDER_CHROME }
      : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  })
  const failed = []
  let shot = 0
  try {
    for (const theme of themes) {
      for (const width of widths) {
        const context = await browser.newContext({ viewport: { width, height: 900 } })
        await context.addInitScript((value) => {
          localStorage.setItem('lh-theme', value)
          localStorage.setItem('lh-onboarding-dismissed', '1')
        }, theme)
        const page = await context.newPage()
        const errors = []
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 200))
        })
        page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`))
        for (const [route, name] of routes) {
          const key = `${name}|${theme}-${width}`
          if (done.has(key)) continue
          const started = Date.now()
          errors.length = 0
          try {
            const response = await page.goto(`${base}${route ? `/${route}` : '/'}`, {
              waitUntil: 'domcontentloaded',
              timeout: 120_000,
            })
            if (!response || response.status >= 400) throw new Error(`HTTP ${response?.status}`)
            await page.waitForTimeout(2500)
            await scrollPage(page)
            await page.waitForTimeout(600)
            const facts = await page.evaluate(probe)
            await page.screenshot({
              path: `${out}/${shotName(name, width, theme)}.png`,
              fullPage: true,
            })
            await record({
              name,
              route,
              shot: `${theme}-${width}`,
              ms: Date.now() - started,
              ...facts,
              errors: errors.slice(0, 4),
            })
            shot++
            console.log(`ok ${shotName(name, width, theme)} ${Date.now() - started}ms`)
          } catch (error) {
            failed.push(name)
            await record({
              name,
              route,
              shot: `${theme}-${width}`,
              error: String(error.message).slice(0, 300),
            })
            console.error(`FAIL ${shotName(name, width, theme)}: ${error.message}`)
          }
        }
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
  console.log(
    `${shot} shots written to ${out}; ${failed.length} failed: ${[...new Set(failed)].join(', ')}`,
  )
  if (failed.length) process.exitCode = 1
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) await runCli()
