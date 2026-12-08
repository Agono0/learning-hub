#!/usr/bin/env node
/**
 * The lane-import gate: a file that paints a lane's keys has to register that lane.
 *
 * `scripts/check-surface-lanes.mjs` asks whether a *surface* names the lanes its files call, and
 * `scripts/check-lane-registrations.mjs` asks whether the tags a `registerLaneCatalogs` call passes
 * exist. Neither asks the question this one does: does the file that reads a key actually carry the
 * lane that key lives in? A surface can name a lane in its manifest and still render a component
 * that never imports anything, and the manifest is not what the renderer reads - the module graph is.
 *
 * That gap was live. `CollaborativeScriptsStudio`, `ConstellationStudio` and `CognitiveLoadStudio`
 * each painted `l10c-studios` keys and imported nothing that registered that lane; the first two
 * imported nothing at all. They rendered English because some other module in the route happened to
 * register the lane, and they would have rendered dotted key names on a route where nothing did. No
 * gate failed, because no gate looked at the imports.
 *
 * What counts as registering a lane, from a file:
 *   import '@/ui/lane-catalogs/<lane>'                    the one-lane module
 *   import '@/ui/lane-catalogs/subsets/<surface>--<lane>'  that surface's subset for the lane
 *   import './<x>-lane-catalogs'                          a surface catalogs module
 *
 * The third form registers whatever its `registerLaneCatalogs({...})` call names, so it is read
 * rather than assumed. A file also inherits coverage from a module it imports (one level of local
 * imports, followed to a depth of three), because a route page that imports its surface's catalogs
 * module is the documented pattern and its own `t()` calls are covered by it.
 *
 * Findings are a ratchet, the way `check-surface-lanes.mjs` does it: `file|lane` entries live in
 * `scripts/lane-import-baseline.json`, a run fails only on an entry that is not recorded, and a run
 * that finds recorded entries gone says so so the ratchet gets lowered.
 *
 * Usage: node scripts/check-lane-imports.mjs [--write-baseline] [--json]
 * Exit 2 is "could not run": a tree with no source files scanned is a broken run, not a clean tree.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = process.env.LH_GATE_ROOT
  ? resolve(process.env.LH_GATE_ROOT)
  : dirname(dirname(fileURLToPath(import.meta.url)))
const LANES = 'packages/core/src/i18n/catalogs/lanes'
// Components only. A route page is covered by the surface catalogs module it imports or by the
// app-level registration in `app/layout.tsx`; what this gate governs is the component that paints a
// lane and carries nothing - the shape all three defects had.
const ROOTS = ['apps/web/src']
// The eager lanes the shell always paints, so a component never has to import them.
const EAGER = new Set(['a16-nav', 'a15-route-titles', 'a15-announce'])
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  'build',
  '.git',
  'coverage',
  '.render-preview',
])
const BASELINE = join(ROOT, 'scripts/lane-import-baseline.json')
const SOURCE = /\.(tsx?|mts)$/

/** Every source file under the scan roots, minus tests. */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (SOURCE.test(entry) && !/\.test\./.test(entry)) out.push(full)
  }
  return out
}

/** key -> lane, read from the lane modules' own `'key': 'value'` lines. */
function laneIndex() {
  const index = new Map()
  const dir = join(ROOT, LANES)
  if (!existsSync(dir)) return index
  for (const entry of readdirSync(dir)) {
    if (!entry.endsWith('.ts') || entry.endsWith('.ar.ts') || entry.endsWith('.d.ts')) continue
    const lane = entry.slice(0, -3)
    const text = readFileSync(join(dir, entry), 'utf8')
    for (const match of text.matchAll(/^\s*'([^']+)':/gm)) index.set(match[1], lane)
  }
  return index
}

/** Source with comments blanked, so a `t('k')` in a comment is not a call. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
}

const LITERAL_CALL = /(?<![\w$])(?:t\.t|translator\.t|tr|t)\(\s*(['"])([^'"\n]+)\1/g

/** The catalog keys a file names literally. */
function literalKeys(source) {
  const keys = []
  for (const match of stripComments(source).matchAll(LITERAL_CALL)) keys.push(match[2])
  return keys
}

const IMPORT = /import\s+(?:[^'"]*from\s+)?['"]([^'"]+)['"]/g

/** Module specifiers a file imports. */
function imports(source) {
  return [...stripComments(source).matchAll(IMPORT)].map((m) => m[1])
}

/** The lane tags a `registerLaneCatalogs({...})` call in this file names. */
function registeredTags(source) {
  const tags = []
  const call = stripComments(source).match(/registerLaneCatalogs\(\{([\s\S]*?)\}\)/)
  if (!call) return tags
  for (const match of call[1].matchAll(/'([^']+)'\s*:/g)) tags.push(match[1])
  return tags
}

/** Lanes a module specifier registers on its own, when the specifier names a lane module. */
function lanesFromSpecifier(spec) {
  const subset = spec.match(/\/lane-catalogs\/subsets\/[^'"]*?--([^'"/]+)$/)
  if (subset) return [subset[1]]
  const one = spec.match(/\/lane-catalogs\/([^'"/]+)$/)
  if (one && one[1] !== 'subsets' && one[1] !== 'index') return [one[1]]
  return []
}

/** Resolve a local specifier to a file, or null. Only relative and `@/` paths are followed. */
function resolveLocal(from, spec) {
  const base = spec.startsWith('@/')
    ? join(ROOT, 'apps/web/src', spec.slice(2))
    : spec.startsWith('.')
      ? resolve(dirname(from), spec)
      : null
  if (!base) return null
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** Lanes this file registers, following local imports three levels deep. */
function coverageOf(file, seen = new Set(), depth = 0) {
  if (seen.has(file) || depth > 3) return new Set()
  seen.add(file)
  const source = readFileSync(file, 'utf8')
  const lanes = new Set(registeredTags(source))
  for (const spec of imports(source)) {
    for (const lane of lanesFromSpecifier(spec)) lanes.add(lane)
    const target = resolveLocal(file, spec)
    if (target) for (const lane of coverageOf(target, seen, depth + 1)) lanes.add(lane)
  }
  return lanes
}

function main() {
  const write = process.argv.includes('--write-baseline')
  const asJson = process.argv.includes('--json')
  const index = laneIndex()
  if (index.size === 0) {
    console.error(`${LANES} has no keys; nothing was compared`)
    process.exit(2)
  }
  const files = ROOTS.flatMap((root) => walk(join(ROOT, root)))
  if (files.length === 0) {
    console.error(`no source files under ${ROOTS.join(', ')}; nothing was compared`)
    process.exit(2)
  }

  const findings = []
  for (const file of files) {
    const keys = literalKeys(readFileSync(file, 'utf8'))
    const lanes = new Set(keys.map((key) => index.get(key)).filter(Boolean))
    if (lanes.size === 0) continue
    const covered = coverageOf(file)
    for (const lane of [...lanes].sort()) {
      if (EAGER.has(lane) || covered.has(lane)) continue
      findings.push({ file: relative(ROOT, file), lane })
    }
  }
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.lane.localeCompare(b.lane))

  const recorded = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : []
  const recordedSet = new Set(recorded.map((entry) => `${entry.file}|${entry.lane}`))
  const current = findings.map((entry) => ({ file: entry.file, lane: entry.lane }))

  if (write) {
    mkdirSync(dirname(BASELINE), { recursive: true })
    writeFileSync(BASELINE, `${JSON.stringify(current, null, 2)}\n`)
    console.log(
      `lane imports: baseline written, ${current.length} entr${current.length === 1 ? 'y' : 'ies'}`,
    )
    return
  }

  const added = current.filter((entry) => !recordedSet.has(`${entry.file}|${entry.lane}`))
  const fixed = recorded.filter(
    (entry) => !current.some((c) => c.file === entry.file && c.lane === entry.lane),
  )

  if (asJson) {
    console.log(JSON.stringify({ added, fixed, total: current.length }, null, 2))
  } else {
    for (const entry of added) {
      console.log(
        `  unimported ${entry.file} paints lane ${entry.lane} and registers nothing for it`,
      )
    }
    for (const entry of fixed) {
      console.log(
        `  fixed ${entry.file} no longer paints ${entry.lane} without registering it - lower the baseline`,
      )
    }
  }
  if (added.length > 0) process.exit(1)
  console.log(`lane imports ok: ${current.length} recorded, ${fixed.length} ready to drop`)
}

main()
