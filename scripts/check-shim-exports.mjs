/**
 * Every Node built-in name the browser graph imports must exist in the webview shim.
 *
 * The Tauri target aliases `node:fs`, `node:path`, `node:module`, `node:url` and `node:fs/promises`
 * to `apps/web/src/platform/shims/node-builtins.ts`. That shim only helps if it exports the names
 * the graph actually imports: a missing one is a build error ("export 'renameSync' was not found"),
 * and `next build` is the only thing that used to catch it, minutes in.
 *
 * The graph here is the browser graph, not the module graph of one entry: it starts at every module
 * that says `use client`, at the app entry, and at every `new Worker(new URL('...', import.meta.url))`
 * - the hub worker is a client-graph entry that no `import` statement points at, which is how a
 * node-only handler reaches the browser bundle without any file importing it by name.
 *
 * Usage:
 *   node scripts/check-shim-exports.mjs          # exit 1 if the shim is missing a name
 *   node scripts/check-shim-exports.mjs --json
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = resolve(root, 'apps/web')
const SHIM = resolve(WEB, 'src/platform/shims/node-builtins.ts')
const NEXT_CONFIG = resolve(WEB, 'next.config.ts')
const PACKAGES = resolve(root, 'packages')
const EXTS = ['.ts', '.tsx', '.mts', '.js', '.jsx']
const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'coverage'])
const BUILTINS = /^(node:[a-z/_-]+|fs|path|os|child_process|module|url|dgram|better-sqlite3)$/

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(path)
  }
  return out
}

const STATIC =
  /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?([^'";\n]*?)\s*from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g
const WORKER = /new\s+Worker\s*\(\s*new\s+URL\s*\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g

function resolveSpecifier(from, specifier) {
  let base
  if (specifier.startsWith('.')) base = resolve(dirname(from), specifier)
  else if (specifier.startsWith('@/')) base = resolve(WEB, 'src', specifier.slice(2))
  else if (specifier.startsWith('@learning-hub/')) {
    // The worker graph crosses into the workspace packages: `@learning-hub/db` and its subpaths are
    // part of the browser bundle too, and their Node imports need the same shim.
    const rest = specifier.slice('@learning-hub/'.length)
    const slash = rest.indexOf('/')
    const pkg = slash === -1 ? rest : rest.slice(0, slash)
    const sub = slash === -1 ? '' : rest.slice(slash + 1)
    base = resolve(PACKAGES, pkg, 'src', sub || 'index')
  } else return null
  for (const suffix of ['', ...EXTS, ...EXTS.map((e) => `/index${e}`)]) {
    try {
      if (statSync(base + suffix).isFile()) return base + suffix
    } catch {}
  }
  return null
}

/** `import { a, b as c } from 'node:fs'` -> ['a', 'b']; namespace/default imports carry no name. */
function namedImports(clause) {
  const braces = /\{([^}]*)\}/.exec(clause)
  if (!braces) return []
  return braces[1]
    .split(',')
    .map((part) =>
      part
        .trim()
        .split(/\s+as\s+/)[0]
        .trim(),
    )
    .filter((name) => name && !name.startsWith('type '))
}

const files = walk(WEB)
const text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))
const bodyOf = (file) => {
  if (!text.has(file)) text.set(file, readFileSync(file, 'utf8'))
  return text.get(file)
}

const seeds = new Set()
for (const [file, body] of text) {
  if (/^\s*['"]use client['"]/m.test(body)) seeds.add(file)
  // Every page, layout and template: a page that imports the transport pulls the worker chunk in,
  // which is how a server handler reached the browser bundle from app/analytics in the first place.
  if (/^apps\/web\/app\/.+\/(page|layout|template)\.tsx$/.test(relative(root, file)))
    seeds.add(file)
}
for (const [file, body] of text) {
  for (const match of body.matchAll(WORKER)) {
    const resolved = resolveSpecifier(file, match[1])
    if (resolved) seeds.add(resolved)
  }
}

const seen = new Set(seeds)
const queue = [...seeds]
for (let i = 0; i < queue.length; i += 1) {
  const file = queue[i]
  for (const match of bodyOf(file).matchAll(STATIC)) {
    const specifier = match[2] ?? match[3] ?? match[4]
    if (!specifier) continue
    const resolved = resolveSpecifier(file, specifier)
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved)
      queue.push(resolved)
    }
  }
  for (const match of bodyOf(file).matchAll(WORKER)) {
    const resolved = resolveSpecifier(file, match[1])
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved)
      queue.push(resolved)
    }
  }
}

const shim = bodyOf(SHIM)
const exported = new Set([...shim.matchAll(/export\s+const\s+([A-Za-z0-9_$]+)/g)].map((m) => m[1]))
const defaultBlock = /export\s+default\s*\{([\s\S]*?)\n\}/.exec(shim)
if (defaultBlock) {
  for (const line of defaultBlock[1].split(',')) {
    const name = line.trim().split(':')[0].trim()
    if (name) exported.add(name)
  }
}

/** Every Node built-in specifier the graph reaches, and whether next.config aliases it to the shim. */
const reachedBuiltins = new Set()
for (const file of seen) {
  for (const match of bodyOf(file).matchAll(STATIC)) {
    const specifier = match[2] ?? match[3] ?? match[4]
    if (specifier && BUILTINS.test(specifier)) reachedBuiltins.add(specifier)
  }
}
const configText = bodyOf(NEXT_CONFIG)
// Every key of the browserAliases map, plus the NODE_BUILTINS list it is built from: both are
// alias sources, and better-sqlite3 is aliased as its own entry rather than through the list.
const aliasSources = [
  /const NODE_BUILTINS = \[([\s\S]*?)\]/.exec(configText),
  /const browserAliases[^{]*\{([\s\S]*?)\n\}/.exec(configText),
].filter(Boolean)
const aliased = new Set(
  aliasSources.flatMap((block) => [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1])),
)
const unaliased = [...reachedBuiltins].filter((spec) => !aliased.has(spec)).sort()

const missing = new Map()
for (const file of seen) {
  for (const match of bodyOf(file).matchAll(STATIC)) {
    const clause = match[1]
    const specifier = match[2] ?? match[3] ?? match[4]
    if (!clause || !specifier || !BUILTINS.test(specifier)) continue
    for (const name of namedImports(clause)) {
      if (!exported.has(name)) {
        if (!missing.has(name)) missing.set(name, [])
        missing.get(name).push(`${relative(root, file)} imports it from '${specifier}'`)
      }
    }
  }
}

if (missing.size === 0 && unaliased.length === 0) {
  const result = { ok: true, clientModules: seen.size, shimExports: exported.size }
  console.log(
    process.argv.includes('--json')
      ? JSON.stringify(result)
      : `ok: the webview shim exports every Node built-in name the browser graph imports (${seen.size} modules, ${exported.size} shim exports)`,
  )
  process.exit(0)
}

const rendered = [...missing].map(([name, uses]) => ({ name, uses }))
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ ok: false, missing: rendered, unaliased }, null, 2))
} else {
  if (missing.size > 0) {
    console.error('These Node built-ins reach the browser graph and are not aliased to the shim in')
    console.error('apps/web/next.config.ts, so the bundler treats them as external modules:\n')
    for (const spec of unaliased) console.error(`  ${spec}`)
    console.error('')
  }
  if (missing.size > 0)
    console.error('The webview shim is missing names the browser graph imports:\n')
  for (const { name, uses } of rendered) {
    console.error(`  ${name}`)
    for (const use of uses.slice(0, 3)) console.error(`    ${use}`)
  }
  console.error(
    '\nAdd them to apps/web/src/platform/shims/node-builtins.ts (an `unavailable()` stub',
  )
  console.error('if the webview must never reach them), or keep the importing handler out of the')
  console.error('browser graph. `next build` fails on every one of these.')
}
process.exit(1)
