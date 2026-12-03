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
 * Ratchet: every module under packages/core/src and packages/db/src with no name-level path to a
 * route or a page is baselined in scripts/module-callers-baseline.json. `--strict` fails when a
 * module is unreachable that the baseline does not list, so the count can only go down.
 *
 * What it cannot see, so a pass is not read as more than it is:
 *   - the chain is name-level, not dataflow. A route that imports a name leading to the module
 *     counts, whether or not the route exercises the rule, so a pass proves a path and not a use;
 *   - where two modules export the same name, a closure-based match cannot tell which one an
 *     import resolves to, so a shared name can make one module look reached when the other is.
 *   - a barrel provides the names it re-exports, so `import { x } from '@learning-hub/core/a'`
 *     reaches `a` and, through it, the module that declares `x`. The edge exists only when some
 *     file imports the barrel: a barrel nobody imports provides nothing to nobody and its targets
 *     stay unreachable, which is why a pass for a barrel proves an importer, not a reader.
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
const MAX_DEPTH = 8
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
    list.push({ target: t, names, ns: ns ? ns[1] : null })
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
    list.push({ target: t, names, ns: m[1] ? null : '*' })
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
    list.push({ target: t, names: new Set(), ns: '*' })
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
// Then reverse-reachability from every route and page marks every module a reader can reach.
const nameEdges = new Map()
const revName = new Map()
for (const [f, list] of importsOf) {
  if (isTest(f)) continue
  for (const imp of list) {
    for (const target of closure(imp.target)) {
      const provided = providedNames(target)
      if (!(imp.ns || [...imp.names].some((n) => provided.has(n)))) continue
      if (!nameEdges.has(f)) nameEdges.set(f, new Set())
      nameEdges.get(f).add(target)
      if (!revName.has(target)) revName.set(target, new Set())
      revName.get(target).add(f)
    }
  }
}
const readerReachable = new Set()
if (process.env.DEBUG_CALLERS)
  console.error(
    'nameEdges files:',
    nameEdges.size,
    'routes:',
    files.filter((f) => isRoute(f) || isPage(f)).length,
  )
{
  const queue = files.filter((f) => isRoute(f) || isPage(f))
  for (const f of queue) readerReachable.add(f)
  while (queue.length) {
    const cur = queue.pop()
    for (const down of nameEdges.get(cur) ?? [])
      if (!readerReachable.has(down)) {
        readerReachable.add(down)
        queue.push(down)
      }
  }
}

if (process.env.DEBUG_CALLERS) console.error('readerReachable:', readerReachable.size)
const unusedFile = new Set(
  files
    .filter((f) => !isRoute(f) && !isPage(f) && !isTest(f) && !calledBy.get(f)?.size)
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
  const seen = new Set([target])
  const queue = [[target]]
  while (queue.length) {
    const path = queue.shift()
    const cur = path[path.length - 1]
    if (path.length > MAX_DEPTH) continue
    const provided = providedNames(cur)
    for (const [f, list] of importsOf) {
      if (f === cur || isTest(f) || seen.has(f)) continue
      let hit = false
      for (const imp of list) {
        if (!closure(imp.target).has(cur)) continue
        if (imp.ns || [...imp.names].some((n) => provided.has(n))) {
          hit = true
          break
        }
      }
      if (!hit) continue
      const next = [...path, f]
      if (isRoute(f) || isPage(f)) return next.map((x) => relative(ROOT, x)).reverse()
      seen.add(f)
      queue.push(next)
    }
  }
  return null
}

const args = process.argv.slice(2)
const ratchet = args.includes('--ratchet')
const strict = args.includes('--strict')
const writeBaseline = args.includes('--write-baseline')
const json = args.includes('--json')
const dirIdx = args.indexOf('--dir')

let targets
if (ratchet) {
  targets = RULE_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => !isTest(f))
} else if (dirIdx !== -1) {
  targets = walk(resolve(ROOT, args[dirIdx + 1])).filter((f) => !isTest(f))
} else {
  targets = args.filter((a) => !a.startsWith('--')).map((a) => resolve(ROOT, a))
}

if (ratchet) {
  const unreachableAll = targets
    .filter((t) => !readerReachable.has(t))
    .map((t) => relative(ROOT, t))
    .sort()
  // A migration is not reached the way a module is: the registry at `migrations/index.ts` imports
  // each one by name and the runner walks that list, so a migration the registry does not import
  // never runs. That makes "no importer" mean something different there, and it means two things:
  //
  //   - a numbered file (`539-billing-tables.ts`) that the registry does not import claims a slot
  //     and never runs. The schema change it describes does not happen. This gate fails on it.
  //   - an unnumbered file is staged on purpose: its own header says the number, the name and the
  //     registry position are the merger's to set at merge (see `migrations/reading-book.ts`). It is
  //     reported, not failed.
  //
  // Both categories are computed from the file name, so there is no list of exceptions to maintain:
  // a numbered migration is a claim about a schema change, and a claim nothing executes is a defect.
  const MIGRATION_DIR = 'packages/db/src/migrations/'
  const NUMBERED = /^\d{3}-/
  const migrations = unreachableAll.filter((m) => m.startsWith(MIGRATION_DIR))
  const unregistered = migrations.filter((m) => NUMBERED.test(m.slice(MIGRATION_DIR.length)))
  const staged = migrations.filter((m) => !NUMBERED.test(m.slice(MIGRATION_DIR.length)))
  const unreachable = unreachableAll.filter((m) => !m.startsWith(MIGRATION_DIR))
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
  console.log(`modules: ${targets.length}`)
  console.log(
    `with no reader surface (no name-level path to a route or page): ${unreachable.length}`,
  )
  if (staged.length) {
    console.log(`staged migrations, unnumbered until the merger registers them: ${staged.length}`)
    for (const m of staged) console.log(`  ${m}`)
  }
  if (unregistered.length) {
    console.log(
      `UNREGISTERED migrations, numbered but never run by ${MIGRATION_DIR}index.ts: ${unregistered.length}`,
    )
    for (const m of unregistered) console.log(`  ${m}`)
  }
  if (writeBaseline) {
    writeFileSync(
      BASELINE,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString().slice(0, 10),
          unreachable: unreachable.length,
          modules: unreachable,
        },
        null,
        2,
      ) + '\n',
    )
    console.log(`baseline written: ${unreachable.length}`)
  } else if (baseline) {
    // An older baseline counted migrations among modules; they are their own categories now, so a
    // migration entry left in the baseline is neither "new" nor "fixed" - it is reclassified.
    const known = new Set(baseline.modules.filter((m) => !m.startsWith(MIGRATION_DIR)))
    const baselineModules = baseline.modules.filter((m) => !m.startsWith(MIGRATION_DIR))
    const added = unreachable.filter((m) => !known.has(m))
    const fixed = baselineModules.filter((m) => !unreachable.includes(m))
    console.log(
      `baseline: ${baselineModules.length}${fixed.length ? `, now reachable: ${fixed.length}` : ''}`,
    )
    if (added.length) {
      console.log(
        `current: ${unreachable.length}, baseline: ${baselineModules.length}, new: ${added.length}`,
      )
      console.log(`new modules with no reader surface: ${added.length}`)
      for (const m of added.slice(0, 25)) console.log(`  ${m}`)
      if (strict) process.exit(1)
    } else if (strict) {
      console.log(`current: ${unreachable.length}, baseline: ${baselineModules.length}, new: 0`)
      if (unregistered.length) {
        // The module ratchet can hold while a numbered migration never runs; that is a schema
        // change that silently does not happen, so it fails on its own rather than in a later
        // accounting change.
        console.log(
          `ratchet holds for modules, but ${unregistered.length} numbered migration(s) are not in the registry and never run`,
        )
        process.exit(1)
      }
      console.log('ratchet holds')
      // A pass has to carry its own meaning: this gate is not a claim that nothing is left, only
      // that nothing new arrived. Printed on every pass so a green line cannot be read as "the
      // wiring is done" without the backlog being visible in the same breath.
      console.log(
        `${unreachable.length} modules have no reader surface; this gate fails if that rises, it does not pass when that reaches zero`,
      )
    }
  } else if (strict) {
    process.exit(unreachable.length || unregistered.length ? 1 : 0)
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
