#!/usr/bin/env node
/**
 * Behaviour-caller report: does a module's exported behaviour have a caller a reader can reach?
 *
 * `scripts/module-callers.mjs` answers a name-level question — is there a chain of imports from a
 * route or page down to this file, following `export *` barrels. That chain is necessary and not
 * sufficient. A module can show a path and still be dead: the path may land on one exported
 * constant while every function that does the work has no caller anywhere. Measured on
 * 2026-12-03, five admin modules were in exactly that state — an allowlist nothing checks, a
 * password policy nothing validates against, a session policy, an SSO connection and a 2FA gate
 * that no flow reaches — and each of them had a "path" through a single options constant.
 *
 * This script answers the second question, and only the second one:
 *
 *   for each export of a module, which files import that name, and is any of those files
 *   reachable from a reader surface (a route, a page, a layout, or the middleware)?
 *
 * How it decides:
 *   - every import and `export … from` specifier is resolved to a file (relative, `@/`,
 *     `@learning-hub/*`), so a name match in unrelated code is never mistaken for a caller;
 *   - an import through a barrel is attributed to the module that declares the name, not to the
 *     barrel, so `import { isDowngrade } from '@learning-hub/core/workspace'` counts for
 *     `permissions/access-cache.ts` where `isDowngrade` is declared;
 *   - reachability is walked from the reader surfaces over runtime imports. Type-only imports do
 *     not carry behaviour and do not carry reachability either;
 *   - a test file is never a caller.
 *
 * Vocabulary: "dead" here means "no caller in this tree today". It is not a category of code to
 * remove - a module with no caller is a feature that has not been wired yet, and the answer is a
 * surface, never a deletion.

 * What it does NOT answer, and must not be read as answering:
 *   - a live export is an import, not a call. A file that imports `checkPassword` and never calls
 *     it still counts as live here; dataflow is out of scope;
 *   - CONSTANT_CASE exports are reported separately as constants, not behaviour. A module whose
 *     only live exports are constants has no exercised behaviour, which is a finding, not a pass;
 *   - a reachable file is not a rendered surface. A route nobody links to is still a route;
 *   - it does not gate anything. `npm run check:callers` owns the ratchet; this is an instrument.
 *
 *   node scripts/behaviour-callers.mjs                          # every module with a dead export
 *   node scripts/behaviour-callers.mjs packages/core/src/admin  # one subtree
 *   node scripts/behaviour-callers.mjs --json
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, resolve, relative, dirname } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const SKIP = new Set([
  'node_modules',
  'dist',
  '.next',
  'coverage',
  '.turbo',
  'out',
  'build',
  '.git',
])

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name) && !/\.d\.ts$/.test(name)) out.push(p)
  }
  return out
}

const files = [...walk(join(ROOT, 'apps')), ...walk(join(ROOT, 'packages'))]
const src = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))

function resolveSpec(spec, from) {
  for (const pkg of ['core', 'db']) {
    const prefix = `@learning-hub/${pkg}`
    if (spec === prefix || spec.startsWith(prefix + '/')) {
      const rest = spec === prefix ? '' : spec.slice(prefix.length + 1)
      const base = join(ROOT, `packages/${pkg}/src`, rest)
      for (const c of [base + '.ts', base + '.tsx', join(base, 'index.ts')])
        if (existsSync(c)) return c
      return null
    }
  }
  if (spec.startsWith('@/')) {
    const base = join(ROOT, 'apps/web/src', spec.slice(2))
    for (const c of [base + '.ts', base + '.tsx', join(base, 'index.ts'), join(base, 'index.tsx')])
      if (existsSync(c)) return c
    return null
  }
  if (spec.startsWith('.')) {
    const base = resolve(dirname(from), spec)
    for (const c of [base + '.ts', base + '.tsx', join(base, 'index.ts'), join(base, 'index.tsx')])
      if (existsSync(c)) return c
  }
  return null
}

const isTest = (f) =>
  /(^|\/)tests?\//.test(relative(ROOT, f)) || /\.test\.(ts|tsx)$/.test(relative(ROOT, f))
// A reader surface is what a request or a person lands on: a route handler (this repo keeps them
// under apps/web/src/server/handlers as well as in app/), a page, a layout, or the middleware.
const isReaderSurface = (f) => {
  const rel = relative(ROOT, f)
  if (!rel.startsWith('apps/web/')) return false
  if (/(^|\/)route\.ts$/.test(rel)) return true
  if (/(^|\/)(page|layout|template)\.tsx$/.test(rel)) return true
  return rel === 'apps/web/middleware.ts'
}

const REEXPORT = /^export\s+(?:\*|\{[^}]*\})\s*(?:as\s+\w+\s*)?from\s*['"]([^'"]+)['"]/gm
const closureCache = new Map()
function closure(f) {
  if (closureCache.has(f)) return closureCache.get(f)
  const seen = new Set([f])
  const stack = [f]
  while (stack.length) {
    const cur = stack.pop()
    for (const m of (src.get(cur) ?? '').matchAll(REEXPORT)) {
      const t = resolveSpec(m[1], cur)
      if (t && !seen.has(t)) {
        seen.add(t)
        stack.push(t)
      }
    }
  }
  closureCache.set(f, seen)
  return seen
}

const exportCache = new Map()
function exportNames(f) {
  if (exportCache.has(f)) return exportCache.get(f)
  const s = src.get(f) ?? ''
  const names = new Set()
  for (const m of s.matchAll(
    /^export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/gm,
  ))
    names.add(m[1])
  for (const m of s.matchAll(/^export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const n = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
      if (n) names.add(n.trim())
    }
  }
  exportCache.set(f, names)
  return names
}

// One pass: every runtime import edge, with the names it takes. `import type` is skipped on
// purpose — a type carries no behaviour and no reachability.
const IMPORT = /^import\s+(?!type\s)([\s\S]*?)\s*from\s*['"]([^'"]+)['"]/gm
const edges = new Map() // file -> [{ target, names }]
const forward = new Map() // file -> Set(imported files)
for (const f of files) {
  const s = src.get(f) ?? ''
  const list = []
  for (const m of s.matchAll(IMPORT)) {
    const t = resolveSpec(m[2], f)
    if (!t) continue
    const clause = m[1]
    const names = []
    const braced = clause.match(/\{([^}]*)\}/)
    if (braced) {
      for (const part of braced[1].split(',')) {
        const n = part
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]
          .trim()
        if (n) names.push(n)
      }
    }
    const def = clause.match(/^\s*([A-Za-z_$][\w$]*)\s*(?:,|$)/)
    if (def && !braced?.index) names.push('default')
    const ns = clause.match(/\*\s+as\s+([A-Za-z_$][\w$]*)/)
    if (ns) names.push('*')
    list.push({ target: t, names })
    if (!forward.has(f)) forward.set(f, new Set())
    forward.get(f).add(t)
  }
  edges.set(f, list)
}

// A barrel re-export is a reachability edge: whoever imports the barrel reaches the module it
// re-exports (the same model `module-callers.mjs` uses). It is NOT a behaviour edge — a re-export
// names a value, it does not use one — so re-exports are added here and not to `providers`.
for (const f of files) {
  for (const m of (src.get(f) ?? '').matchAll(REEXPORT)) {
    const t = resolveSpec(m[1], f)
    if (!t) continue
    if (!forward.has(f)) forward.set(f, new Set())
    forward.get(f).add(t)
  }
}

// Reachability from the reader surfaces, over runtime imports and re-exports.
const reachable = new Set(files.filter(isReaderSurface))
{
  const stack = [...reachable]
  while (stack.length) {
    const cur = stack.pop()
    for (const t of forward.get(cur) ?? []) {
      if (!reachable.has(t)) {
        reachable.add(t)
        stack.push(t)
      }
    }
  }
}

// provider module -> export name -> Set(consumer files)
const providers = new Map()
for (const [f, list] of edges) {
  for (const { target, names } of list) {
    const clo = closure(target)
    for (const n of names) {
      const decl = [...clo].filter((c) => (n === '*' ? false : exportNames(c).has(n)))
      const owner = decl.length ? decl : [target]
      for (const d of owner) {
        if (!providers.has(d)) providers.set(d, new Map())
        const byName = providers.get(d)
        if (!byName.has(n)) byName.set(n, new Set())
        byName.get(n).add(f)
      }
    }
  }
}

const CONSTANT = /^[A-Z][A-Z0-9_]*$/
const argv = process.argv.slice(2)
const asJson = argv.includes('--json')
const prefixes = argv.filter((a) => !a.startsWith('--')).map((p) => resolve(ROOT, p))

const rows = []
for (const f of files) {
  if (isTest(f)) continue
  const rel = relative(ROOT, f)
  if (!/^(packages\/[^/]+\/src|apps\/web\/src|apps\/web\/app)\//.test(rel)) continue
  if (prefixes.length && !prefixes.some((p) => f.startsWith(p))) continue
  const names = [...exportNames(f)]
  if (!names.length) continue
  const byName = providers.get(f) ?? new Map()
  const live = []
  const dead = []
  for (const n of names) {
    const consumers = [...(byName.get(n) ?? [])].filter(
      (c) => c !== f && !isTest(c) && reachable.has(c),
    )
    if (consumers.length)
      live.push({
        name: n,
        constant: CONSTANT.test(n),
        consumers: consumers.map((c) => relative(ROOT, c)).sort(),
      })
    else dead.push(n)
  }
  const behaviour = live.filter((l) => !l.constant)
  rows.push({
    module: rel,
    exports: names.length,
    live: live.length,
    dead: dead.length,
    behaviour: behaviour.length,
    live_exports: live,
    dead_exports: dead,
  })
}

const interesting = rows.filter((r) => r.dead > 0 || r.behaviour === 0)
interesting.sort((a, b) => a.behaviour - b.behaviour || a.module.localeCompare(b.module))

if (asJson) {
  console.log(
    JSON.stringify(
      {
        scanned: rows.length,
        flagged: interesting.length,
        reachable_files: reachable.size,
        total_files: files.length,
        modules: interesting,
      },
      null,
      2,
    ),
  )
} else {
  console.log(
    `${rows.length} modules with exports scanned; ${reachable.size} of ${files.length} files reachable from a reader surface`,
  )
  console.log(`${interesting.length} modules have a dead export or no exercised behaviour\n`)
  const pad = Math.max(...interesting.map((r) => r.module.length), 6)
  console.log('module'.padEnd(pad), 'exp live dead beh  first consumer')
  for (const r of interesting) {
    const first = r.live_exports[0]
      ? `${r.live_exports[0].name} <- ${r.live_exports[0].consumers[0]}`
      : '—'
    console.log(
      r.module.padEnd(pad),
      String(r.exports).padStart(3),
      String(r.live).padStart(4),
      String(r.dead).padStart(4),
      String(r.behaviour).padStart(3),
      ' ' + (r.behaviour === 0 ? `NO BEHAVIOUR CALLER (${first})` : first),
    )
  }
}
