#!/usr/bin/env node
/**
 * Eager-reach gate for heavy packages (spec 16.40, SPD-003 rule 2).
 *
 * The question this answers is narrow and it answers it without a build: **which heavy packages does a
 * route download before the person has asked for them?** A package is a finding when a static import
 * chain from the root layout or a page reaches it, because that chain is the path the route takes. A
 * chain that goes through a barrel (`index.ts` re-exports) is reported as `indirect` only when every
 * package that owns a barrel on that chain declares `"sideEffects": false`. That declaration is what
 * licenses a bundler to drop a re-export nobody uses: without it the module is evaluated and the bytes
 * are really shipped, so the chain is `direct`. Assuming tree-shaking instead of reading the
 * declaration is what made this check under-report every barrel chain in the app (2026-12-03: the
 * `@learning-hub/core` barrel cost 3,222,306 B of eager reach for a one-symbol import against
 * 2,382,816 B for the deep import of the same module, esbuild 0.28.2, and this check called it
 * `indirect`).
 *
 * Why not just read the build output: `next build` does not complete on a 2 GB box, and CI builds only
 * on main. A check that needs a build is a check that never runs on the branch where the regression is
 * introduced. This one needs nothing but the source tree, so it runs on every PR.
 *
 * What it does not model, said plainly: the server/client boundary inside a file that has no
 * `'use client'`, and conditional imports behind a runtime flag. It reads `sideEffects` as the
 * package-level boolean only, so a package that declares an array of side-effectful files is treated
 * as not declared, which is the conservative reading: the bytes are claimed. Server-only files
 * (route handlers, `src/server/**`, `instrumentation.ts`) are excluded, because nothing in them reaches
 * a browser bundle.
 *
 *   node scripts/check-perf-budget.mjs                     # report, exit 0 (advisory)
 *   node scripts/check-perf-budget.mjs --strict            # report, exit 1 on a finding not in the baseline
 *   node scripts/check-perf-budget.mjs --write-baseline    # accept today's findings, with reasons
 *   node scripts/check-perf-budget.mjs --write-artifact apps/web/src/lib/perf-report.json
 *
 * A `grown` finding names the routes that joined and left, not only the two numbers: a verdict that
 * says "one more than allowed" and cannot say which one makes the reader re-derive it from a diff.
 * The set it diffs against is scripts/perf-eager-routes.json, written with the baseline, because a
 * baseline that records only counts cannot answer the question it fails on. Its lists must agree
 * with the baseline's counts - that invariant is what keeps a hand edit to one of them from going
 * unnoticed - and when the two disagree the run says so rather than diffing against the wrong set.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { missingBaselinePaths } from './lib/baseline-paths.mjs'
import { dirname, join, relative, resolve } from 'node:path'

// LH_GATE_ROOT lets a harness point this gate at a scratch tree, the way the other gates do.
const ROOT = resolve(process.env.LH_GATE_ROOT ?? join(import.meta.dirname, '..'))
const WEB = join(ROOT, 'apps/web')
const SRC = join(WEB, 'src')
const APP = join(WEB, 'app')
const BASELINE = join(ROOT, 'scripts/perf-eager-baseline.json')
// The accepted route sets, one list per baseline entry. Kept beside the baseline rather than in it
// so the file a human reads for the reasons stays readable.
const ROUTE_SETS = join(ROOT, 'scripts/perf-eager-routes.json')
const HEAVY_TABLE = join(ROOT, 'packages/core/src/perf/heavy-modules.json')

const strict = process.argv.includes('--strict')
const writeBaseline = process.argv.includes('--write-baseline')
const artifactIndex = process.argv.indexOf('--write-artifact')
const artifactPath =
  artifactIndex >= 0 ? resolve(ROOT, process.argv[artifactIndex + 1] ?? '') : null

const heavyTable = JSON.parse(readFileSync(HEAVY_TABLE, 'utf8'))
const HEAVY = heavyTable.packages.map((entry) => entry.pkg)
const EXEMPT = new Set(heavyTable.alwaysEagerAllowed.map((entry) => entry.pkg))
const SERVER_ONLY = [
  /^apps\/web\/app\/.*\/route\.ts$/,
  /^apps\/web\/src\/server\//,
  /^apps\/web\/src\/instrumentation\.ts$/,
  /^apps\/web\/.*\.server\.ts$/,
  /^apps\/web\/proxy\.ts$/,
  /^apps\/web\/next\.config\.ts$/,
]

const rel = (file) => relative(ROOT, file).split('\\').join('/')
const isServerOnly = (file) => SERVER_ONLY.some((re) => re.test(rel(file)))

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path)
  }
  return out
}

const FILES = walk(APP).concat(walk(SRC))

/**
 * Remove comments before parsing. Without this, a doc comment that mentions `import type ... from
 * 'gsap'` reads as a static import of gsap, and the check fails a file whose only mention of the
 * package is prose explaining why it is loaded dynamically. Strings are kept: a specifier lives in one.
 */
function stripComments(source) {
  let out = ''
  let i = 0
  let quote = null
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (quote) {
      out += ch
      if (ch === '\\') {
        out += next ?? ''
        i += 2
        continue
      }
      if (ch === quote) quote = null
      i += 1
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1
      i += 2
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch
    out += ch
    i += 1
  }
  return out
}

const SOURCE = new Map(FILES.map((file) => [file, stripComments(readFileSync(file, 'utf8'))]))

/**
 * A file outside `apps/web`, read on demand.
 *
 * The walk crosses package boundaries: `resolveSpecifier` below resolves `@learning-hub/core` to
 * `packages/core/src`, so a core module is a real link in a route's chain and the walk must be able to
 * read it. Reading it from the same eager map as the app was measured at 17s and then OOM on a 2 GB
 * box, because `packages/core/src` is thousands of files and none of them are needed unless a route
 * reaches them. A file this map cannot read used to read as having no imports at all, which is the one
 * failure mode a reach gate must not have: zod reached 255 of 264 routes through core's own modules
 * (measured 2026-12-05) while this check reported none.
 */
const OUTSIDE = new Map()
function sourceOf(file) {
  const indexed = SOURCE.get(file)
  if (indexed !== undefined) return indexed
  const cached = OUTSIDE.get(file)
  if (cached !== undefined) return cached
  let source = ''
  // Only a script file is parsed. A `.css` file resolves as a file too, and reading one with a JS
  // import regex invents specifiers: measured while widening this gate, `app/globals.css` appeared as
  // the shortest chain to katex and moved its route count from 2 to 3, which is a parser artefact and
  // not a byte anybody downloads.
  if (/\.(tsx?|mts|cts|jsx?|mjs|cjs)$/.test(file)) {
    try {
      source = stripComments(readFileSync(file, 'utf8'))
    } catch {
      source = ''
    }
  }
  OUTSIDE.set(file, source)
  return source
}

// `import(` is a dynamic import and must not open a static clause: the lazy gap below would
// then run on to a later `from` and charge that clause's specifier to this keyword. Measured on
// src/lib/gsap.ts, whose cached `import('gsap')` was followed by `export type { gsap } from
// 'gsap'` and so reported gsap as a static import of the file that exists to load it lazily.
const FROM_RE = /\b(import|export)\b\s*(?!\()([\s\S]{0,300}?)\bfrom\s*['"]([^'"]+)['"]/g
const BARE_RE = /\bimport\s*['"]([^'"]+)['"]/g

/**
 * True when an import/export clause binds no runtime value, so nothing of it survives compilation.
 *
 * Two spellings say that. `import type { A } from 'x'` is the whole-statement form, which this check
 * has always skipped. `import { type A, type B } from 'x'` is the per-specifier form, which it did
 * not: the clause starts with `{`, so the old test read it as a value import and charged the route
 * for a package the compiler erases. Measured 2026-12-08: 234 of the 261 routes this check reported
 * as reaching zod had no other path, most of them through one line of
 * apps/web/src/ui/FeynmanExplanationCard.tsx, and the check read that as growth. The inline form is
 * the house style here (202 clauses under apps/web), so reading it as a value import is not a corner
 * case.
 *
 * A clause is type-only only when every binding in it is: `import { type A, b }` binds `b` and is a
 * real import, and a default or namespace binding outside the braces is always a value. `type as t`
 * is a value named `type` aliased, not the modifier, so it is kept.
 */
function clauseIsTypeOnly(between) {
  if (/^\s*type\b/.test(between)) return true
  const open = between.indexOf('{')
  if (open < 0) return false
  if (between.slice(0, open).trim() !== '') return false
  const close = between.lastIndexOf('}')
  if (close < open) return false
  const bindings = between
    .slice(open + 1, close)
    .split(',')
    .map((binding) => binding.trim())
    .filter(Boolean)
  return bindings.length > 0 && bindings.every((binding) => /^type\s+(?!as\s)/.test(binding))
}

/**
 * Static specifiers a source string names, type-only imports excluded (they are erased before the
 * bundle, in both the `import type { A }` and the `import { type A }` spelling - see
 * `clauseIsTypeOnly`). Pure in its argument, so the package scan below can reuse the rule without
 * going through `sourceOf` and its cache: that cache is the memory this check cannot spend.
 */
function specifiersInSource(source) {
  const out = []
  FROM_RE.lastIndex = 0
  let match
  while ((match = FROM_RE.exec(source))) {
    if (clauseIsTypeOnly(match[2] ?? '')) continue
    out.push(match[3])
  }
  BARE_RE.lastIndex = 0
  while ((match = BARE_RE.exec(source))) out.push(match[1])
  return out
}

/** Static specifiers a file names. */
function staticSpecifiers(file) {
  return specifiersInSource(sourceOf(file))
}

const EXTENSIONS = ['', '.tsx', '.ts', '/index.tsx', '/index.ts']
function resolveFile(base) {
  for (const extension of EXTENSIONS) {
    const candidate = base + extension
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** A specifier resolved to a file in the repo, or null for a package (which is where the walk stops). */
function resolveSpecifier(from, specifier) {
  if (specifier.startsWith('@/')) return resolveFile(join(SRC, specifier.slice(2)))
  if (specifier.startsWith('.')) return resolveFile(resolve(dirname(from), specifier))
  if (specifier === '@learning-hub/core')
    return resolveFile(join(ROOT, 'packages/core/src/index.ts'))
  if (specifier.startsWith('@learning-hub/core/'))
    return resolveFile(
      join(ROOT, 'packages/core/src', specifier.slice('@learning-hub/core/'.length)),
    )
  return null
}

function packageOf(specifier) {
  return HEAVY.find((pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`)) ?? null
}

function isExempt(specifier) {
  for (const pkg of EXEMPT) if (specifier === pkg || specifier.startsWith(`${pkg}/`)) return true
  return false
}

/**
 * A route may accept an eager import of a heavy package by naming it in the package's `eagerOn`, and
 * only there: the exception then lives beside the reason in `heavy-modules.json` instead of in a comment
 * somewhere in the app.
 */
function eagerAccepted(pkg, routePath) {
  if (routePath === '(layout)') return false
  const entry = heavyTable.packages.find((candidate) => candidate.pkg === pkg)
  if (!entry) return true
  return (entry.eagerOn ?? []).some(
    (prefix) => routePath === prefix || routePath.startsWith(`${prefix}/`),
  )
}

/** A barrel is a re-export module: `index.ts` / `index.tsx`. */
function isBarrel(file) {
  return /\/(index)\.tsx?$/.test(rel(file))
}

const sideEffectsByDir = new Map()
/**
 * True when the nearest package.json above `file` declares `"sideEffects": false`. A barrel chain is
 * only droppable when every package it passes through has said so; an undeclared package is the ESM
 * default, which is "may have side effects", and then the module is kept and its bytes ship.
 */
function ownsSideEffectFreePackage(file) {
  const start = dirname(file)
  if (sideEffectsByDir.has(start)) return sideEffectsByDir.get(start)
  let dir = start
  let declared = false
  for (;;) {
    const pkgPath = join(dir, 'package.json')
    if (existsSync(pkgPath)) {
      try {
        declared = JSON.parse(readFileSync(pkgPath, 'utf8')).sideEffects === false
      } catch {
        declared = false
      }
      break
    }
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  sideEffectsByDir.set(start, declared)
  return declared
}

/** Route path a page file serves, with route groups removed and dynamic segments kept. */
function routePathOf(pageFile) {
  const relPath = relative(APP, pageFile).split('\\').join('/')
  const segments = relPath
    .replace(/\/?page\.tsx$/, '')
    .split('/')
    .filter((segment) => segment && !(segment.startsWith('(') && segment.endsWith(')')))
  return `/${segments.join('/')}`.replace(/\/$/, '') || '/'
}

const ENTRIES = [
  join(APP, 'layout.tsx'),
  ...FILES.filter((f) => /\/app\/.*page\.tsx$/.test(f)),
].filter((file) => existsSync(file) && !isServerOnly(file))

/**
 * Breadth-first walk over static edges. The first time a heavy package is reached, the path to it is
 * the shortest one, which is the path a report should show.
 */
function scanEntry(entry) {
  const prev = new Map([[entry, null]])
  const queue = [entry]
  const found = []
  while (queue.length) {
    const file = queue.shift()
    if (isServerOnly(file)) continue
    for (const specifier of staticSpecifiers(file)) {
      const pkg = packageOf(specifier)
      if (pkg) {
        if (isExempt(specifier)) continue
        found.push({ pkg, importedBy: file, via: chain(prev, file), specifier })
        continue
      }
      const target = resolveSpecifier(file, specifier)
      if (!target || prev.has(target) || isServerOnly(target)) continue
      prev.set(target, file)
      queue.push(target)
    }
  }
  return found
}

function chain(prev, file) {
  const path = []
  let current = file
  while (current) {
    path.unshift(rel(current))
    current = prev.get(current) ?? null
  }
  return path
}

const findings = new Map() // `${pkg}|${kind}` -> finding
const routeHits = new Map() // same key -> Set(route)
for (const entry of ENTRIES) {
  const route = /\/page\.tsx$/.test(entry) ? routePathOf(entry) : '(layout)'
  for (const hit of scanEntry(entry)) {
    if (eagerAccepted(hit.pkg, route)) continue
    // `indirect` claims "a bundler may drop this". Only a declared side-effect-free package makes that
    // true, so read the declaration instead of assuming it.
    const barrels = hit.via.slice(1).filter((file) => isBarrel(join(ROOT, file)))
    const treeShakeable =
      barrels.length > 0 && barrels.every((file) => ownsSideEffectFreePackage(join(ROOT, file)))
    const kind = treeShakeable ? 'indirect' : 'direct'
    const key = `${hit.pkg}|${kind}`
    if (!findings.has(key)) {
      findings.set(key, {
        pkg: hit.pkg,
        kind,
        // The shortest chain found, which is the one a reader can act on.
        via: hit.via,
        importedBy: rel(hit.importedBy),
        importers: [],
        publishedUnpackedKb:
          heavyTable.packages.find((entry) => entry.pkg === hit.pkg)?.publishedUnpackedKb ?? 0,
      })
    }
    const finding = findings.get(key)
    if (finding.via.length > hit.via.length) {
      finding.via = hit.via
      finding.importedBy = rel(hit.importedBy)
    }
    const importer = rel(hit.importedBy)
    if (!finding.importers.includes(importer)) finding.importers.push(importer)
    if (!routeHits.has(key)) routeHits.set(key, new Set())
    routeHits.get(key).add(route)
  }
}

const list = [...findings.entries()].map(([key, finding]) => {
  const routes = [...(routeHits.get(key) ?? [])].sort()
  return {
    ...finding,
    importers: finding.importers.sort(),
    routeCount: routes.length,
    // The whole set, not a sample: a grown finding names what joined, and the artifact carries it.
    routes,
  }
})
list.sort((a, b) => {
  if (a.kind !== b.kind) return a.kind === 'direct' ? -1 : 1
  return b.publishedUnpackedKb - a.publishedUnpackedKb
})

/**
 * The package tree, read flat.
 *
 * The route walk above answers "does a page reach a heavy package". It cannot answer "does a core
 * module import one", because it only reads the core files some route reaches: at 5bfe10d0c, 126
 * files under a package's `src` directory name zod statically, while the route walk sees at most 57
 * of them, since its own baseline ratchet caps the importers it can find. The shape that would fix
 * that - adding every package file as another root of the same walk - is the one already measured
 * failing here: the header above records reading core into the eager map at 17 s and then OOM on a
 * 2 GB box.
 *
 * So this pass resolves nothing, follows nothing and keeps no graph. One file is read, parsed and
 * dropped before the next, and a file that imports a heavy package is recorded by path. The question
 * it answers is reachability-free on purpose: a module nothing imports yet still costs the bundle
 * the day something does.
 */
const PACKAGES = join(ROOT, 'packages')

function packageRoots() {
  if (!existsSync(PACKAGES)) return []
  return readdirSync(PACKAGES)
    .filter((name) => !name.startsWith('.') && name !== 'node_modules')
    .map((name) => join(PACKAGES, name, 'src'))
    .filter((dir) => existsSync(dir) && statSync(dir).isDirectory())
}

function scanPackageTrees() {
  const roots = packageRoots()
  const files = roots.flatMap((root) => walk(root))
  const byPackage = new Map()
  for (const file of files) {
    let source
    try {
      source = stripComments(readFileSync(file, 'utf8'))
    } catch {
      continue
    }
    for (const specifier of specifiersInSource(source)) {
      const pkg = packageOf(specifier)
      if (!pkg || isExempt(specifier)) continue
      if (!byPackage.has(pkg)) byPackage.set(pkg, new Set())
      byPackage.get(pkg).add(rel(file))
    }
  }
  const found = [...byPackage.entries()].map(([pkg, importers]) => ({
    pkg,
    files: importers.size,
    importers: [...importers].sort(),
  }))
  found.sort((a, b) => b.files - a.files || a.pkg.localeCompare(b.pkg))
  return { roots: roots.map(rel), scanned: files.length, list: found }
}

const packageScan = scanPackageTrees()
const packageScanEmpty = packageScan.scanned === 0

const baseline = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, 'utf8'))
  : { generatedAt: null, accepted: [] }
const routeSets = existsSync(ROUTE_SETS)
  ? (JSON.parse(readFileSync(ROUTE_SETS, 'utf8')).routes ?? {})
  : {}
const acceptedEntries = baseline.accepted ?? []
{
  const goneAccepted = missingBaselinePaths(
    ROOT,
    acceptedEntries.map((entry) => entry.importedBy).filter(Boolean),
  )
  if (goneAccepted.length > 0) {
    for (const file of goneAccepted)
      console.error(`  missing ${file}: an accepted row's importedBy, not in the tree`)
    console.error(
      `perf budget: ${goneAccepted.length} accepted row(s) name a file that is not in the tree. An accepted finding for a missing file absorbs the same import the day it returns; run --write-baseline to drop it.`,
    )
    process.exit(1)
  }
}
const acceptedByKey = new Map(acceptedEntries.map((entry) => [`${entry.pkg}|${entry.kind}`, entry]))
const accepted = new Set(acceptedByKey.keys())
const fresh = list.filter((finding) => !accepted.has(`${finding.pkg}|${finding.kind}`))
const packageAccepted = new Map(
  (baseline.packageImports?.accepted ?? []).map((entry) => [entry.pkg, entry]),
)

/**
 * Growth inside an accepted finding.
 *
 * Accepting a package by name alone is not a ratchet: a hundred new modules could start importing it
 * and the check would stay green, because the key is `pkg|kind`. Measured 2026-12-05, the population
 * this gate exists to shrink grew from 142 to 179 core modules in a day, faster than the rewrites
 * removed them, so a green light here has to mean "no worse", not "not new". An accepted entry that
 * records `routes` and `importers` fails the check when either number rises. Entries written before
 * this existed carry no numbers and are not compared; they are reported so they can be filled in.
 */
const grown = list.filter((finding) => {
  const entry = acceptedByKey.get(`${finding.pkg}|${finding.kind}`)
  if (!entry) return false
  const moreRoutes = typeof entry.routes === 'number' && finding.routeCount > entry.routes
  const moreImporters =
    typeof entry.importers === 'number' && finding.importers.length > entry.importers
  return moreRoutes || moreImporters
})
const stale = acceptedEntries.filter(
  (entry) => !list.some((f) => f.pkg === entry.pkg && f.kind === entry.kind),
)

/**
 * The package-tree ratchet, held apart from the route one on purpose.
 *
 * A route gaining a heavy import and a core file importing a heavy package are different failures
 * with different fixes, so they are counted in separate sections: a rise in one must not be read as
 * a rise in the other. `packageImports` in the baseline carries a count and the sorted file list, and
 * the two have to describe the same set, or a hand edit would silently widen the acceptance.
 */
const packageGrown = packageScan.list.filter((finding) => {
  const entry = packageAccepted.get(finding.pkg)
  if (!entry || typeof entry.files !== 'number') return false
  return finding.files > entry.files
})
const packageFresh = packageScan.list.filter((finding) => !packageAccepted.has(finding.pkg))
const packageStale = [...packageAccepted.values()].filter(
  (entry) => !packageScan.list.some((finding) => finding.pkg === entry.pkg),
)
const packageMismatched = [...packageAccepted.values()].filter(
  (entry) =>
    Array.isArray(entry.importers) &&
    typeof entry.files === 'number' &&
    entry.importers.length !== entry.files,
)

const commit = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim()
  } catch {
    return null
  }
})()

const report = {
  version: 1,
  generatedAt: new Date().toISOString(),
  commit,
  pages: ENTRIES.filter((entry) => /\/page\.tsx$/.test(entry)).length,
  entries: ENTRIES.map(rel),
  findings: list,
  packageImports: {
    roots: packageScan.roots,
    scanned: packageScan.scanned,
    findings: packageScan.list,
  },
  counts: {
    direct: list.filter((f) => f.kind === 'direct').length,
    indirect: list.filter((f) => f.kind === 'indirect').length,
    packages: new Set(list.map((f) => f.pkg)).size,
  },
}

// An empty scan is a broken root or a broken walk, never a clean tree: it is the one result that must
// not be written down as a baseline, because an acceptance of zero on a gate that reads thousands of
// files is a rubber stamp. Checked before the artifact and the baseline are written.
if (packageScanEmpty) {
  console.log(
    `FAIL the package scan read no files. It walks ${packageScan.roots.length} root(s) under packages/*/src and found none, so the root or the walk is broken. Nothing was written.`,
  )
  process.exit(1)
}

if (artifactPath) {
  writeFileSync(artifactPath, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`wrote ${rel(artifactPath)}`)
}

if (writeBaseline) {
  const written = list.map((finding) => ({
    pkg: finding.pkg,
    kind: finding.kind,
    importedBy: finding.importedBy,
    routes: finding.routeCount,
    importers: finding.importers.length,
    why:
      acceptedEntries.find((entry) => entry.pkg === finding.pkg && entry.kind === finding.kind)
        ?.why ?? 'accepted on the day the check landed; replace with a reason and a plan',
  }))
  writeFileSync(
    BASELINE,
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        accepted: written,
        packageImports: {
          generatedAt: new Date().toISOString(),
          note: "Heavy packages imported from a package tree, reachability-free: the route walk above only reads the package files a page reaches, so a core module nothing imports yet is invisible to it. Written by --write-baseline; each entry's importer list must equal its count.",
          accepted: packageScan.list.map((finding) => ({
            pkg: finding.pkg,
            files: finding.files,
            importers: finding.importers,
            why:
              packageAccepted.get(finding.pkg)?.why ??
              'accepted on the day the package-tree scan landed; replace with a reason and a plan',
          })),
        },
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    ROUTE_SETS,
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        note: 'The accepted route set behind each entry in scripts/perf-eager-baseline.json. A grown finding diffs against it so the check can name the routes that joined and left. Written by --write-baseline; its lists must equal the baseline counts.',
        routes: Object.fromEntries(
          list.map((finding) => [`${finding.pkg}|${finding.kind}`, finding.routes]),
        ),
      },
      null,
      2,
    )}\n`,
  )
  console.log(
    `wrote ${rel(ROUTE_SETS)} with the accepted route set of ${written.length} finding(s)`,
  )
  console.log(`wrote ${rel(BASELINE)} with ${written.length} accepted finding(s)`)
}

/**
 * Route prefetch. A `<Link>` inside a list renders once per row, and Next prefetches a link that
 * comes into view, so a catalog of forty cards asks for forty routes before the visitor picks one.
 * The fix is not "no prefetch": it is scoped prefetch, on the few links a visitor is likely to take
 * next, and `prefetch={false}` on the row links of a long list.
 *
 * This section reports rather than fails, and the window it looks through (220 characters before a
 * Link for the nearest `.map(`) is a heuristic: it is close enough to name the screens worth a look
 * and not precise enough to be a gate. A prefetch is a judgement about a screen, not a rule a
 * script can make: a five-row list of the user's own decks is fine either way, and a two-row list of
 * exam dates is not worth the prop. What the count is for is the reviewer: it says how much of the
 * app still lets a list decide on its own.
 */
function listLinks() {
  const offenders = []
  let inList = 0
  let marked = 0
  for (const [file, source] of SOURCE) {
    const positions = []
    const re = /<Link\b/g
    let m
    while ((m = re.exec(source))) positions.push(m.index)
    if (positions.length === 0) continue
    let count = 0
    for (const pos of positions) {
      const before = source.slice(Math.max(0, pos - 220), pos)
      if (!/\.map\(/.test(before)) continue
      inList += 1
      const after = source.slice(pos, pos + 400)
      if (/\bprefetch\s*=/.test(after)) marked += 1
      else count += 1
    }
    if (count > 0) offenders.push({ file: rel(file), count })
  }
  offenders.sort((a, b) => b.count - a.count)
  return { inList, marked, offenders }
}

const prefetch = listLinks()

const lines = []
lines.push(`eager heavy packages: ${report.pages} pages scanned, ${report.entries.length} entries`)
lines.push(
  `  ${report.counts.direct} direct, ${report.counts.indirect} through a barrel, ${report.counts.packages} distinct packages`,
)
for (const finding of list) {
  const mark = accepted.has(`${finding.pkg}|${finding.kind}`) ? '·' : '!'
  lines.push(
    `  ${mark} ${finding.pkg} (${finding.kind}, ${finding.routeCount} route${finding.routeCount === 1 ? '' : 's'}, ${finding.importers.length} importer${finding.importers.length === 1 ? '' : 's'}) via ${finding.importedBy}`,
  )
  if (finding.kind === 'direct') lines.push(`      ${finding.via.join(' -> ')}`)
}
if (stale.length) {
  lines.push(
    `  ${stale.length} baseline entr${stale.length === 1 ? 'y is' : 'ies are'} no longer found; drop them with --write-baseline`,
  )
}
if (grown.length) {
  lines.push('')
  for (const finding of grown) {
    const key = `${finding.pkg}|${finding.kind}`
    const entry = acceptedByKey.get(key)
    lines.push(
      `FAIL ${finding.pkg} (${finding.kind}) grew past its accepted reach: ${finding.routeCount} route(s), ${finding.importers.length} importer(s), accepted at ${entry.routes ?? '?'} and ${entry.importers ?? '?'}.`,
    )
    const recorded = routeSets[key]
    if (!Array.isArray(recorded)) {
      lines.push(
        `      which routes: no accepted route list is recorded for ${key} in scripts/perf-eager-routes.json, so this run can only give the count. --write-baseline records the lists (and accepts today's numbers, so do not run it on a branch that has this finding).`,
      )
      continue
    }
    const joined = finding.routes.filter((route) => !recorded.includes(route))
    const left = recorded.filter((route) => !finding.routes.includes(route))
    if (joined.length) lines.push(`      joined: ${joined.join(', ')}`)
    if (left.length) lines.push(`      left: ${left.join(', ')}`)
    if (!joined.length && !left.length)
      lines.push(
        '      the route set is identical to the accepted one, so the count rose somewhere this diff cannot see - read the importer list',
      )
  }
}

// The lists and the counts must describe the same set: a list longer or shorter than the count it
// sits beside is a hand edit, and diffing against it would name the wrong routes.
let mismatchedSets = 0
for (const entry of acceptedEntries) {
  const key = `${entry.pkg}|${entry.kind}`
  const recorded = routeSets[key]
  if (!Array.isArray(recorded) || typeof entry.routes !== 'number') continue
  if (recorded.length !== entry.routes) {
    mismatchedSets += 1
    lines.push('')
    lines.push(
      `FAIL scripts/perf-eager-routes.json records ${recorded.length} route(s) for ${key}; the baseline accepts ${entry.routes}. The list and the count must describe the same set, so nothing was diffed against it.`,
    )
  }
}
if (fresh.length) {
  lines.push('')
  lines.push(
    `FAIL ${fresh.length} finding(s) are not in the baseline. Move the import behind next/dynamic or an import(), or accept it with a reason in scripts/perf-eager-baseline.json.`,
  )
} else if (list.length === 0) {
  lines.push('ok: no heavy package reaches a route eagerly')
}

lines.push('')
lines.push(
  `package tree: ${packageScan.scanned} file(s) under ${packageScan.roots.length} packages/*/src root(s), no route needed`,
)
for (const finding of packageScan.list) {
  const entry = packageAccepted.get(finding.pkg)
  const acceptedAt = entry && typeof entry.files === 'number' ? `, accepted at ${entry.files}` : ''
  lines.push(
    `  ${entry ? '·' : '!'} ${finding.pkg}: ${finding.files} file(s) import it statically${acceptedAt}`,
  )
}
if (packageScan.list.length === 0)
  lines.push('  ok: no heavy package is imported from a package tree')
for (const finding of packageGrown) {
  const entry = packageAccepted.get(finding.pkg)
  lines.push('')
  lines.push(
    `FAIL ${finding.pkg} grew past its accepted package-tree reach: ${finding.files} file(s), accepted at ${entry.files}.`,
  )
  const recorded = Array.isArray(entry.importers) ? entry.importers : []
  const joined = finding.importers.filter((file) => !recorded.includes(file))
  const left = recorded.filter((file) => !finding.importers.includes(file))
  if (joined.length) lines.push(`      joined: ${joined.join(', ')}`)
  if (left.length) lines.push(`      left: ${left.join(', ')}`)
  if (!joined.length && !left.length)
    lines.push(
      '      the file set is identical to the accepted one, so the count rose somewhere this diff cannot see',
    )
}
if (packageFresh.length) {
  lines.push('')
  lines.push(
    `FAIL ${packageFresh.length} package(s) are imported from a package tree and not in the baseline: ${packageFresh.map((finding) => finding.pkg).join(', ')}. Accept it with a reason in scripts/perf-eager-baseline.json, or move the import behind an import().`,
  )
}
for (const entry of packageMismatched) {
  lines.push('')
  lines.push(
    `FAIL scripts/perf-eager-baseline.json records ${entry.importers.length} importer(s) for ${entry.pkg} in packageImports; its count is ${entry.files}. The list and the count must describe the same set, so nothing was diffed against it.`,
  )
}
if (packageStale.length) {
  lines.push(
    `  ${packageStale.length} packageImports entr${packageStale.length === 1 ? 'y is' : 'ies are'} no longer found; drop them with --write-baseline`,
  )
}

lines.push('')
lines.push(
  `route prefetch (informational - this section reports and never fails the check): ${prefetch.inList} link(s) rendered inside a list, ${prefetch.marked} with an explicit prefetch`,
)
for (const item of prefetch.offenders.slice(0, 8)) {
  lines.push(`  · ${item.file}: ${item.count} row link(s) let the default decide`)
}
if (prefetch.offenders.length > 8) {
  lines.push(`  · and ${prefetch.offenders.length - 8} more file(s)`)
}
if (prefetch.offenders.length === 0) {
  lines.push('  ok: every link rendered inside a list sets prefetch explicitly')
} else {
  lines.push(
    '  no budget is defined for prefetch, so fixing these does not turn this check green: the eager findings above are what fail it.',
  )
}

console.log(lines.join('\n'))

if (
  strict &&
  (fresh.length ||
    grown.length ||
    mismatchedSets ||
    packageFresh.length ||
    packageGrown.length ||
    packageMismatched.length)
)
  process.exit(1)
