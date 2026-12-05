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
 * Chunked, because importing 862 handler modules in one process leaks descriptors: every module the
 * loader opens stays open, nothing outside a module can close its handles, and the process dies with
 * EMFILE at a soft limit of 1024 (measured: it died around workspace/principals/suspend at 1024 and
 * around workspace/region at 4096, so the failure point tracks the limit and not the box). Each
 * child therefore imports a slice and exits, and the parent aggregates. The child prints the peak
 * descriptor count it saw, so the bound is a number rather than a hope.
 *
 * Usage: `npx tsx scripts/check-route-handlers.ts` from the repo root. Exit 1 with one line per
 * failing route. `--chunk <index> <count>` is the internal child mode.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const APP = join(ROOT, 'apps/web/app')
const API = join(APP, 'api')
const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])
/** Routes per child. 862 routes over this is eight children, and the measured peak stays far under
 *  the 1024 soft limit; larger slices are what died. */
const CHUNK = 120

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
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim()
      if (name) names.push(name)
    }
  }
  // `export const GET = ...` in a route file would not come from a handler module; name it too so a
  // route that answers directly is checked rather than silently skipped.
  for (const match of source.matchAll(
    /export\s+(?:const|function|async\s+function)\s+([A-Z]+)\b/g,
  )) {
    if (METHODS.has(match[1])) names.push(match[1])
  }
  return { target, names: [...new Set(names)] }
}

function openDescriptors(): number {
  try {
    return readdirSync('/proc/self/fd').length
  } catch {
    return -1
  }
}

interface ChunkResult {
  index: number
  routes: number
  checked: number
  exportsChecked: number
  fdPeak: number
  failures: string[]
}

/** One slice, in its own process: import this chunk's handlers, report, exit. */
async function runChunk(index: number, count: number): Promise<number> {
  const files = routeFiles(API).sort()
  const size = Math.ceil(files.length / count)
  const slice = files.slice(index * size, (index + 1) * size)
  let peak = openDescriptors()
  const sampler = setInterval(() => {
    peak = Math.max(peak, openDescriptors())
  }, 25)
  sampler.unref()

  const failures: string[] = []
  let checked = 0
  let exportsChecked = 0

  for (const file of slice) {
    const route =
      '/' +
      relative(APP, file)
        .split('\\')
        .join('/')
        .replace(/\/route\.ts$/, '')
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
      mod = (await import(
        target.startsWith('@/') ? join(ROOT, 'apps/web/src', target.slice(2)) : target
      )) as Record<string, unknown>
    } catch (err) {
      failures.push(
        `${route} -> ${target}: import failed: ${err instanceof Error ? err.message.split('\n')[0] : String(err)}`,
      )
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

  clearInterval(sampler)
  const result: ChunkResult = {
    index,
    routes: slice.length,
    checked,
    exportsChecked,
    fdPeak: Math.max(peak, openDescriptors()),
    failures,
  }
  process.stdout.write(`__CHUNK__${JSON.stringify(result)}\n`)
  return failures.length ? 1 : 0
}

function runParent(): number {
  const files = routeFiles(API).sort()
  const count = Math.max(1, Math.ceil(files.length / CHUNK))
  const tsx = join(ROOT, 'node_modules/.bin/tsx')
  const self = fileURLToPath(import.meta.url)

  const failures: string[] = []
  let checked = 0
  let exportsChecked = 0
  let worstPeak = 0

  for (let index = 0; index < count; index++) {
    let stdout: string
    try {
      // The alias `@/` lives in apps/web/tsconfig.json; the repo root has none, so a child that
      // imported handlers without this would fail every route with "Cannot find module '@/lib/api'".
      stdout = execFileSync(
        tsx,
        [
          '--tsconfig',
          join(ROOT, 'apps/web/tsconfig.json'),
          self,
          '--chunk',
          String(index),
          String(count),
        ],
        {
          cwd: ROOT,
          encoding: 'utf8',
          maxBuffer: 32 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      )
    } catch (err) {
      // A child that dies is a result, not a crash of the check: report which slice and why.
      const e = err as { stdout?: string; stderr?: string; status?: number }
      const marker = (e.stdout ?? '').split('\n').find((line) => line.startsWith('__CHUNK__'))
      if (!marker) {
        failures.push(
          `chunk ${index + 1}/${count}: exited ${e.status ?? 'unknown'} without a result: ${(e.stderr ?? '').split('\n')[0]}`,
        )
        continue
      }
      stdout = e.stdout ?? ''
    }
    const marker = stdout.split('\n').find((line) => line.startsWith('__CHUNK__'))
    if (!marker) {
      failures.push(`chunk ${index + 1}/${count}: no result line`)
      continue
    }
    const result = JSON.parse(marker.slice('__CHUNK__'.length)) as ChunkResult
    checked += result.checked
    exportsChecked += result.exportsChecked
    worstPeak = Math.max(worstPeak, result.fdPeak)
    failures.push(...result.failures)
    console.log(
      `  chunk ${result.index + 1}/${count}: ${result.routes} route files, ${result.checked} handler modules, ${result.exportsChecked} methods, descriptor peak ${result.fdPeak}`,
    )
  }

  if (failures.length) {
    console.error(`route handlers: ${failures.length} problem(s) in ${files.length} route files`)
    for (const failure of failures) console.error(`  ${failure}`)
    return 1
  }
  console.log(
    `route handlers: ok (${files.length} route files, ${checked} handler modules, ${exportsChecked} exported methods resolved to functions, worst descriptor peak ${worstPeak})`,
  )
  return 0
}

const chunkFlag = process.argv.indexOf('--chunk')
if (chunkFlag !== -1) {
  const index = Number(process.argv[chunkFlag + 1])
  const count = Number(process.argv[chunkFlag + 2])
  runChunk(index, count).then((code) => process.exit(code))
} else {
  process.exit(runParent())
}
