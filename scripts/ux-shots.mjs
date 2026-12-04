/**
 * UX-audit screenshot tool. This is an audit aid, not a test or build.
 * The dev server must be running (or starting) on localhost. Screenshots are
 * written outside the repository and are never committed.
 * Usage: node scripts/ux-shots.mjs [BASE_URL] [OUT_DIR]
 */
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, resolve, join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

export const DEFAULT_BASE = 'http://localhost:3000'
export const DEFAULT_OUT = resolve(tmpdir(), 'ux-shots')
export const ROUTES = [
  ['', 'dashboard'],
  ['review', 'review'],
  ['settings', 'settings'],
  ['courses', 'courses'],
  ['notes', 'notes'],
  ['decks', 'decks'],
  ['focus', 'focus'],
  ['games', 'games'],
  ['metacognition', 'studio'],
  ['tasks', 'tasks'],
  ['boards', 'boards'],
  ['schedule', 'schedule'],
  ['worklog', 'worklog'],
  ['metrics', 'metrics'],
  ['planner', 'planner'],
  ['diagnostics', 'diagnostics'],
  ['diagnostics/spec-honesty', 'diagnostics-spec'],
  ['diagnostics/capacity', 'diagnostics-capacity'],
  ['reading', 'reading'],
  ['reading/studio', 'reading-studio'],
  ['reading/lists', 'reading-lists'],
  ['reading/split', 'reading-split'],
  ['reading/tools', 'reading-tools'],
  ['reading/highlights', 'reading-highlights'],
  ['reading/book/[id]', 'reading-book'],
  ['scene', 'scene'],
  ['definitely-not-a-route', '404'],
]
export const LIGHT_PAGES = new Set([
  'dashboard',
  'review',
  'settings',
  'decks',
  'reading',
  'reading-studio',
  'reading-lists',
  'reading-split',
  'reading-tools',
  'reading-highlights',
  'reading-book',
  'scene',
])

// A dynamic segment is written as `[id]` in ROUTES so the inventory check finds its page file.
// The URL uses the one param the route exports from generateStaticParams; any id renders on web.
export const DYNAMIC_PARAM_SAMPLE = '1'

export function routeInventoryErrors(routes, appRoot) {
  const errors = []
  for (const [route, name] of routes) {
    if (name === '404') continue
    const normalized = route.split('/').filter(Boolean)
    const candidates = [
      join(appRoot, ...normalized, 'page.tsx'),
      join(appRoot, ...normalized, 'page.jsx'),
      join(appRoot, ...normalized, 'page.js'),
    ]
    if (!candidates.some((path) => existsSync(path)))
      errors.push(`${route || '/'} (${name}) has no app page file`)
  }
  return errors
}

export function isLocalBaseUrl(value) {
  try {
    const url = new URL(value)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname)
    )
  } catch {
    return false
  }
}

export function isReadyResponse(response, requestedUrl) {
  if (!response || response.status !== 200 || response.redirected) return false
  try {
    return new URL(response.url || requestedUrl).origin === new URL(requestedUrl).origin
  } catch {
    return false
  }
}

export async function waitUp(
  base,
  {
    fetchImpl = fetch,
    now = Date.now,
    sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms)),
    timeoutMs = 180_000,
  } = {},
) {
  if (!isLocalBaseUrl(base))
    throw new Error(`UX shots require a localhost base URL; received ${base}`)
  const deadline = now() + timeoutMs
  while (now() < deadline) {
    try {
      const response = await fetchImpl(base, {
        signal: AbortSignal.timeout(2500),
        redirect: 'manual',
      })
      if (isReadyResponse(response, base)) return response
    } catch {
      // The server may still be compiling or starting.
    }
    if (now() + 300 > deadline) break
    await sleep(300)
  }
  throw new Error(`dev server never returned HTTP 200 at ${base}`)
}

function routeUrl(base, route) {
  const root = base.endsWith('/') ? base : `${base}/`
  return new URL(route.replace(/\[[^\]]+\]/g, DYNAMIC_PARAM_SAMPLE), root).href
}

async function scrollPage(page) {
  await page.evaluate(async () => {
    const step = Math.max(600, Math.round(window.innerHeight * 0.8))
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolveScroll) => setTimeout(resolveScroll, 180))
    }
    window.scrollTo(0, document.body.scrollHeight)
    await new Promise((resolveScroll) => setTimeout(resolveScroll, 250))
    window.scrollTo(0, 0)
    await new Promise((resolveScroll) => setTimeout(resolveScroll, 250))
  })
}

async function captureRoute(page, base, out, route, name, theme, count) {
  const response = await page.goto(routeUrl(base, route), { waitUntil: 'load', timeout: 60_000 })
  if (!response || response.status >= 400)
    throw new Error(`${route || '/'} returned HTTP ${response?.status ?? 'no response'}`)
  if (name === '404' && response.status !== 404)
    throw new Error('the deliberate missing route did not return HTTP 404')
  await page.waitForTimeout(1800)
  await scrollPage(page)
  await page.waitForTimeout(600)
  const file = `${out}/${theme}-${name}.png`
  await page.screenshot({ path: file, fullPage: true })
  console.log(`ok ${theme}-${name} (#${count})`)
}

export async function captureUxShots({
  base = DEFAULT_BASE,
  out = DEFAULT_OUT,
  chromiumImpl = chromium,
  routes = ROUTES,
  waitForServer = waitUp,
  appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web/app'),
  validateRoutes = true,
} = {}) {
  const routeErrors = validateRoutes ? routeInventoryErrors(routes, appRoot) : []
  if (routeErrors.length)
    throw new Error(`UX shots route inventory is stale: ${routeErrors.join('; ')}`)
  if (!isAbsolute(out)) throw new Error(`output directory must be absolute: ${out}`)
  await waitForServer(base)
  await mkdir(out, { recursive: true })
  const browser = await chromiumImpl.launch()
  let count = 0
  try {
    for (const theme of ['dark', 'light']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      try {
        await context.addInitScript((value) => {
          localStorage.setItem('lh-theme', value)
          localStorage.setItem('lh-onboarding-dismissed', '1')
        }, theme)
        const page = await context.newPage()
        for (const [route, name] of routes) {
          if (theme === 'light' && !LIGHT_PAGES.has(name)) continue
          count++
          await captureRoute(page, base, out, route, name, theme, count)
        }
      } finally {
        await context.close()
      }
    }

    const phone = await browser.newContext({ viewport: { width: 390, height: 844 } })
    try {
      await phone.addInitScript((theme) => {
        localStorage.setItem('lh-theme', theme)
        localStorage.setItem('lh-onboarding-dismissed', '1')
      }, 'dark')
      const page = await phone.newPage()
      for (const [route, name] of routes) {
        count++
        await captureRoute(page, base, out, route, name, 'phone', count)
      }
    } finally {
      await phone.close()
    }
    console.log(`DONE ${count} shots → ${out}`)
    return count
  } finally {
    await browser.close()
  }
}

export async function runCli(argv = process.argv.slice(2)) {
  const base = argv[0] ?? DEFAULT_BASE
  const out = argv[1] ?? DEFAULT_OUT
  try {
    return await captureUxShots({ base, out })
  } catch (error) {
    console.error(error)
    process.exitCode = 1
    return null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runCli()
