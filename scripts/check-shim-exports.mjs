#!/usr/bin/env node
/**
 * Two guards, one subject: the hub worker's Node surface.
 *
 * 1. THE WORKER BUNDLE. `scripts/build-hub-worker.mjs` bundles apps/web/src/hub/worker.ts with
 *    esbuild, aliasing a fixed list of Node built-ins to apps/web/src/platform/shims/node-builtins.ts.
 *    This check bundles it the same way, in memory, and fails when:
 *      - the graph reaches a Node built-in that is not on the alias list (a hard error from the
 *        plugin: unaliased built-ins were found one dev-server restart at a time before this), or
 *      - the graph imports a name the shim does not export (esbuild's own "no matching export").
 *    That is where a missing Node export now bites: in the worker bundle, at build time, instead of
 *    in a webview at runtime or in a 30-minute `next build`.
 *
 * 2. THE NEXT GRAPH. apps/web/next.config.ts no longer aliases Node built-ins, because the worker is
 *    no longer part of that graph. So a Node built-in reachable from a `use client` module, a page,
 *    a layout or a template is now a build failure that no alias would cover. This walk fails on the
 *    first one, with the importing file, before a build has to tell us.
 *
 *   node scripts/check-shim-exports.mjs           exit 1 on either failure
 *   node scripts/check-shim-exports.mjs --json    machine-readable result
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NODE_SHIM } from './lib/hub-worker-aliases.mjs'
import { bundleHubWorker } from './lib/hub-worker-bundle.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = resolve(root, 'apps/web')
const PACKAGES = resolve(root, 'packages')
const EXTS = ['.ts', '.tsx', '.mts', '.js', '.jsx']
const SKIP = new Set(['node_modules', '.next', '.next-tauri', '.git', 'dist', 'coverage'])
const NODE_SPECIFIER = /^node:/

// ── 1. the worker bundle ────────────────────────────────────────────────────
let worker
try {
  worker = await bundleHubWorker(root)
} catch (err) {
  const errors = err.errors ?? []
  const lines = errors.slice(0, 12).map((e) => {
    const where = e.location ? ` (${relative(root, e.location.file)}:${e.location.line})` : ''
    return `  - ${e.text}${where}`
  })
  console.error('[hub-worker] the worker bundle does not build:')
  // esbuild's BuildFailure carries `errors`; anything else does not, and printing the empty list
  // said only "does not build:" with two blank lines under it. A red that cannot say what failed
  // is the same defect as a green that never looked, so fall back to the error itself.
  if (lines.length) console.error(lines.join('\n'))
  else console.error(`  - ${err.name ?? 'Error'}: ${err.message ?? String(err)}`)
  console.error(
    `\nAliases live in scripts/lib/hub-worker-aliases.mjs; the shim is ${NODE_SHIM}.\n` +
      'A built-in that is not on the list is a hard error on purpose: add it there, and export the\n' +
      'names the graph imports from the shim (an `unavailable()` stub if a webview must never reach it).',
  )
  // No diagnostics means the bundler never read the sources - a killed child, a missing binary, a
  // failed spawn - and that is not a verdict about the tree. Exit 2 is the repo's "could not run",
  // the shape #5853 settled for the backfill gate, so a kill cannot read as "the worker does not
  // build" and send a reader looking for a broken import that does not exist.
  if (!errors.length) {
    console.error(
      '[hub-worker] the check could not run: the bundle produced no diagnostics, so nothing was checked',
    )
    process.exit(2)
  }
  process.exit(1)
}

// ── 2. the Next graph ───────────────────────────────────────────────────────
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
  /(?:^|\n)\s*(?:import|export)\s+([^'";\n]*?)\s*from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g

/**
 * `import type { X } from '@learning-hub/db'` is erased at compile time, so it puts nothing in the
 * browser graph: counting those is what made this walk claim that dozens of db repos reach
 * node:crypto. Only a value import counts.
 */
function isTypeOnly(clause) {
  return clause !== undefined && /^\s*type\b/.test(clause)
}

function resolveSpecifier(from, specifier) {
  let base
  if (specifier.startsWith('.')) base = resolve(dirname(from), specifier)
  else if (specifier.startsWith('@/')) base = resolve(WEB, 'src', specifier.slice(2))
  else if (specifier.startsWith('@learning-hub/')) {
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

const files = walk(WEB)
const text = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))
const bodyOf = (file) => {
  if (!text.has(file)) text.set(file, readFileSync(file, 'utf8'))
  return text.get(file)
}

/**
 * The client graph starts at every `use client` module. Pages and layouts are NOT seeds: in the app
 * router they are server components unless they say `use client`, and a server component importing
 * node:fs is correct, not a defect. (Before the worker moved out of this graph, pages had to be
 * seeds too, because a page importing lib/transport pulled the worker chunk in.)
 */
const seeds = new Set()
for (const [file, body] of text) {
  if (/^\s*['"]use client['"]/m.test(body)) seeds.add(file)
}

const seen = new Set(seeds)
const queue = [...seeds]
for (let i = 0; i < queue.length; i += 1) {
  for (const match of bodyOf(queue[i]).matchAll(STATIC)) {
    const specifier = match[2] ?? match[3] ?? match[4]
    if (!specifier || isTypeOnly(match[1])) continue
    const resolved = resolveSpecifier(queue[i], specifier)
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved)
      queue.push(resolved)
    }
  }
}

const offenders = []
for (const file of seen) {
  for (const match of bodyOf(file).matchAll(STATIC)) {
    const specifier = match[2] ?? match[3] ?? match[4]
    if (specifier && !isTypeOnly(match[1]) && NODE_SPECIFIER.test(specifier)) {
      offenders.push(`${relative(root, file)} imports '${specifier}'`)
    }
  }
}

const sizeMb = (worker.bytes / 1024 / 1024).toFixed(2)
const result = {
  ok: offenders.length === 0,
  workerBundle: { modules: worker.modules, sizeMb: Number(sizeMb) },
  nextGraphModules: seen.size,
  nodeImportsInNextGraph: offenders,
}

if (offenders.length > 0) {
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2))
  else {
    console.error(
      'Node built-ins reachable from the Next browser graph (no alias covers them now):\n',
    )
    for (const o of offenders.slice(0, 20)) console.error(`  ${o}`)
    console.error(
      '\nThe hub worker is bundled separately (scripts/build-hub-worker.mjs), so nothing in this\n' +
        'graph needs a Node built-in. Move the import behind the worker bundle, or give the module a\n' +
        'browser-safe path.',
    )
  }
  process.exit(1)
}

console.log(
  process.argv.includes('--json')
    ? JSON.stringify(result)
    : `ok: the worker bundle builds (${worker.modules} modules, ${sizeMb} MB) and no Node built-in reaches the Next graph (${seen.size} modules)`,
)
