/**
 * Every route's handler module still exports what the route re-exports.
 *
 * A live route over a stale import is a 500 that no gate here sees: apps/web is never compiled on
 * these boxes, so an export a refactor removed and a route still re-exports only shows up when
 * someone calls the route. #951 did exactly that to the streak route.
 *
 * `apps/web/tests/every-route-honest-refusal.test.ts` catches the shape for the 815 non-public
 * routes, because it imports their handler modules. It skips the 31 public ones. This check covers
 * every route, public included, and it runs through the real module loader (tsx) rather than a test
 * runner's transform, so it fails for the same reason a build would.
 *
 * It asserts two things per route: the handler module loads, and every name the route re-exports is
 * a function on it. An import that resolves to `undefined` is a green import and a dead route, so
 * resolving is not enough.
 *
 * Usage: `npx tsx scripts/check-route-handlers.ts` from the repo root. Exit 1 with one line per
 * failing route.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const APP = join(ROOT, 'apps/web/app')
const API = join(APP, 'api')
const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])

function routeFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) routeFiles(path, out)
    else if (name === 'route.ts') out.push(path)
  }
  return out
}

/** The names a route re-exports from its handler, e.g. `export { GET, POST } from '@/server/handlers/x'`. */
function reexported(source: string): { target: string | null; names: string[] } {
  const names: string[] = []
  let target: string | null = null
  for (const match of source.matchAll(/export\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    target = match[2]
    for (const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop()?.trim()
      if (name) names.push(name)
    }
  }
  // `export const GET = ...` in a route file would not come from a handler module; name it too so a
  // route that answers directly is checked rather than silently skipped.
  for (const match of source.matchAll(/export\s+(?:const|function|async\s+function)\s+([A-Z]+)\b/g)) {
    if (METHODS.has(match[1])) names.push(match[1])
  }
  return { target, names: [...new Set(names)] }
}

async function main(): Promise<number> {
const failures: string[] = []
const files = routeFiles(API).sort()
let checked = 0
let exportsChecked = 0

for (const file of files) {
  const route = '/' + relative(APP, file).split('\\').join('/').replace(/\/route\.ts$/, '')
  const { target, names } = reexported(readFileSync(file, 'utf8'))
  if (!names.some((name) => METHODS.has(name))) {
    failures.push(`${route}: exports no HTTP method`)
    continue
  }
  if (!target) {
    failures.push(`${route}: exports ${names.join(',')} without a handler module to check`)
    continue
  }
  let mod: Record<string, unknown>
  try {
    mod = (await import(target.startsWith('@/') ? join(ROOT, 'apps/web/src', target.slice(2)) : target)) as Record<string, unknown>
  } catch (err) {
    failures.push(`${route} -> ${target}: import failed: ${err instanceof Error ? err.message.split('\n')[0] : String(err)}`)
    continue
  }
  // Only HTTP methods are asserted to be functions: a route may also re-export a constant
  // (`DETOX_STEPS` on /api/onboarding/detox), which is not a handler and must not be one.
  for (const name of names.filter((candidate) => METHODS.has(candidate))) {
    exportsChecked += 1
    if (typeof mod[name] !== 'function') {
      failures.push(`${route} -> ${target}: ${name} is ${typeof mod[name]}, not a function`)
    }
  }
  checked += 1
}

if (failures.length) {
  console.error(`route handlers: ${failures.length} problem(s) in ${files.length} route files`)
  for (const failure of failures) console.error(`  ${failure}`)
  return 1
}
console.log(`route handlers: ok (${files.length} route files, ${checked} handler modules, ${exportsChecked} exported methods resolved to functions)`)
return 0
}

main().then((code) => process.exit(code))
