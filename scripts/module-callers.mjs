#!/usr/bin/env node
/**
 * Production-caller report and ratchet for rule modules.
 *
 * For any module it answers two questions and refuses to guess at a third:
 *
 *   who calls it in production  — files that import one of its exported names, not counting tests,
 *                                 not counting a file nothing imports itself
 *   what the reader sees        — the name-level chain from a caller up to a route handler or a
 *                                 page, where each hop imports a name the file below it provides
 *
 * When the answer is nobody the caller list is empty and there is no path. There is no status
 * column, no score and no inference: that emptiness is the finding.
 *
 * The gate (check:callers, in check:members) fails on three things, each naming the module: a module
 * with no reader that the baseline does not list (and, for one that had a reader at the base, the files
 * that imported it there); a baseline line for a module that now has a reader (prune it in the same PR,
 * `--ratchet --prune-baseline`); and a baseline that grew against its base. It needs no tsc: it reads
 * the import graph this script already builds. `--base REF` picks the base, default origin/main.
 *
 * Ratchet: every module under packages/core/src and packages/db/src with no name-level path to a
 * route or a page is baselined in scripts/module-callers-baseline.json. `--strict` fails when a
 * module is unreachable that the baseline does not list, so the count can only go down.
 *
 * A line is added to that baseline only with its cause written beside it, in `reasons`
 * (`{ at, prefixes, why }`). The gate accepts growth that a recorded reason covers and fails growth
 * that nothing covers, so a barrel removal or a landing nobody wired is recorded once, beside the
 * number it changed, instead of being absorbed by a silent bump.
 *
 * Silence is not a pass. This script has an existing `json` mode (line ~471), so a second flag that
 * shadows that name will compile to nothing useful and the gate will print no lines at all - which
 * reads as clean to anyone watching CI. Any change here that adds output must be paired with a test
 * that asserts the script still prints something, and the flag should reuse or sit beside `json`
 * rather than introduce a second identifier.
 *
 * What it cannot see, so a pass is not read as more than it is:
 *   - the chain is name-level, not dataflow. A route that imports a name leading to the module
 *     counts, whether or not the route exercises the rule, so a pass proves a path and not a use;
 *   - where two modules export the same name, a closure-based match cannot tell which one an
 *     import resolves to, so a shared name can make one module look reached when the other is.
 *   - a barrel provides the names it re-exports, so `import { x } from '@learning-hub/core/a'`
 *     reaches `a` and the module that declares `x`. The edge exists only when some file imports the
 *     barrel: a barrel nobody imports provides nothing to nobody and its targets stay unreachable,
 *     which is why a pass for a barrel proves an importer, not a reader.
 *   - an `export * from './x'` line inside a barrel is not a reader edge of its own. Treating it as
 *     one credited every module a barrel re-exports the moment the barrel became reachable, which
 *     was measured at 97 modules on the 2026-12-03 tree and is why the rule is name-level all the
 *     way down.
 *   - a namespace import (`import * as ns from './m'`) takes the members the file reads off the
 *     alias. If the alias is also used whole - passed on, spread, iterated - it takes the whole
 *     namespace, because a static pass cannot see which member the callee reaches for, and
 *     under-crediting a real surface is the failure that wastes a lane's time.
 *   - `export * as ns from './m'` reaches `m` only for a file that takes `ns` by name.
 * A double-mounted component and a value that is imported but never passed are outside both
 * questions and need their own checks.
 *
 *   npx tsx scripts/module-callers.mjs packages/core/src/workspace/removal.ts
 *   npx tsx scripts/module-callers.mjs --dir packages/core/src/link-index
 *   npx tsx scripts/module-callers.mjs --ratchet --write-baseline
 *   npx tsx scripts/module-callers.mjs --ratchet --strict
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve, relative, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { wiringVerdict } from './lib/wiring-ratchet.mjs'
import { barrelOnlyModules } from './lib/barrel-only.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const BASELINE = join(ROOT, 'scripts/module-callers-baseline.json')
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
const RULE_DIRS = ['packages/core/src', 'packages/db/src']

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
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
  // The web app imports itself through its own alias (`@/components/...`). Without this branch
  // every edge below a page or route that uses it resolves to nothing, and a module reached only
  // through the app is counted as unwired. Measured: adding it moved "no reader surface" from 1192
  // to 577 on the 2026-12-03 tree, and brought the whole discovery subsystem back into view.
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
const isRoute = (f) => /\/route\.ts$/.test(f)
const isPage = (f) => /\/page\.tsx$/.test(f)
/**
 * Next.js special files that render and can import a module: layout, template, loading, error,
 * global-error, not-found and default. Leaving them out of the entry set hid a real path - a module
 * imported only by a layout was reported as having no reader - so they count as readers.
 */
const SPECIAL_ENTRY = /\/(?:layout|template|loading|error|global-error|not-found|default)\.tsx$/
const isSpecialEntry = (f) => SPECIAL_ENTRY.test(f)
const isEntry = (f) => isRoute(f) || isPage(f) || isSpecialEntry(f)

// Every shipped surface seeds reachability, not only the web app's routes and pages. The headless
// server, the worker, the CLI, the MCP server and the extension each start at an entry file that no
// route or page imports, so a module reached only through one of them used to have no reader surface
// and was counted unwired. Measured on the 2026-12-03 tree with this list and nothing else changed:
// 393 -> 386, and every module that came back is live in one of those apps (five of them in the
// headless server's own platform routes).
const APP_ENTRIES = [
  // Next 16's request surface. Nothing imports it: Next calls it. It is the only entry that runs on
  // every /api request, and leaving it out made `platform-host-guard` - the module it is the only
  // reader of - read as having no reader at all.
  'apps/web/proxy.ts',
  'apps/server/src/index.ts',
  'apps/worker/src/index.ts',
  'apps/cli/src/index.ts',
  'apps/mcp/src/index.ts',
  'apps/extension/src/service-worker.ts',
  'apps/extension/src/popup.ts',
  'apps/extension/src/blocked.ts',
]

// A gate that lists a path which does not exist runs less than it claims and still exits 0, so every
// entry is asserted to be real and the missing one is named.
const missingEntries = APP_ENTRIES.filter((entry) => !existsSync(join(ROOT, entry)))
if (missingEntries.length) {
  console.error(`entry points missing: ${missingEntries.join(', ')}`)
  process.exit(1)
}

// Self-test, and the reason this gate can be trusted with a zero. A Next reserved file that is not
// in APP_ENTRIES is invisible: nothing imports it, so every module it reaches reads as having no
// reader. That is exactly how `apps/web/proxy.ts` was missed - `platform-host-guard`, which runs on
// every /api request, sat in the baseline as unwired. The list below is Next's reserved app-root
// files, checked against what exists, so a reserved file added later fails here instead of quietly
// shrinking the graph. A known-reachable module is asserted too: the entry above must still reach
// its guard, so a broken spec resolution turns this red rather than the module silently reappearing
// in the baseline.
const RESERVED_ROOT_FILES = [
  'proxy.ts',
  'middleware.ts',
  'instrumentation.ts',
  'instrumentation-client.ts',
]
const unnamedReserved = RESERVED_ROOT_FILES.map((name) => `apps/web/${name}`)
  .filter((entry) => existsSync(join(ROOT, entry)))
  .filter((entry) => !APP_ENTRIES.includes(entry))
if (unnamedReserved.length) {
  console.error(
    `reserved Next entry points exist but are not in APP_ENTRIES: ${unnamedReserved.join(', ')}`,
  )
  process.exit(1)
}

const isAppEntry = (f) => APP_ENTRIES.includes(relative(ROOT, f))
const isSurface = (f) => isRoute(f) || isPage(f) || isAppEntry(f)

// An app that ships with no entry named here would be invisible in exactly the way the headless
// server was, so a new app under apps/ fails this until someone names its entry. `native` is the
// tauri shell: it has no TypeScript entry of its own and runs the web app's build.
const APPS_WITHOUT_ENTRY = { native: 'tauri shell, runs the web build' }
const unnamedApps = readdirSync(join(ROOT, 'apps')).filter((name) => {
  if (name === 'web' || name in APPS_WITHOUT_ENTRY) return false
  if (!existsSync(join(ROOT, 'apps', name, 'package.json'))) return false
  return !APP_ENTRIES.some((entry) => entry.startsWith(`apps/${name}/`))
})
if (unnamedApps.length) {
  console.error(`apps with no entry point in APP_ENTRIES: ${unnamedApps.join(', ')}`)
  process.exit(1)
}

// Re-export closure: packages/core/src/workspace.ts re-exports ./workspace/removal, so a repo
// importing decideMemberRemoval from '@learning-hub/core/workspace' is calling removal.ts.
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

// `export * as ns from './m'`: taking `ns` from the barrel reaches m. Recorded per barrel so an
// importer that takes `ns` can be credited to m, and an importer that takes something else cannot.
const nsReexport = new Map()

const exportCache = new Map()
function exportNames(f) {
  if (exportCache.has(f)) return exportCache.get(f)
  const s = src.get(f) ?? ''
  const names = new Set()
  for (const m of s.matchAll(
    /^export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/gm,
  ))
    names.add(m[1])
  // `export * as name from './x'` provides `name`: a namespace an importer can take by name.
  for (const m of s.matchAll(/^export\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from/gm)) names.add(m[1])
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

// One pass over every import in the repo: which names each file takes from which closure, and
// which files take anything at all. Everything downstream is a lookup.
const importsOf = new Map() // file -> [{target, names, ns}]
const usedNames = new Map() // file -> Set(names) imported from it or from a file re-exporting it
const calledBy = new Map() // file -> Set(caller files)
for (const [f, text] of src) {
  const list = []
  for (const m of text.matchAll(/import\s+(?:type\s+)?([^;]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
    const t = resolveSpec(m[2], f)
    if (!t) continue
    const braces = /\{([^}]*)\}/.exec(m[1])
    const names = new Set(
      braces
        ? braces[1]
            .split(',')
            .map((x) =>
              x
                .trim()
                .replace(/^type\s+/, '')
                .split(/\s+as\s+/)[0]
                .trim(),
            )
            .filter(Boolean)
        : [],
    )
    const ns = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(m[1])
    // A namespace import takes no named specifier, so the names it takes are the properties the
    // file actually reads off the alias (`ns.name`, `ns['name']`). Reading the alias and never
    // touching it takes nothing, which is the honest answer for a barrel import nobody uses.
    let nsProps = new Set()
    if (ns) {
      const alias = ns[1].replace(/[$]/g, '\\$&')
      for (const hit of text.matchAll(new RegExp(`\\b${alias}\\.([A-Za-z_$][\\w$]*)`, 'g')))
        nsProps.add(hit[1])
      for (const hit of text.matchAll(new RegExp(`\\b${alias}\\[['"]([^'"]+)['"]\\]`, 'g')))
        nsProps.add(hit[1])
      // The alias also used on its own - passed on, spread, iterated - takes the whole namespace,
      // because a static pass cannot see which member the callee reaches for. Counting only the
      // property reads would report a real surface as none.
      const body = text.replace(/import[^;]*from\s*['"][^'"]+['"]/g, '')
      const mentions = (body.match(new RegExp(`\\b${alias}\\b`, 'g')) ?? []).length
      const reads = (body.match(new RegExp(`\\b${alias}\\s*[.\\[]`, 'g')) ?? []).length
      if (mentions > reads) nsProps = null
    }
    list.push({ target: t, names, ns: ns ? ns[1] : null, nsProps })
    if (isTest(f)) continue
    for (const target of closure(t)) {
      if (!calledBy.has(target)) calledBy.set(target, new Set())
      calledBy.get(target).add(f)
      if (!usedNames.has(target)) usedNames.set(target, new Set())
      for (const n of names) usedNames.get(target).add(n)
    }
  }
  // A route that re-exports its handler (`export { GET } from '@/server/handlers/...'`) is the
  // majority pattern here - 856 route and page files - and it is a reader edge. Built from
  // `import` alone, the gate could not see any of them.
  for (const m of text.matchAll(
    /export\s+(?:type\s+)?(?:\*|\{([^}]*)\})\s*(?:as\s+\w+\s*)?from\s*['"]([^'"]+)['"]/g,
  )) {
    const t = resolveSpec(m[2], f)
    if (!t) continue
    const names = new Set(
      m[1]
        ? m[1]
            .split(',')
            .map((x) =>
              x
                .trim()
                .replace(/^type\s+/, '')
                .split(/\s+as\s+/)[0]
                .trim(),
            )
            .filter(Boolean)
        : [],
    )
    // `export *` carries no names, so it is recorded the way a namespace import is: any name the
    // target provides counts as taken.
    const alias = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(m[1] ?? '')
    if (!m[1] && alias) {
      if (!nsReexport.has(f)) nsReexport.set(f, new Map())
      nsReexport.get(f).set(alias[1], t)
    }
    list.push({ target: t, names, ns: m[1] ? null : 'reexport-star', nsProps: new Set() })
    if (isTest(f)) continue
    for (const target of closure(t)) {
      if (!calledBy.has(target)) calledBy.set(target, new Set())
      calledBy.get(target).add(f)
      if (!usedNames.has(target)) usedNames.set(target, new Set())
      for (const n of names) usedNames.get(target).add(n)
    }
  }
  // A dynamic import is a reader edge too: a lazily loaded module is reached even when nothing
  // statically names it, and a repo that code-splits has many of those. Only a specifier known at
  // build time counts - a string literal, or a template literal with no ${...} in it. A specifier
  // computed at run time names nothing this pass can follow, and counting it would credit a module
  // with a reader that may never ask for it; over-crediting shortens the queue silently.
  for (const m of text.matchAll(/\bimport\s*\(\s*(?:'([^']+)'|"([^"]+)"|`([^`$]*)`)\s*\)/g)) {
    const spec = m[1] ?? m[2] ?? m[3]
    if (!spec) continue
    const t = resolveSpec(spec, f)
    if (!t) continue
    // The namespace is what a dynamic import binds, so any name the target provides is taken.
    list.push({ target: t, names: new Set(), ns: '*', nsProps: new Set() })
    if (isTest(f)) continue
    for (const target of closure(t)) {
      if (!calledBy.has(target)) calledBy.set(target, new Set())
      calledBy.get(target).add(f)
      if (!usedNames.has(target)) usedNames.set(target, new Set())
    }
  }
  importsOf.set(f, list)
}

// What a file provides to an importer: its own exports plus the names it re-exports, so an
// `export *` barrel provides the names of the modules it re-exports. A barrel is a real public
// entry point - `import { INBOX_FILTERS } from '@learning-hub/core/comments/index'` reaches the
// barrel and, through it, the module that declares the name - and before this the barrel itself
// could never be credited because `export *` carries no names of its own.
//
// This credits nothing on its own: the edges below are built only from imports that exist, so a
// barrel nobody imports still provides nothing to nobody, and its targets stay unreachable. The
// forward walk from the entry files is untouched, which is the property that keeps this honest.
const providedCache = new Map()
function providedNames(f) {
  if (providedCache.has(f)) return providedCache.get(f)
  const names = new Set()
  for (const t of closure(f)) for (const n of exportNames(t)) names.add(n)
  providedCache.set(f, names)
  return names
}

// Name-level edges: U -> C when U imports a name C provides (directly or through a re-export).
// Then reverse-reachability from every route, page and app entry marks every module a reader can
// reach. The app entries are not a convenience: a headless surface imports its modules directly and
// no page will ever import it, so leaving them out measured the web app and called it the repo.
const nameEdges = new Map()
const revName = new Map()
for (const [f, list] of importsOf) {
  if (isTest(f)) continue
  for (const imp of list) {
    // A `export * from './x'` line inside a barrel is not a reader edge of its own. Recording it as
    // one credited every module a barrel re-exports the moment the barrel itself became reachable.
    if (imp.ns === 'reexport-star') continue
    const taken =
      imp.ns === '*' ? null : imp.ns ? (imp.nsProps ? [...imp.nsProps] : null) : [...imp.names]
    const edge = (target) => {
      if (!nameEdges.has(f)) nameEdges.set(f, new Set())
      nameEdges.get(f).add(target)
      if (!revName.has(target)) revName.set(target, new Set())
      revName.get(target).add(f)
    }
    // The barrel itself, when a name it provides is taken from it.
    if (taken && taken.length > 0 && taken.some((n) => providedNames(imp.target).has(n)))
      edge(imp.target)
    for (const target of closure(imp.target)) {
      if (imp.ns === '*' || taken === null) {
        edge(target)
        continue
      }
      for (const [alias, behind] of nsReexport.get(target) ?? []) {
        if (taken && taken.includes(alias)) edge(behind)
      }
      // providedNames, not exportNames: an intermediate barrel re-exports the name without
      // declaring it, and it is a real hop on the path. The fan-out above is what used to make
      // this credit unrelated modules; without it this credits only the files the name passes
      // through.
      if (!taken.some((n) => providedNames(target).has(n))) continue
      edge(target)
    }
  }
}
const readerReachable = new Set()
if (process.env.DEBUG_CALLERS)
  console.error(
    'nameEdges files:',
    nameEdges.size,
    'routes:',
    files.filter((f) => isEntry(f)).length,
  )
/**
 * The one reachability model. `readerReachable` is the set the ratchet counts, and `reachedFrom`
 * records the surface-side file that first reached each one, so the report walks the same graph
 * instead of building a second one. Before this, report mode ran its own upward search with
 * different rules and the two disagreed about the same file: a red ratchet could not be debugged
 * with the report it shipped.
 */
const reachedFrom = new Map()
{
  const queue = files.filter(isSurface)
  for (const f of queue) readerReachable.add(f)
  while (queue.length) {
    const cur = queue.pop()
    for (const down of nameEdges.get(cur) ?? [])
      if (!readerReachable.has(down)) {
        readerReachable.add(down)
        reachedFrom.set(down, cur)
        queue.push(down)
      }
  }
}

if (process.env.DEBUG_CALLERS) console.error('readerReachable:', readerReachable.size)

// Self-test, the reachable half: the reserved entry above must still reach the module it is the only
// reader of. A broken spec resolution, or a dropped `@learning-hub/*` branch, would put
// `platform-host-guard` back in the baseline as unwired - the same false zero this gate exists to
// prevent - and here it is red instead of quiet.
const KNOWN_REACHABLE = 'packages/core/src/platform-host-guard/index.ts'
if (!readerReachable.has(join(ROOT, KNOWN_REACHABLE))) {
  console.error(
    `self-test failed: ${KNOWN_REACHABLE} has no reader, and apps/web/proxy.ts imports it`,
  )
  process.exit(1)
}
const unusedFile = new Set(
  files
    .filter((f) => !isEntry(f) && !isTest(f) && !calledBy.get(f)?.size)
    .map((f) => relative(ROOT, f)),
)

function productionCallers(target) {
  return [...(calledBy.get(target) ?? [])]
    .filter((f) => !unusedFile.has(relative(ROOT, f)))
    .map((f) => relative(ROOT, f))
}

function exportsWithNoCaller(target) {
  const used = usedNames.get(target) ?? new Set()
  return [...exportNames(target)].filter((n) => !used.has(n)).sort()
}

function readerPath(target) {
  if (!readerReachable.has(target)) return null
  const path = [target]
  let cur = target
  // reachedFrom is a tree rooted at the surfaces, so this walk always ends: no depth cap, because a
  // cap turned a long chain into "no path" and that was one of the two ways the modes disagreed.
  for (;;) {
    if (isSurface(cur)) return path.map((x) => relative(ROOT, x)).reverse()
    const parent = reachedFrom.get(cur)
    if (!parent) return null
    path.push(parent)
    cur = parent
  }
}

const args = process.argv.slice(2)

function git(...a) {
  return execFileSync('git', a, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 64 * 1024 * 1024,
  })
}

/** The baseline as the base commit had it: --base REF, else origin/main (or HEAD^ when that is HEAD). */
function baseBaseline() {
  const i = args.indexOf('--base')
  let ref = i !== -1 ? args[i + 1] : 'origin/main'
  try {
    if (i === -1 && git('rev-parse', ref).trim() === git('rev-parse', 'HEAD').trim()) ref = 'HEAD^'
    const parsed = JSON.parse(git('show', `${ref}:scripts/module-callers-baseline.json`))
    if (!parsed.schemaVersion)
      return {
        ref,
        modules: null,
        note: `base baseline (${ref}) has no schemaVersion: growth is not compared this once`,
      }
    return { ref, modules: parsed.modules }
  } catch {
    return {
      ref,
      modules: null,
      note: `no base baseline at ${ref}: growth is not compared (fetch it to enable that rule)`,
    }
  }
}

/** Files that imported this module at the base ref, so a lost reader names where it was. */
function formerReaders(mod, ref) {
  try {
    git('cat-file', '-e', `${ref}:${mod}`)
  } catch {
    return '(new module, never had a reader)'
  }
  const stem = mod
    .replace(/\.tsx?$/, '')
    .split('/')
    .slice(-2)
    .join('/')
    .replace(/\/index$/, '')
  const tail = stem.split('/').pop()
  try {
    const out = git(
      'grep',
      '-lE',
      `from '[^']*/${tail === 'index' ? stem : tail}'`,
      ref,
      '--',
      'apps',
      'packages',
    )
      .split('\n')
      .map((l) => l.replace(`${ref}:`, ''))
      .filter((f) => f && !isTest(resolve(ROOT, f)) && f !== mod)
    return out.length
      ? `(files at ${ref} that import a module named like it: ${out.slice(0, 3).join(', ')}${out.length > 3 ? ', ...' : ''})`
      : `(existed at ${ref}, no importer found by name)`
  } catch {
    return `(existed at ${ref}, no importer found by name)`
  }
}
const ratchet = args.includes('--ratchet')
const strict = args.includes('--strict')
const writeBaseline = args.includes('--write-baseline')
const pruneBaseline = args.includes('--prune-baseline')
const json = args.includes('--json')
const dirIdx = args.indexOf('--dir')
const checkAgreement = args.includes('--check-agreement')

let targets
if (checkAgreement) {
  // Both modes answer from the same graph now, so this is a guard against a future second model
  // rather than a fix for the current one: it fails if any file's report disagrees with the set
  // the ratchet counts.
  const all = RULE_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => !isTest(f))
  const wrong = all.filter((f) => readerReachable.has(f) !== (readerPath(f) !== null))
  console.log(
    `agreement: ${all.length - wrong.length}/${all.length} files, ${wrong.length} disagree`,
  )
  for (const f of wrong.slice(0, 10)) console.log(`  ${relative(ROOT, f)}`)
  process.exit(wrong.length ? 1 : 0)
} else if (ratchet) {
  targets = RULE_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => !isTest(f))
} else if (dirIdx !== -1) {
  targets = walk(resolve(ROOT, args[dirIdx + 1])).filter((f) => !isTest(f))
} else if (args.filter((a) => !a.startsWith('--')).length === 0) {
  // No paths were given. Until now the target list came back empty and both modes printed nothing
  // useful - `--json` printed `[]`, which reads as a clean report, the exact failure the header
  // above warns about. A per-module report over the whole tree takes minutes, so with no paths this
  // prints the scan summary the ratchet itself uses: what was scanned, how much of it reaches a
  // reader, and the baseline delta.
  const scanned = RULE_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => !isTest(f))
  const unreachable = scanned
    .filter((t) => !readerReachable.has(t))
    .map((t) => relative(ROOT, t))
    .sort()
  const saved = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
  const known = new Set(saved?.modules ?? [])
  const summary = {
    modules: scanned.length,
    unreachable: unreachable.length,
    baseline: saved?.unreachable ?? null,
    added: unreachable.filter((m) => !known.has(m)),
    nowReachable: (saved?.modules ?? []).filter((m) => !unreachable.includes(m)),
  }
  // A module a barrel re-exports and nothing names looks public to every reader of the barrel. It
  // stays in the count above (the number has to stay comparable), and it is named here as its own
  // category so the two facts are not confused for each other.
  const barrelOnly = barrelOnlyModules(
    scanned.filter((t) => !readerReachable.has(t)),
    importsOf,
    { isTest },
  ).map((b) => ({
    module: relative(ROOT, b.module),
    barrels: b.barrels.map((f) => relative(ROOT, f)),
  }))
  summary.barrelOnly = barrelOnly.length
  console.log(
    json
      ? JSON.stringify({ ...summary, barrelOnlyModules: barrelOnly }, null, 2)
      : `modules: ${summary.modules}, no reader surface: ${summary.unreachable}, of those barrel-only: ${summary.barrelOnly}, baseline: ${summary.baseline}, not in the baseline: ${summary.added.length}`,
  )
  process.exit(0)
} else {
  targets = args.filter((a) => !a.startsWith('--')).map((a) => resolve(ROOT, a))
}

if (ratchet) {
  const unreachable = targets
    .filter((t) => !readerReachable.has(t))
    .map((t) => relative(ROOT, t))
    .sort()
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
  console.log(`modules: ${targets.length}`)
  console.log(
    `with no reader surface (no name-level path to a route, page or app entry): ${unreachable.length}`,
  )
  if (writeBaseline) {
    // `reasons` records why lines were added; a rewrite must not throw it away, or the next reader
    // cannot tell a deliberate re-baseline from a silent one.
    const previous = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
    writeFileSync(
      BASELINE,
      JSON.stringify(
        {
          schemaVersion: 2,
          generatedAt: new Date().toISOString().slice(0, 10),
          unreachable: unreachable.length,
          modules: unreachable,
          ...(previous?.reasons ? { reasons: previous.reasons } : {}),
        },
        null,
        2,
      ) + '\n',
    )
    console.log(`baseline written: ${unreachable.length}`)
  } else if (baseline) {
    const base = baseBaseline()
    const v = wiringVerdict({
      unreachable,
      baselineModules: baseline.modules,
      baseBaselineModules: base.modules,
      reasons: baseline.reasons ?? [],
    })
    console.log(
      `baseline: ${baseline.modules.length}, no reader surface now: ${unreachable.length}`,
    )
    if (base.note) console.log(base.note)
    if (v.offenders.length) {
      console.log(
        `FAIL ${v.offenders.length} module(s) with no reader that the baseline does not list:`,
      )
      for (const m of v.offenders.slice(0, 40)) {
        const was = formerReaders(m, base.ref)
        console.log(`  ${m}  ${was}`)
      }
      if (v.offenders.length > 40) console.log(`  ... and ${v.offenders.length - 40} more`)
      console.log(
        '  wire it to a route or page, or delete it. Adding it to the baseline fails the next rule.',
      )
    }
    if (v.stale.length) {
      console.log(
        `FAIL ${v.stale.length} baseline line(s) for a module that now has a reader. Delete them in this PR:`,
      )
      for (const m of v.stale.slice(0, 40)) console.log(`  ${m}`)
      if (v.stale.length > 40) console.log(`  ... and ${v.stale.length - 40} more`)
      console.log('  fix: npx tsx scripts/module-callers.mjs --ratchet --prune-baseline')
    }
    if (v.explained) {
      console.log(
        `the baseline grew by ${v.explained} line(s) against ${base.ref}, each covered by a reason recorded in this file`,
      )
    }
    if (v.unexplained.length) {
      console.log(
        `FAIL the baseline grew by ${v.unexplained.length} line(s) against ${base.ref} with no recorded reason:`,
      )
      for (const m of v.unexplained.slice(0, 40)) console.log(`  ${m}`)
      if (v.unexplained.length > 40) console.log(`  ... and ${v.unexplained.length - 40} more`)
      console.log(
        '  a line is added only with its cause recorded in this file\'s `reasons`: { at: "<commit>", prefixes: ["<dir>/"], why: "<what happened>" }. Wire the module to a reader, delete it, or record why it has none.',
      )
    }
    if (v.ok) {
      console.log(
        `ratchet holds: ${unreachable.length} modules have no reader surface, baseline ${baseline.modules.length}, new 0, stale 0`,
      )
      console.log(
        'this gate fails if that number rises or the baseline is not pruned; it does not pass when it reaches zero',
      )
    } else {
      console.log(
        'this gate exits non-zero on the findings above: a printed FAIL that exits 0 is a gate that approves.',
      )
    }
    if (pruneBaseline) {
      const keep = baseline.modules.filter((m) => unreachable.includes(m))
      writeFileSync(
        BASELINE,
        JSON.stringify({ ...baseline, unreachable: keep.length, modules: keep }, null, 2) + '\n',
      )
      console.log(`baseline pruned: ${baseline.modules.length} -> ${keep.length}`)
    }
    // The verdict is the exit code, not the word FAIL (#5883). `--strict` used to be the only way
    // to get a non-zero exit here, so every other caller - a sweep reading a baseline's recorded
    // command, a hook, a person - was told the gate was green while it named findings. Stale lines
    // are the one finding `--prune-baseline` exists to clear, so the code is taken after pruning:
    // a line it just removed must not fail the run that removed it. A stale line left in place is
    // the rot this gate exists to catch - a module that gained a reader while the baseline still
    // claims it has none - so printing FAIL for it and exiting 0 made the one finding the gate is
    // about the only one it approved (#7406).
    const staleLeft = pruneBaseline ? [] : v.stale
    if (v.offenders.length || v.unexplained.length || staleLeft.length) process.exit(1)
  } else if (strict) {
    process.exit(unreachable.length ? 1 : 0)
  }
} else {
  const report = targets.map((t) => ({
    module: relative(ROOT, t),
    productionCallers: productionCallers(t),
    exportsWithNoCaller: exportsWithNoCaller(t),
    readerPath: readerPath(t),
  }))
  if (json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    for (const r of report) {
      console.log(r.module)
      console.log(
        r.productionCallers.length
          ? `  production callers: ${r.productionCallers.join(', ')}`
          : '  production callers: none',
      )
      console.log(
        r.readerPath ? `  reader surface: ${r.readerPath.join(' -> ')}` : '  reader surface: none',
      )
      if (r.exportsWithNoCaller.length)
        console.log(`  exports nothing imports: ${r.exportsWithNoCaller.join(', ')}`)
    }
  }
}
