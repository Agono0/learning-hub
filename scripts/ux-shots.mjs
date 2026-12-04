/**
 * UX-audit screenshot tool. This is an audit aid, not a test or build.
 * The dev server must be running (or starting) on localhost. Screenshots are
 * written outside the repository and are never committed.
 * Routes come from the app tree (every page.tsx under apps/web/app), at widths 360 and 1280, dark and light.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { isAbsolute, resolve, join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const DEFAULT_BASE = 'http://localhost:3000'
export const DEFAULT_OUT = resolve(tmpdir(), 'ux-shots')
export const WIDTHS = [360, 1280]
export const THEMES = ['dark', 'light']
export const NOT_FOUND = ['definitely-not-a-route', '404']
export const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web/app')
export const MANIFEST_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../docs/render-shots.json',
)
const PAGE_FILES = ['page.tsx', 'page.jsx', 'page.js']
const DYNAMIC_SAMPLE = 'sample'

/** Turn app-directory segments into the URL segments a browser would request. */
export function routeSegments(dirSegments) {
  const out = []
  for (const segment of dirSegments) {
    if (/^\(.*\)$/.test(segment) || segment.startsWith('@')) continue // route group or slot
    if (/^\[\[\.\.\..+\]\]$/.test(segment)) continue // optional catch-all: the bare route
    if (/^\[.+\]$/.test(segment)) {
      out.push(DYNAMIC_SAMPLE)
      continue
    }
    out.push(segment)
  }
  return out
}

/** One [route, name, pageFile] row per page file in the app tree, sorted by route, plus the 404 probe. */
export function discoverRoutes(appRoot = APP_ROOT) {
  const found = new Map()
  const walk = (dir, segments) => {
    const entries = readdirSync(dir, { withFileTypes: true })
    const page = PAGE_FILES.find((file) => entries.some((e) => e.isFile() && e.name === file))
    if (page) {
      const route = routeSegments(segments).join('/')
      if (!found.has(route)) found.set(route, join(dir, page))
    }
    for (const entry of entries)
      if (entry.isDirectory() && !entry.name.startsWith('_') && entry.name !== 'node_modules')
        walk(join(dir, entry.name), [...segments, entry.name])
  }
  walk(appRoot, [])
  const rows = [...found.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([route, file]) => [route, route === '' ? 'dashboard' : route.replaceAll('/', '-'), file])
  rows.push([...NOT_FOUND, null])
  return rows
}

export function totalShots(routes, widths = WIDTHS, themes = THEMES) {
  return routes.length * widths.length * themes.length
}

export function shotName(name, width, theme) {
  return `${theme}-${width}-${name}`
}

export function summaryLine(routes, widths = WIDTHS, themes = THEMES) {
  return `${routes.length} routes, ${totalShots(routes, widths, themes)} shots`
}

/** Pick a subset by comma-separated route names or a count taken evenly across the sorted inventory. */
export function selectRoutes(routes, { only, limit } = {}) {
  if (only?.length) {
    const wanted = new Set(only)
    const picked = routes.filter(([route, name]) => wanted.has(name) || wanted.has(route))
    const missing = only.filter((w) => !picked.some(([route, name]) => name === w || route === w))
    if (missing.length) throw new Error(`unknown routes: ${missing.join(', ')}`)
    return picked
  }
  if (limit && limit < routes.length) {
    const pages = routes.filter(([, name]) => name !== '404')
    const step = pages.length / Math.max(1, limit - 1)
    const picked = []
    for (let i = 0; i < limit - 1; i++)
      picked.push(pages[Math.min(pages.length - 1, Math.floor(i * step))])
    picked.push(routes.find(([, name]) => name === '404'))
    return [...new Set(picked)]
  }
  return routes
}

export function routeInventoryErrors(routes, appRoot = APP_ROOT) {
  const live = new Set(discoverRoutes(appRoot).map(([route]) => route))
  return routes
    .filter(([, name]) => name !== '404')
    .filter(([route]) => !live.has(route))
    .map(([route, name]) => `${route || '/'} (${name}) has no app page file`)
}

function gitOut(args, cwd) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

/**
 * Build the manifest. A verdict is only ever carried over when the page file hash is unchanged, so an
 * edited page falls back to "unrun" until someone looks at it again. The script itself writes "captured"
 * or "failed", never "pass": a pass is a person reading the pixels.
 */
export function buildManifest(
  routes,
  {
    previous,
    results = {},
    commit = '',
    appRoot = APP_ROOT,
    widths = WIDTHS,
    themes = THEMES,
  } = {},
) {
  const old = new Map(
    (previous?.routes ?? []).map((row) => [row.route === '/' ? '' : row.route, row]),
  )
  const rows = routes.map(([route, name, file]) => {
    const sha = file ? gitOut(['hash-object', file], dirname(file)) : 'none'
    const prior = old.get(route)
    let verdict = 'unrun'
    if (prior && prior.sha === sha && prior.verdict) verdict = prior.verdict
    if (results[name]) verdict = results[name]
    return { route: route || '/', name, sha, widths, themes, verdict }
  })
  return {
    generated: 'scripts/ux-shots.mjs',
    commit,
    shots: totalShots(routes, widths, themes),
    routes: rows,
  }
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
  return new URL(route, root).href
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

async function captureRoute(page, base, out, route, name, width, theme, count) {
  const response = await page.goto(routeUrl(base, route), { waitUntil: 'load', timeout: 60_000 })
  if (!response || response.status >= 400) {
    if (!(name === '404' && response?.status === 404))
      throw new Error(`${route || '/'} returned HTTP ${response?.status ?? 'no response'}`)
  }
  if (name === '404' && response.status !== 404)
    throw new Error('the deliberate missing route did not return HTTP 404')
  await page.waitForTimeout(1800)
  await scrollPage(page)
  await page.waitForTimeout(600)
  const file = `${out}/${shotName(name, width, theme)}.png`
  await page.screenshot({ path: file, fullPage: true })
  console.log(`ok ${shotName(name, width, theme)} (#${count})`)
}

export async function captureUxShots({
  base = DEFAULT_BASE,
  out = DEFAULT_OUT,
  chromiumImpl,
  routes = discoverRoutes(),
  widths = WIDTHS,
  themes = THEMES,
  waitForServer = waitUp,
  validateRoutes = true,
  appRoot = APP_ROOT,
} = {}) {
  const routeErrors = validateRoutes ? routeInventoryErrors(routes, appRoot) : []
  if (routeErrors.length)
    throw new Error(`UX shots route inventory is stale: ${routeErrors.join('; ')}`)
  if (!isAbsolute(out)) throw new Error(`output directory must be absolute: ${out}`)
  await waitForServer(base)
  await mkdir(out, { recursive: true })
  const launcher = chromiumImpl ?? (await import('@playwright/test')).chromium
  const browser = await launcher.launch()
  const results = {}
  let count = 0
  console.log(summaryLine(routes, widths, themes))
  try {
    for (const theme of themes) {
      for (const width of widths) {
        const context = await browser.newContext({ viewport: { width, height: 900 } })
        try {
          await context.addInitScript((value) => {
            localStorage.setItem('lh-theme', value)
            localStorage.setItem('lh-onboarding-dismissed', '1')
          }, theme)
          const page = await context.newPage()
          for (const [route, name] of routes) {
            count++
            try {
              await captureRoute(page, base, out, route, name, width, theme, count)
              if (results[name] !== 'failed') results[name] = 'captured'
            } catch (error) {
              results[name] = 'failed'
              console.error(`FAIL ${shotName(name, width, theme)}: ${error.message}`)
            }
          }
        } finally {
          await context.close()
        }
      }
    }
    console.log(`DONE ${count} shots → ${out}`)
    return { count, results }
  } finally {
    await browser.close()
  }
}

function flag(argv, name) {
  const i = argv.indexOf(name)
  if (i < 0) return undefined
  const [value] = argv.splice(i, 2).slice(1)
  return value
}

/**
 * Usage: node scripts/ux-shots.mjs [BASE_URL] [OUT_DIR] [--only a,b] [--limit N] [--manifest PATH]
 *        node scripts/ux-shots.mjs --list      prints "N routes, M shots" and exits
 *        node scripts/ux-shots.mjs --write-manifest   rewrites docs/render-shots.json, no browser
 */
export async function runCli(argv = process.argv.slice(2)) {
  const args = [...argv]
  const only = flag(args, '--only')?.split(',').filter(Boolean)
  const limit = Number(flag(args, '--limit')) || undefined
  const manifestPath = flag(args, '--manifest') ?? MANIFEST_PATH
  const list = args.includes('--list')
  const writeOnly = args.includes('--write-manifest')
  const positional = args.filter((a) => !a.startsWith('--'))
  const base = positional[0] ?? DEFAULT_BASE
  const out = positional[1] ?? DEFAULT_OUT
  try {
    const all = discoverRoutes()
    const routes = selectRoutes(all, { only, limit })
    console.log(summaryLine(routes))
    if (list) return null
    const previous = await readFile(manifestPath, 'utf8').then(JSON.parse, () => undefined)
    const commit = gitOut(['rev-parse', 'HEAD'], dirname(APP_ROOT))
    const save = async (results) => {
      // A subset run only updates the rows it touched; the rest keep their last verdict.
      const full = buildManifest(all, { previous, results, commit })
      await writeFile(manifestPath, `${JSON.stringify(full, null, 2)}\n`)
    }
    if (writeOnly) {
      await save({})
      return null
    }
    const { count, results } = await captureUxShots({ base, out, routes })
    await save(results)
    return count
  } catch (error) {
    console.error(error)
    process.exitCode = 1
    return null
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runCli()
