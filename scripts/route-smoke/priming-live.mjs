#!/usr/bin/env node
/**
 * The priming session, driven end to end on a real server.
 *
 * Every other check of this feature stops at a seam: the core schema, the repository against a real
 * SQLite file, the route with a fake request, the studio with a fake host, the panel in the render
 * harness. None of them can say the thing a person cares about, which is that a session started on
 * /physiology is written by the completion handler, read back by the panel, and is still there after
 * a reload, because that crosses all of them at once.
 *
 * This is the case that crosses them. It seeds a database, starts the built app on it, signs in
 * through the app's own pairing route, opens `/physiology?view=coherence`, runs a session to its
 * planned end on a fake clock, and then holds the screen and the stored row to each other: the
 * banner says saved, the panel's row and summary are the numbers `GET /api/physio/priming` returns
 * for the same cookie, and a fresh page load still shows the row.
 *
 * It runs in CI, where the build fits in memory. On a 2 GB machine `next build` is OOM-killed before
 * this can start, which is why it is a workflow job rather than something a laptop runs.
 *
 * Usage:
 *   node scripts/route-smoke/priming-live.mjs [--out DIR] [--port N] [--db PATH] [--base-url URL]
 * Exit 0 only when the screen and the stored row agree.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

/** The studio's default planned session, and what the fake clock has to pass. */
export const PLANNED_SECONDS = 120

/** Every leaf string on the page, so the panel can be read without depending on its markup. */
export const PANEL_TEXTS = `(() => {
  const leaves = [...document.querySelectorAll('p,span,div,li,td')].filter((el) => el.children.length === 0)
  return leaves.map((el) => (el.textContent || '').trim()).filter(Boolean)
})()`

/**
 * The panel's three states, from the strings on the page. Pure, so the parsing that the verdict
 * depends on is tested without a browser.
 */
export function panelFromTexts(texts) {
  const empty = texts.some((t) => /No priming session recorded yet/.test(t))
  const loading = texts.some((t) => /Loading priming history/.test(t))
  const failed = texts.some((t) => /could not be loaded/.test(t))
  const rows = texts.filter((t) => /\d+ min · \d+ cycles$/.test(t))
  const summaryText = texts.find((t) => /^Sessions: \d+ · Minutes paced: \d+$/.test(t)) || null
  const summary = summaryText
    ? {
        sessions: Number(summaryText.match(/Sessions: (\d+)/)[1]),
        pacedMinutes: Number(summaryText.match(/Minutes paced: (\d+)/)[1]),
      }
    : null
  return { empty, loading, failed, rows, summary }
}

/**
 * Hold the screen to the stored row. Every finding names what disagreed, because a verdict that
 * only says "mismatch" costs another run to diagnose.
 */
export function compareScreenToApi(panel, body) {
  const findings = []
  const sessions = Array.isArray(body?.sessions) ? body.sessions : []
  const summary = body?.summary
  if (sessions.length === 0) findings.push('the API returned no session, so nothing was written')
  if (!summary) findings.push('the API returned no summary')
  if (panel.empty) findings.push('the panel still shows its empty state after a session')
  if (panel.failed) findings.push('the panel shows its failed state after a session')
  if (panel.loading) findings.push('the panel never finished loading')
  if (!panel.summary) findings.push('the panel shows no summary line')
  else if (summary && panel.summary.sessions !== summary.sessions)
    findings.push(
      `the panel counts ${panel.summary.sessions} sessions, the API ${summary.sessions}`,
    )
  else if (summary && panel.summary.pacedMinutes !== summary.pacedMinutes)
    findings.push(
      `the panel says ${panel.summary.pacedMinutes} minutes paced, the API ${summary.pacedMinutes}`,
    )
  if (panel.rows.length !== sessions.length)
    findings.push(`the panel shows ${panel.rows.length} rows, the API returned ${sessions.length}`)
  const newest = sessions[0]
  if (newest && panel.rows.length > 0) {
    const row = panel.rows[0].match(/(\d+) min · (\d+) cycles$/)
    const minutes = Number(row[1])
    const cycles = Number(row[2])
    const expectedMinutes = Math.round(newest.practicedSeconds / 60)
    if (minutes !== expectedMinutes)
      findings.push(`the row says ${minutes} min, the stored session ${expectedMinutes}`)
    if (cycles !== newest.completedCycles)
      findings.push(`the row says ${cycles} cycles, the stored session ${newest.completedCycles}`)
  }
  if (newest && newest.plannedSeconds !== PLANNED_SECONDS)
    findings.push(`the stored session planned ${newest.plannedSeconds}s, not ${PLANNED_SECONDS}`)
  return { ok: findings.length === 0, findings }
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer(baseUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`)
      if (res.status < 500) return true
    } catch {
      /* not up yet */
    }
    await sleep(500)
  }
  return false
}

function seed(dbPath) {
  return new Promise((resolve, reject) => {
    const args = ['tsx', path.join(import.meta.dirname, 'seed.ts')]
    if (dbPath) args.push('--db', dbPath)
    const child = spawn('npx', args, {
      cwd: path.resolve(import.meta.dirname, '../..'),
      env: { ...process.env, NODE_ENV: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d.toString()))
    child.stderr.on('data', (d) => (stderr += d.toString()))
    child.on('error', reject)
    child.on('exit', (code) => {
      const line = stdout.split('\n').find((l) => l.startsWith('ROUTE_SMOKE_SEED '))
      if (code !== 0 || !line) {
        reject(new Error(`seed failed (${code}): ${stderr.slice(-2000) || stdout.slice(-2000)}`))
        return
      }
      resolve(JSON.parse(line.slice('ROUTE_SMOKE_SEED '.length)))
    })
  })
}

async function signIn(baseUrl, secret) {
  const res = await fetch(`${baseUrl}/api/auth/pair`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: baseUrl,
      'sec-fetch-site': 'same-origin',
    },
    body: JSON.stringify({ secret, deviceLabel: 'priming-live' }),
  })
  if (res.status !== 201)
    throw new Error(`pairing refused: ${res.status} ${(await res.text()).slice(0, 400)}`)
  const cookie = (res.headers.getSetCookie?.() ?? [])[0]?.split('; ')[0]
  if (!cookie) throw new Error('pairing returned no session cookie')
  const eq = cookie.indexOf('=')
  return { header: cookie, name: cookie.slice(0, eq), value: cookie.slice(eq + 1) }
}

async function main() {
  const out = arg('out', 'priming-live')
  const port = Number(arg('port', '3107'))
  const base = arg('base-url', `http://127.0.0.1:${port}`)
  fs.mkdirSync(out, { recursive: true })
  const report = { ok: false, mode: null, findings: [], panel: null, api: null, screenshots: [] }
  let server = null
  let browser = null
  try {
    let cookie
    if (arg('base-url')) {
      // Attach mode: someone else started the server and this process has no secret to redeem, so
      // the caller passes the cookie it already holds.
      const header = process.env.PRIMING_COOKIE
      if (!header) throw new Error('--base-url needs PRIMING_COOKIE in the environment')
      const eq = header.indexOf('=')
      cookie = { header, name: header.slice(0, eq), value: header.slice(eq + 1) }
    } else {
      const seeded = await seed(arg('db'))
      server = spawn('npx', ['next', 'start', '-p', String(port)], {
        cwd: path.resolve(import.meta.dirname, '../../apps/web'),
        env: { ...process.env, LEARNING_HUB_DB: seeded.dbPath, NODE_ENV: 'production' },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      server.stdout.on('data', () => {})
      server.stderr.on('data', () => {})
      if (!(await waitForServer(base, 120000)))
        throw new Error('the server did not answer /api/health')
      cookie = await signIn(base, seeded.secret)
    }

    // CI uses the bundled browser; a local run can point at the system Chrome with PRIMING_CHROME.
    browser = await chromium.launch(
      process.env.PRIMING_CHROME ? { executablePath: process.env.PRIMING_CHROME } : {},
    )
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    })
    await context.addCookies([{ name: cookie.name, value: cookie.value, url: base }])
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    // The panel is English here on purpose: the case compares numbers it can parse, and the Arabic
    // frame is the render harness's job, where the digits are a separate question.
    await page.addInitScript(() => {
      window.localStorage.setItem('language.locale', JSON.stringify('en'))
      window.localStorage.setItem('language.numerals', JSON.stringify('latn'))
    })
    await page.goto(`${base}/physiology?view=coherence`, { waitUntil: 'load', timeout: 120000 })
    await page
      .getByText('No priming session recorded yet', { exact: false })
      .first()
      .waitFor({ timeout: 60000 })
    await page.screenshot({ path: path.join(out, 'priming-1-empty.png'), fullPage: true })
    report.screenshots.push('priming-1-empty.png')

    let clock = true
    try {
      await page.clock.install()
    } catch (error) {
      clock = false
      report.findings.push(`the fake clock could not be installed: ${String(error).slice(0, 120)}`)
    }
    report.mode = clock ? 'session' : 'render-only'
    await page.getByRole('button', { name: 'Begin resonance' }).first().click()
    if (clock) await page.clock.fastForward((PLANNED_SECONDS + 5) * 1000)
    const saved = clock
      ? await page
          .getByText('Saved to your priming history.', { exact: false })
          .first()
          .waitFor({ timeout: 30000 })
          .then(() => true)
          .catch(() => false)
      : false
    if (clock && !saved) report.findings.push('the banner never said the session was saved')
    await page.screenshot({ path: path.join(out, 'priming-2-saved.png'), fullPage: true })
    report.screenshots.push('priming-2-saved.png')

    // The panel refetches after the write, so wait for its summary line rather than reading
    // whatever was on screen when the banner appeared. Generous on purpose: this job's first
    // landing is on main, and a flaky new job there costs more than a slow one.
    await page
      .getByText(/Sessions: \d+/)
      .first()
      .waitFor({ timeout: 60000 })
      .catch(() => {})
    const panel = panelFromTexts(await page.evaluate(PANEL_TEXTS))
    report.panel = panel

    const res = await fetch(`${base}/api/physio/priming?limit=20&tzOffset=0`, {
      headers: { cookie: cookie.header },
    })
    const body = await res.json()
    report.api = {
      status: res.status,
      sessions: body.sessions?.length ?? 0,
      summary: body.summary ?? null,
    }
    if (res.status !== 200) report.findings.push(`GET /api/physio/priming answered ${res.status}`)

    if (clock) {
      const verdict = compareScreenToApi(panel, body)
      report.findings.push(...verdict.findings)
      // The reload is the half no seam test can reach: the row has to survive a fresh page, which is
      // a new query against the same database rather than React state left over from the session.
      await page.reload({ waitUntil: 'load', timeout: 120000 })
      await page
        .getByText(/\d+ min · \d+ cycles$/)
        .first()
        .waitFor({ timeout: 60000 })
        .catch(() => {})
      const afterReload = panelFromTexts(await page.evaluate(PANEL_TEXTS))
      report.afterReload = afterReload
      if (afterReload.rows.length === 0) report.findings.push('the row is gone after a reload')
      await page.screenshot({ path: path.join(out, 'priming-3-reloaded.png'), fullPage: true })
      report.screenshots.push('priming-3-reloaded.png')
    } else {
      // Without a clock the case asserts what it can and says so, rather than implying it ran a
      // session: the view mounts, the panel is in one of its real states, and the route answers the
      // documented shape.
      if (!panel.empty && !panel.summary) report.findings.push('the panel is in no known state')
      if (typeof body.summary?.sessions !== 'number')
        report.findings.push('the API did not return a numeric session count')
    }
    if (errors.length > 0) report.findings.push(`page errors: ${errors.join(' | ')}`)
    report.ok = report.findings.length === 0
  } catch (error) {
    report.findings.push(String(error).slice(0, 400))
  } finally {
    if (browser) await browser.close().catch(() => {})
    if (server) server.kill('SIGTERM')
    fs.writeFileSync(path.join(out, 'priming-live.json'), JSON.stringify(report, null, 2))
  }
  for (const finding of report.findings) console.error(`[priming-live] ${finding}`)
  console.log(
    `[priming-live] ${report.ok ? 'pass' : 'fail'} mode=${report.mode} ` +
      `sessions=${report.api?.sessions ?? '-'} findings=${report.findings.length}`,
  )
  process.exit(report.ok ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
