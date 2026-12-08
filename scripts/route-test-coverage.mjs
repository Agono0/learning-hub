#!/usr/bin/env node
/**
 * How many route files take a mutating method, and how many of those have a test that names the
 * route at all.
 *
 * This exists because #8068's count could not be re-derived from a grep: the route files under
 * `apps/web/app` mostly re-export a handler from `apps/web/src/server/handlers`, so a pattern
 * looking for `export const POST` in `app/` matches nothing. The denominator here is "route files
 * that export a handler, directly or by re-export", which is the thing the issue means, and every
 * line of the output says which of the two it counted.
 *
 * What it does not decide: whether a test asserts behaviour or only the response. That is a reading
 * of the test, not a regex, so this reports "a test names this route" and stops there.
 *
 * Usage:
 *   node scripts/route-test-coverage.mjs            # summary and the untested list
 *   node scripts/route-test-coverage.mjs --json     # the same, machine-readable
 *
 * No writes, no network, no test run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = process.cwd()
const APP_DIR = join(ROOT, 'apps/web/app')
const TEST_DIRS = ['apps/web/tests', 'packages/core/tests', 'packages/db/tests', 'apps/server/tests']
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** Every `route.ts` under `apps/web/app`, as repo-relative paths. */
function routeFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) out.push(...routeFiles(path))
    else if (entry === 'route.ts') out.push(path)
  }
  return out
}

/**
 * The HTTP verbs a route file exports, whether it declares them or re-exports them. A re-export is
 * counted as the verb it is exported as: `export { GET } from './handler'` and
 * `export { handler as POST } from './handler'` both count.
 */
function exportedVerbs(source) {
  const verbs = new Set()
  const declared = /\bexport\s+(?:async\s+)?(?:function|const|let)\s+([A-Z]+)\b/g
  for (const match of source.matchAll(declared)) {
    if (VERBS.includes(match[1])) verbs.add(match[1])
  }
  const reexport = /\bexport\s*\{([^}]*)\}\s*from\s*['"][^'"]+['"]/g
  for (const match of source.matchAll(reexport)) {
    for (const clause of match[1].split(',')) {
      const [local, exported] = clause.split(/\s+as\s+/).map((part) => part.trim())
      const name = (exported ?? local).trim()
      if (VERBS.includes(name)) verbs.add(name)
    }
  }
  return [...verbs].sort()
}

/** `apps/web/app/api/study-plan/route.ts` -> `/api/study-plan`; `[id]` segments become `:id`. */
function routePathOf(file) {
  const rel = relative(APP_DIR, file).split(sep).slice(0, -1)
  const segments = rel.map((segment) => (/^\[.*\]$/.test(segment) ? ':' : segment))
  return '/' + segments.join('/')
}

/** Does any test file mention this route's literal path? Dynamic segments are matched as a prefix. */
function testsNaming(routePath, testSources) {
  const dynamic = routePath.includes(':')
  const needle = dynamic ? routePath.slice(0, routePath.indexOf(':')) : routePath
  if (needle.length === 0) return []
  return testSources.filter((test) => test.text.includes(needle)).map((test) => test.path)
}

function testFiles() {
  const out = []
  const walk = (dir) => {
    let entries
    try {
      entries = readdirSync(dir)
    } catch {
      return
    }
    for (const entry of entries) {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) walk(path)
      else if (/\.test\.(ts|tsx|mjs)$/.test(entry)) {
        out.push({ path: relative(ROOT, path), text: readFileSync(path, 'utf8') })
      }
    }
  }
  for (const dir of TEST_DIRS) walk(join(ROOT, dir))
  return out
}

const tests = testFiles()
const routes = routeFiles(APP_DIR).map((file) => {
  const verbs = exportedVerbs(readFileSync(file, 'utf8'))
  const routePath = routePathOf(file)
  return {
    file: relative(ROOT, file),
    routePath,
    verbs,
    mutating: verbs.some((verb) => MUTATING.has(verb)),
    tests: verbs.length > 0 ? testsNaming(routePath, tests) : [],
  }
})

const handlers = routes.filter((route) => route.verbs.length > 0)
const mutating = handlers.filter((route) => route.mutating)
const untested = mutating.filter((route) => route.tests.length === 0)

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ handlers, mutating, untested }, null, 2))
} else {
  console.log(`route files under apps/web/app: ${routes.length}`)
  console.log(`  that export a handler:        ${handlers.length}`)
  console.log(`  that take a mutating method:  ${mutating.length}`)
  console.log(`  of those, no test names them: ${untested.length}`)
  console.log('')
  console.log('A test naming the route is not a test asserting its behaviour: read the file.')
  for (const route of untested) {
    console.log(`  ${route.verbs.join(',').padEnd(12)} ${route.routePath}  (${route.file})`)
  }
}
