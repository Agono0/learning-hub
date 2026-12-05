#!/usr/bin/env node
/**
 * Rewrite barrel imports to the module that declares each name, in the CI build tree only.
 *
 *   node scripts/flatten-barrels.mjs            rewrite apps/web/src and apps/web/app in place
 *   node scripts/flatten-barrels.mjs --dry-run  count what would change, write nothing
 *
 * Why this exists. `next build` of apps/web has ~1050 route entries. 1012 handler files import
 * `{ ... } from '@learning-hub/db'` (an index of 850 files behind `export *`) and 177 import
 * `@learning-hub/core` (443 export lines). Turbopack builds a module closure per entry, so the whole
 * package behind the barrel is paid once per route. Measured on 2026-12-05 (todo
 * 01M91R4RCKHFPZP583TKZJ4VQJ): the production build reached 14912 MB resident and was killed by
 * the runner before "Collecting page data"; with the route handlers out of the graph the same build
 * peaks at 3889 MB. `experimental.optimizePackageImports` does not help for a workspace package
 * under Turbopack (vercel/next.js#75148), hence this script.
 *
 * What it changes: import specifiers only. `import { a, b } from '@learning-hub/db'` becomes one
 * import per declaring module, for example `import { a } from '@learning-hub/db/repos/x'`. Names it
 * cannot place with certainty (declared in the barrel itself, declared twice behind two `export *`,
 * destructured, namespace re-exports) stay on the barrel import. Default and namespace imports,
 * `export ... from`, and dynamic imports are never touched.
 *
 * Why it is a build step and not a committed rewrite: 16 test files `vi.mock('@learning-hub/db')`
 * or `vi.mock('@learning-hub/core')`. A handler that imports a leaf module no longer sees those
 * mocks, so committing the rewrite would silently un-mock tests. The working tree of the release
 * build is the one place the specifiers can differ from the source without a test noticing, and it
 * is run after the hub worker bundle (scripts/build-hub-worker.mjs) so the worker is bundled from
 * the unchanged sources.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dryRun = process.argv.includes('--dry-run')

const PACKAGES = [
  { spec: '@learning-hub/db', src: resolve(root, 'packages/db/src') },
  { spec: '@learning-hub/core', src: resolve(root, 'packages/core/src') },
]

// ── module graph of a package ───────────────────────────────────────────────

const fileCache = new Map()

/** Resolve a relative specifier from a module to a .ts/.tsx file, or null. */
function resolveRel(fromFile, spec) {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(fromFile), spec)
  for (const cand of [
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]) {
    if (existsSync(cand) && statSync(cand).isFile()) return cand
  }
  return null
}

function splitList(list) {
  // `a, type b, c as d` -> [{ local: 'a', exported: 'a' }, ...]
  const out = []
  for (const raw of list.split(',')) {
    const item = raw
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
      .trim()
      .replace(/^type\s+/, '')
    if (!item) continue
    const m = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(item)
    if (!m) continue
    out.push({ local: m[1], exported: m[2] ?? m[1] })
  }
  return out
}

function parseModule(file) {
  if (fileCache.has(file)) return fileCache.get(file)
  const text = readFileSync(file, 'utf8')
  const mod = { declared: new Set(), named: new Map(), ns: new Map(), stars: [] }
  fileCache.set(file, mod)
  const declRe =
    /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:const\s+enum|const|let|var|function\*?|class|interface|type|enum)\s+([\w$]+)/gm
  for (const m of text.matchAll(declRe)) mod.declared.add(m[1])
  // export { a, b as c } [from './x']   (also `export type { ... }`)
  for (const m of text.matchAll(
    /^export\s+(?:type\s+)?\{([^}]*)\}(?:\s+from\s+['"]([^'"]+)['"])?/gm,
  )) {
    const target = m[2] ? resolveRel(file, m[2]) : null
    for (const { local, exported } of splitList(m[1])) {
      if (exported === 'default') continue
      if (m[2] && target) mod.named.set(exported, { target, local })
      else if (!m[2]) mod.declared.add(exported)
    }
  }
  // export * as ns from './x'   (the name is a namespace object of module x)
  for (const m of text.matchAll(/^export\s+\*\s+as\s+([\w$]+)\s+from\s+['"]([^'"]+)['"]/gm)) {
    const target = resolveRel(file, m[2])
    if (target) mod.ns.set(m[1], target)
  }
  // export * from './x'
  for (const m of text.matchAll(/^export\s+(?:type\s+)?\*\s+from\s+['"]([^'"]+)['"]/gm)) {
    const target = resolveRel(file, m[1])
    if (target) mod.stars.push(target)
  }
  return mod
}

/**
 * The module that declares `name` as seen through `file`, or null when it is not found or is
 * declared in two places behind `export *` (TypeScript treats that name as ambiguous).
 */
function declaringModule(file, name, seen = new Set()) {
  const key = `${file}\0${name}`
  if (seen.has(key)) return null
  seen.add(key)
  const mod = parseModule(file)
  if (mod.declared.has(name)) return file
  if (mod.ns.has(name)) return `${NS}${mod.ns.get(name)}`
  const named = mod.named.get(name)
  if (named) return declaringModule(named.target, named.local, seen) ?? file
  const found = new Set()
  for (const star of mod.stars) {
    const hit = declaringModule(star, name, seen)
    if (hit) found.add(hit)
  }
  return found.size === 1 ? [...found][0] : null
}

const NS = 'namespace:'

function specifierFor(pkg, file) {
  const rel = relative(pkg.src, file)
    .replace(/\\/g, '/')
    .replace(/\.tsx?$/, '')
  return `${pkg.spec}/${rel}`
}

// ── rewrite ─────────────────────────────────────────────────────────────────

const stats = { files: 0, imports: 0, names: 0, kept: 0 }

function rewriteImport(pkg, isTypeImport, list) {
  const indexFile = join(pkg.src, 'index.ts')
  const byModule = new Map()
  const kept = []
  const namespaces = []
  for (const raw of list.split(',')) {
    const item = raw.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').trim()
    if (!item) continue
    const m = /^(type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(item)
    if (!m) {
      kept.push(item)
      continue
    }
    const found = declaringModule(indexFile, m[2])
    const isNs = Boolean(found && found.startsWith(NS))
    const where = isNs ? found.slice(NS.length) : found
    if (!where || where === indexFile) {
      kept.push(item)
      stats.kept++
      continue
    }
    if (isNs) {
      const kwNs = isTypeImport || m[1] ? 'import type' : 'import'
      namespaces.push(`${kwNs} * as ${m[3] ?? m[2]} from '${specifierFor(pkg, where)}'`)
      stats.names++
      continue
    }
    if (!byModule.has(where)) byModule.set(where, [])
    byModule.get(where).push(item)
    stats.names++
  }
  if (byModule.size === 0 && namespaces.length === 0) return null
  const lines = [...namespaces]
  const kw = isTypeImport ? 'import type' : 'import'
  for (const [file, items] of byModule) {
    lines.push(`${kw} { ${items.join(', ')} } from '${specifierFor(pkg, file)}'`)
  }
  if (kept.length) lines.push(`${kw} { ${kept.join(', ')} } from '${pkg.spec}'`)
  return lines.join('\n')
}

function rewriteFile(file) {
  const before = readFileSync(file, 'utf8')
  if (!PACKAGES.some((p) => before.includes(`'${p.spec}'`))) return
  let after = before
  for (const pkg of PACKAGES) {
    const re = new RegExp(
      `^import\\s+(type\\s+)?\\{([^}]*)\\}\\s+from\\s+'${pkg.spec}'[ \\t]*;?`,
      'gm',
    )
    after = after.replace(re, (whole, typeKw, list) => {
      const next = rewriteImport(pkg, Boolean(typeKw), list)
      if (next === null) return whole
      stats.imports++
      return next
    })
  }
  if (after !== before) {
    stats.files++
    if (!dryRun) writeFileSync(file, after)
  }
}

function walk(dir, visit) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, visit)
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) visit(full)
  }
}

for (const dir of ['apps/web/src', 'apps/web/app']) {
  const abs = resolve(root, dir)
  if (existsSync(abs)) walk(abs, rewriteFile)
}

console.log(
  `[flatten-barrels]${dryRun ? ' (dry run)' : ''} ${stats.files} files, ${stats.imports} barrel imports rewritten, ${stats.names} names moved to their declaring module, ${stats.kept} names left on the barrel`,
)
if (stats.files === 0) {
  console.error(
    '[flatten-barrels] rewrote nothing: the barrel imports are not in the shape this script expects',
  )
  process.exit(1)
}
