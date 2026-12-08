#!/usr/bin/env node
/**
 * What each nav destination's page reaches, and whether those routes admit a member seat (#6794).
 *
 * ## Why this exists, and what it is not
 *
 * The issue behind it was measured by driving 359 endpoints with a real editor session and reading
 * the `code` in each response. That sweep is the ground truth and **it is not in this tree**: no
 * script and no fixture carries its per-destination verdicts. This scan is the static approximation
 * that can be recomputed by reading, so the map has a home and cannot drift silently. It does not
 * replace the sweep, and the report it produces is not a verdict - it is a list for someone to check
 * against one.
 *
 * ## The two error directions, both real
 *
 * - **False negative.** A page that builds a URL (`/api/cards/${id}`) or hands the path to a helper
 *   contributes no literal this can resolve, so a route that refuses a member goes unseen and the 403
 *   comes back silently. Every row says how many dynamic literals it saw for that reason.
 * - **False positive.** A shared component is reached from many pages, so a route it calls is
 *   attributed to every destination that renders it. A destination can look owner-only because of a
 *   component it shares, and hiding it would take a page away from a member who could have used it.
 *
 * Both directions are named per row rather than summarised, because a row that reads as a verdict
 * when it is a guess is worse than no row at all.
 *
 * ## Output
 *
 * JSON on stdout, no writes. `--check` compares the committed copy in
 * `apps/web/tests/fixtures/nav-destination-endpoints.json` with what this prints, and
 * `apps/web/tests/nav-destination-endpoints.test.ts` is the same comparison in the test run, so the
 * report and the tree cannot drift apart between the moments someone remembers to look.
 * Rows are ordered by what they would hide - every endpoint refusing a member first - because a
 * report of 175 alphabetical rows is not reviewable and the rows that matter are the ones a member
 * is offered today.
 */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.LH_SCAN_ROOT ? resolve(process.env.LH_SCAN_ROOT) : resolve(HERE, '..')
const APP = join(ROOT, 'apps/web/app')
const SRC = join(ROOT, 'apps/web/src')
const HANDLERS = join(SRC, 'server/handlers')
const DESTINATIONS = join(ROOT, 'apps/web/tests/fixtures/nav-public-destinations.json')

/** A page file for a destination, or null when the nav names a path with no page behind it. */
function pageFile(href) {
  const base = href === '/' ? APP : join(APP, href.replace(/^\//, ''))
  for (const name of ['page.tsx', 'page.ts', 'page.jsx', 'page.js']) {
    const candidate = join(base, name)
    if (existsSync(candidate)) return candidate
  }
  return null
}

/** Every module specifier a file imports, in source order. */
function importsOf(text) {
  const out = []
  const re = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g
  let m
  while ((m = re.exec(text)) !== null) out.push(m[1])
  const bare = /\bimport\s+['"]([^'"]+)['"]/g
  while ((m = bare.exec(text)) !== null) out.push(m[1])
  return out
}

/** Resolve one specifier to a file in this app, or null when it leaves the app. */
function resolveSpecifier(specifier, fromFile) {
  let base = null
  if (specifier.startsWith('@/')) base = join(SRC, specifier.slice(2))
  else if (specifier.startsWith('.')) base = resolve(dirname(fromFile), specifier)
  else return null
  const candidates = [base, `${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** Every file reachable from `entry` through app-local imports, entry included. */
function reachable(entry) {
  const seen = new Set()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.shift()
    if (seen.has(file)) continue
    seen.add(file)
    let text
    try {
      text = readFileSync(file, 'utf8')
    } catch {
      continue
    }
    for (const specifier of importsOf(text)) {
      const next = resolveSpecifier(specifier, file)
      if (next !== null && !seen.has(next)) queue.push(next)
    }
  }
  return [...seen].sort()
}

/** Every `/api` literal in a file, split into the ones that resolve and the ones that cannot. */
function apiLiterals(text) {
  const staticPaths = new Set()
  let dynamic = 0
  const re = /['"`](\/api\/[^'"`]*)['"`]/g
  let m
  while ((m = re.exec(text)) !== null) {
    const literal = m[1]
    if (literal.includes('${')) {
      dynamic += 1
      continue
    }
    const path = literal.split('?')[0].replace(/\/+$/, '')
    if (path.length > 4) staticPaths.add(path)
  }
  return { staticPaths: [...staticPaths], dynamic }
}

/** The handler module for an endpoint path, or null when the tree has none at that shape. */
function handlerFor(endpoint) {
  const rest = endpoint.replace(/^\/api/, '')
  for (const name of ['route.ts', 'route.tsx']) {
    const candidate = join(HANDLERS, rest, name)
    if (existsSync(candidate)) return candidate
  }
  return null
}

/**
 * Whether a handler admits a member seat, read from its own gate calls: `allowMember: true` on a
 * `requirePrincipal` call is the only thing that lets one in (`apps/web/src/lib/auth.ts`). A handler
 * with no gate call at all is `null` - not "admits", because this cannot see a helper that gates.
 */
function memberAdmission(handlerFile) {
  if (handlerFile === null) return null
  const text = readFileSync(handlerFile, 'utf8')
  if (/allowMember\s*:\s*true/.test(text)) return true
  if (/\brequirePrincipal\s*\(|\bcourseActor\s*\(|\bexamRequest\s*\(/.test(text)) return false
  return null
}

/** One row per destination: what it reaches, and how sure the scan is of it. */
function rowFor(href) {
  const page = pageFile(href)
  if (page === null) {
    return {
      href,
      page: null,
      verdict: 'no-page',
      endpoints: [],
      dynamicLiterals: 0,
      likelyFalseNegative: true,
      note: 'the nav names this path and the app router has no page behind it',
    }
  }
  const files = reachable(page)
  const endpoints = new Map()
  let dynamic = 0
  for (const file of files) {
    const { staticPaths, dynamic: dynamicHere } = apiLiterals(readFileSync(file, 'utf8'))
    dynamic += dynamicHere
    for (const endpoint of staticPaths) {
      if (!endpoints.has(endpoint)) {
        const handler = handlerFor(endpoint)
        endpoints.set(endpoint, {
          path: endpoint,
          handler: handler === null ? null : relative(ROOT, handler),
          memberAdmitted: memberAdmission(handler),
        })
      }
    }
  }
  const list = [...endpoints.values()].sort((a, b) => a.path.localeCompare(b.path))
  const refuses = list.filter((entry) => entry.memberAdmitted === false)
  const admits = list.filter((entry) => entry.memberAdmitted === true)
  const unknown = list.filter((entry) => entry.memberAdmitted === null)
  let verdict
  if (list.length === 0) verdict = 'unresolved'
  else if (refuses.length === list.length) verdict = 'all-refuse'
  else if (refuses.length > 0 && admits.length > 0) verdict = 'mixed'
  else if (unknown.length === list.length) verdict = 'unknown-admission'
  else verdict = 'all-admit'
  return {
    href,
    page: relative(ROOT, page),
    verdict,
    refusing: refuses.length,
    admitting: admits.length,
    unknownAdmission: unknown.length,
    endpoints: list,
    dynamicLiterals: dynamic,
    likelyFalseNegative: list.length === 0 || dynamic > 0,
    ...(list.length === 0
      ? { note: 'no /api literal found: a URL built in code or a path passed to a helper would not appear here' }
      : dynamic > 0
        ? { note: `${dynamic} literal(s) built in code: the routes behind those are not in this row` }
        : {}),
  }
}

/** What a row would hide, for ordering: higher first. */
const HIDE_ORDER = { 'all-refuse': 0, mixed: 1, 'unknown-admission': 2, 'all-admit': 3, unresolved: 4, 'no-page': 5 }

export function scan(root = ROOT) {
  const destinations = JSON.parse(readFileSync(join(root, 'apps/web/tests/fixtures/nav-public-destinations.json'), 'utf8'))
  const rows = destinations.map(rowFor)
  // Ordered by what the row would hide: the destinations where the most of the page refuses a member
  // first, then the ones whose admission the scan could not read, then the ones that admit. A
  // 175-row alphabetical report is not reviewable; the rows that matter are the ones a member is
  // offered today and cannot use.
  rows.sort((a, b) => {
    const byVerdict = HIDE_ORDER[a.verdict] - HIDE_ORDER[b.verdict]
    if (byVerdict !== 0) return byVerdict
    const byRefusing = (b.refusing ?? 0) - (a.refusing ?? 0)
    if (byRefusing !== 0) return byRefusing
    const byCount = b.endpoints.length - a.endpoints.length
    if (byCount !== 0) return byCount
    return a.href.localeCompare(b.href)
  })
  const totals = {}
  for (const row of rows) totals[row.verdict] = (totals[row.verdict] ?? 0) + 1
  return {
    generatedBy: 'scripts/nav-destination-endpoints.mjs',
    source: 'apps/web/tests/fixtures/nav-public-destinations.json',
    method:
      'static: each destination page and everything it imports inside apps/web, every /api literal in those files, and each endpoint handler read for allowMember: true. The runtime sweep that produced the 136 verdicts in #6794 is NOT in this tree - no script and no fixture carries it - so this report is an approximation to check against it, not a replacement.',
    destinations: destinations.length,
    totals,
    rows,
  }
}

function main() {
  const report = scan(ROOT)
  const json = `${JSON.stringify(report, null, 2)}\n`
  if (process.argv.includes('--check')) {
    const committed = readFileSync(join(ROOT, 'apps/web/tests/fixtures/nav-destination-endpoints.json'), 'utf8')
    if (committed === json) {
      console.log(`nav-destination-endpoints: ${report.destinations} destinations, in step`)
      return
    }
    console.log('nav-destination-endpoints: the committed report is stale')
    process.exit(1)
  }
  process.stdout.write(json)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
