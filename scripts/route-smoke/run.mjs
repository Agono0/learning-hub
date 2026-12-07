#!/usr/bin/env node
/**
 * The route smoke sweep: request every page route the manifest lists, and record a verdict for each.
 *
 * A route passes only when all three hold:
 *   1. the response status is 2xx;
 *   2. the HTML carries none of the app's error-boundary markers (the route's own boundary, the root
 *      one, or Next's own server-exception page);
 *   3. nothing was written to the server's stdout/stderr as an error, and no unhandled rejection was
 *      reported, between the moment the request was sent and the moment its body was read.
 *
 * Anything else is a verdict with a reason and the first error text, so a failure can be diagnosed
 * from the verdict file without re-running the sweep.
 *
 * Modes
 *   --mode build    (default, what CI runs) `npm run build` in apps/web, then `next start`.
 *   --mode dev      `next dev`. For a machine that cannot build; renders the same pages through the
 *                   dev compiler, which reports errors the production build would have caught
 *                   earlier. Verdicts say which mode produced them.
 *   --mode attach   Use an already-running server at --base-url. Console capture is unavailable in
 *                   this mode and every verdict records `console: "not-captured"`.
 *
 * Sharding
 *   --shard n/m splits the page list by its position in the committed manifest, so shard 2/8 holds
 *   the same routes on every machine and a re-run of one shard reproduces the same set. Each shard
 *   writes `verdicts-<n>-of-<m>.json`; `summary.mjs` merges them.
 *
 * Auth
 *   The runner seeds a fresh database (seed.ts), starts the server on it, and redeems a real pairing
 *   secret at POST /api/auth/pair, so every request carries the session cookie the app itself issued.
 *
 * Usage
 *   node scripts/route-smoke/run.mjs --shard 1/8 --out /tmp/route-smoke
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../..')
const webDir = join(repoRoot, 'apps/web')

/** Markers the app's own boundaries and Next's server error page leave in the HTML. */
export const ERROR_MARKERS = [
  { marker: 'Something went wrong', why: 'the app error boundary rendered' },
  { marker: 'Application error: a server-side exception', why: "Next's server exception page" },
  { marker: '__next_error__', why: "Next's internal error marker" },
  { marker: 'An unexpected error interrupted this page', why: 'the route error boundary rendered' },
]

/** Lines that count as an error in the server log. Kept narrow on purpose: a line is an error when
 *  it says so, not when it contains the word in passing. */
export const ERROR_LINE = [
  /\bunhandledRejection\b/i,
  /\bunhandled promise rejection\b/i,
  /\bUnhandledPromiseRejection\b/,
  /\buncaughtException\b/i,
  /^\s*⨯\s/,
  /\bTypeError\b/,
  /\bReferenceError\b/,
  /\bRangeError\b/,
  /Failed to compile/i,
  /\bError:\s/,
  /\[route-smoke\]/,
]

export function isErrorLine(line) {
  return ERROR_LINE.some((re) => re.test(line))
}

export function errorMarkerIn(html) {
  return ERROR_MARKERS.find((m) => html.includes(m.marker)) ?? null
}

function parseArgs(argv) {
  const out = { mode: 'build', shard: '1/1', out: join(repoRoot, 'route-smoke'), port: 3210 }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--mode') out.mode = argv[++i]
    else if (a === '--shard') out.shard = argv[++i]
    else if (a === '--out') out.out = resolve(argv[++i])
    else if (a === '--port') out.port = Number(argv[++i])
    else if (a === '--base-url') out.baseUrl = argv[++i].replace(/\/$/, '')
    else if (a === '--manifest') out.manifest = resolve(argv[++i])
    else if (a === '--db') out.db = resolve(argv[++i])
    else if (a === '--only') out.only = argv[++i].split(',').map((s) => s.trim())
    else if (a === '--timeout-ms') out.timeoutMs = Number(argv[++i])
    else if (a === '--skip-build') out.skipBuild = true
    else if (a === '--shots') out.shots = true
    else if (a === '--help' || a === '-h') {
      console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0])
      process.exit(0)
    } else {
      console.error(`[route-smoke] unknown argument: ${a}`)
      process.exit(2)
    }
  }
  return out
}

function parseShard(value) {
  const m = /^(\d+)\/(\d+)$/.exec(value)
  if (!m) throw new Error(`--shard must look like n/m, got ${value}`)
  const n = Number(m[1])
  const total = Number(m[2])
  if (n < 1 || total < 1 || n > total) throw new Error(`--shard ${value} is out of range`)
  return { index: n, total }
}

/** The server log, kept as a timestamped ring so a line can be attributed to the request in flight. */
function startLog() {
  const lines = []
  const push = (stream) => (chunk) => {
    for (const line of chunk.toString().split('\n')) {
      if (line.trim() === '') continue
      lines.push({ t: Date.now(), stream, line: line.slice(0, 4000) })
      if (lines.length > 5000) lines.shift()
    }
  }
  return {
    lines,
    attach(child) {
      child.stdout?.on('data', push('stdout'))
      child.stderr?.on('data', push('stderr'))
    },
    /** Error lines whose timestamp falls inside the request window. */
    between(t0, t1) {
      return lines.filter((l) => l.t >= t0 && l.t <= t1 && isErrorLine(l.line)).map((l) => l.line)
    },
  }
}

function run(command, args, options) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, { stdio: 'inherit', ...options })
    child.on('error', rejectPromise)
    child.on('exit', (code) =>
      code === 0
        ? resolvePromise()
        : rejectPromise(new Error(`${command} ${args.join(' ')} exited with ${code}`)),
    )
  })
}

function seed(dbPath) {
  return new Promise((resolvePromise, rejectPromise) => {
    const args = ['tsx', join(here, 'seed.ts')]
    if (dbPath) args.push('--db', dbPath)
    const child = spawn('npx', args, {
      cwd: repoRoot,
      // The seed guard refuses under NODE_ENV=production; this process is not the server.
      env: { ...process.env, NODE_ENV: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d.toString()))
    child.stderr.on('data', (d) => (stderr += d.toString()))
    child.on('error', rejectPromise)
    child.on('exit', (code) => {
      const line = stdout.split('\n').find((l) => l.startsWith('ROUTE_SMOKE_SEED '))
      if (code !== 0 || !line) {
        rejectPromise(
          new Error(`seed failed (${code}): ${stderr.slice(-2000) || stdout.slice(-2000)}`),
        )
        return
      }
      resolvePromise(JSON.parse(line.slice('ROUTE_SMOKE_SEED '.length)))
    })
  })
}

async function waitForServer(baseUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(baseUrl + '/api/health', { redirect: 'manual' })
      if (res.status < 500) return true
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}

async function signIn(baseUrl, secret) {
  const res = await fetch(baseUrl + '/api/auth/pair', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: baseUrl,
      'sec-fetch-site': 'same-origin',
    },
    body: JSON.stringify({ secret, deviceLabel: 'route-smoke' }),
  })
  const body = await res.text()
  if (res.status !== 201) {
    throw new Error(`pairing refused: ${res.status} ${body.slice(0, 500)}`)
  }
  const cookies = res.headers.getSetCookie?.() ?? []
  if (cookies.length === 0) throw new Error('pairing returned no session cookie')
  return cookies.map((c) => c.split(';')[0]).join('; ')
}

/**
 * The verdict for one response, as a pure function so the rules can be tested without a server.
 * Order matters: a 500 that also logged a console error is still a 500.
 */
export function classify({ failure, status, marker, consoleErrors, dynamic }) {
  if (failure) return { verdict: 'fail', reason: failure }
  if (status >= 500) return { verdict: 'fail', reason: `HTTP ${status}` }
  if (marker) return { verdict: 'fail', reason: marker.why }
  if (consoleErrors.length > 0) return { verdict: 'fail', reason: 'console error during render' }
  if (status >= 300 && status < 400) return { verdict: 'redirect', reason: `HTTP ${status}` }
  if (status === 404 && dynamic)
    return { verdict: 'skipped', reason: 'dynamic route: the placeholder id has no row' }
  if (status >= 200 && status < 300) return { verdict: 'pass', reason: null }
  return { verdict: 'fail', reason: `HTTP ${status}` }
}

/** Shard by position in the committed manifest, so shard n/m holds the same routes everywhere. */
export function shardRoutes(routes, shard) {
  return routes.filter((_, i) => i % shard.total === shard.index - 1)
}

/**
 * The file name a failed route's screenshot is written under: the path with its separators turned
 * into dashes, so `/courses/course` is `courses-course.png` and `/` is `root.png`. Pure, so the
 * naming can be tested without a browser.
 */
export function shotFileFor(routePath) {
  const slug = routePath
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug === '' ? 'root' : slug}.png`
}

export async function requestRoute(baseUrl, route, cookie, timeoutMs, log, captureConsole) {
  const target = baseUrl + (route.probe ?? route.path)
  const t0 = Date.now()
  let status = 0
  let html = ''
  let location = null
  let failure = null
  try {
    const res = await fetch(target, {
      headers: cookie ? { cookie } : {},
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
    status = res.status
    location = res.headers.get('location')
    html = await res.text()
  } catch (error) {
    failure = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  }
  const t1 = Date.now()
  const consoleErrors = captureConsole ? log.between(t0, t1) : []
  const marker = errorMarkerIn(html)
  const dynamic = Boolean(route.probe)

  const { verdict, reason: baseReason } = classify({
    failure,
    status,
    marker,
    consoleErrors,
    dynamic,
  })
  const reason = verdict === 'redirect' && location ? `${baseReason} -> ${location}` : baseReason

  return {
    path: route.path,
    requested: route.probe ?? route.path,
    file: route.file,
    status,
    verdict,
    reason,
    location,
    errorText: consoleErrors[0] ?? failure ?? (marker ? `${marker.marker} in HTML` : null),
    consoleErrors: consoleErrors.slice(0, 5),
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const shard = parseShard(opts.shard)
  const manifest = JSON.parse(readFileSync(opts.manifest ?? join(here, 'manifest.json'), 'utf8'))
  let routes = manifest.routes.filter((r) => r.kind === 'page')
  if (opts.only) routes = routes.filter((r) => opts.only.includes(r.path))
  routes = shardRoutes(routes, shard)

  mkdirSync(opts.out, { recursive: true })
  const log = startLog()
  const timeoutMs = opts.timeoutMs ?? (opts.mode === 'dev' ? 90000 : 30000)
  const captureConsole = opts.mode !== 'attach'
  let baseUrl = opts.baseUrl ?? `http://127.0.0.1:${opts.port}`
  let child = null
  let cookie = ''
  let browser = null
  const startedAt = new Date().toISOString()

  /**
   * What the reader saw on a route that failed. A verdict says a page answered 200 with an error
   * boundary in it; only the picture says which boundary and what it covered.
   *
   * The browser is launched once per shard, not once per route, and it carries the session cookie the
   * sweep signed in with, so the shot is the page a signed-in person gets rather than a sign-in
   * screen. A screenshot that fails is recorded on the verdict and never changes the verdict itself.
   */
  const shoot = async (route, result) => {
    try {
      if (!browser) {
        // Resolved from apps/web, which depends on @playwright/test: the repo root does not, and a
        // bare `import('playwright')` here would depend on workspace hoisting.
        const { chromium } = createRequire(join(webDir, 'package.json'))('@playwright/test')
        browser = await chromium.launch({ args: ['--no-proxy-server'] })
      }
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
      if (cookie) {
        await context.addCookies(
          cookie.split('; ').map((pair) => {
            const at = pair.indexOf('=')
            return { name: pair.slice(0, at), value: pair.slice(at + 1), url: baseUrl }
          }),
        )
      }
      const page = await context.newPage()
      try {
        await page.goto(baseUrl + route.path, { waitUntil: 'load', timeout: 30000 })
        await page.waitForTimeout(500)
        mkdirSync(join(opts.out, 'shots'), { recursive: true })
        const rel = join('shots', shotFileFor(route.path))
        await page.screenshot({ path: join(opts.out, rel), fullPage: true })
        result.shot = rel
      } finally {
        await context.close()
      }
    } catch (error) {
      result.shotError = error instanceof Error ? error.message : String(error)
    }
  }

  try {
    if (opts.mode !== 'attach') {
      const seeded = await seed(opts.db)
      if (opts.mode === 'build' && !opts.skipBuild) {
        console.error('[route-smoke] building apps/web')
        await run('npm', ['run', 'build'], {
          cwd: webDir,
          env: { ...process.env, LEARNING_HUB_DB: seeded.dbPath },
        })
      }
      const args =
        opts.mode === 'build'
          ? ['next', 'start', '-p', String(opts.port)]
          : ['next', 'dev', '-p', String(opts.port)]
      console.error(`[route-smoke] starting ${opts.mode} server on ${baseUrl}`)
      child = spawn('npx', args, {
        cwd: webDir,
        env: {
          ...process.env,
          NODE_ENV: opts.mode === 'build' ? 'production' : 'development',
          LEARNING_HUB_DB: seeded.dbPath,
          PORT: String(opts.port),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      log.attach(child)
      const up = await waitForServer(baseUrl, opts.mode === 'dev' ? 180000 : 90000)
      if (!up) throw new Error('the server did not answer /api/health in time')
      cookie = await signIn(baseUrl, seeded.secret)
    }

    const results = []
    for (const route of routes) {
      const result = await requestRoute(baseUrl, route, cookie, timeoutMs, log, captureConsole)
      results.push(result)
      if (result.verdict !== 'pass') {
        console.error(
          `[route-smoke] ${result.verdict.toUpperCase()} ${result.requested} — ${result.reason ?? ''}`,
        )
      }
      if (opts.shots && result.verdict === 'fail') await shoot(route, result)
    }

    const counts = results.reduce((acc, r) => {
      acc[r.verdict] = (acc[r.verdict] ?? 0) + 1
      return acc
    }, {})
    const file = join(opts.out, `verdicts-${shard.index}-of-${shard.total}.json`)
    writeFileSync(
      file,
      JSON.stringify(
        {
          mode: opts.mode,
          console: captureConsole ? 'captured' : 'not-captured',
          shard: { index: shard.index, total: shard.total },
          manifestCounts: manifest.counts,
          startedAt,
          finishedAt: new Date().toISOString(),
          routesInShard: routes.length,
          counts,
          results,
        },
        null,
        2,
      ) + '\n',
    )
    console.error(
      `[route-smoke] shard ${shard.index}/${shard.total}: ${routes.length} routes — ` +
        Object.entries(counts)
          .map(([k, v]) => `${k} ${v}`)
          .join(', ') +
        `\n[route-smoke] wrote ${file}`,
    )
  } finally {
    if (browser) await browser.close()
    if (child) child.kill('SIGTERM')
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  main().catch((error) => {
    console.error('[route-smoke] failed:', error)
    process.exit(1)
  })
}
