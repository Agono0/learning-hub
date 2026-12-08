#!/usr/bin/env node
/**
 * UI lane reach: a surface that renders an `@/ui` component pays for the lanes that component
 * registers itself.
 *
 * `check-surface-lanes.mjs` asks whether a surface names the lanes its own files call.
 * `check-lane-imports.mjs` asks whether the file that paints a key carries a registrar. Neither asks
 * the question this one does: which lanes reach a surface only because a shared `@/ui` component
 * imported a catalog module of its own accord.
 *
 * That is the leak. Registration is a module-scope side effect (`apps/web/src/ui/lane-catalogs/*.ts`
 * and the generated `subsets/*`), and fifty-one files under `apps/web/src/ui` import one, so any
 * route that imports the barrel carries every lane those components name, whether or not the surface
 * asked for it. On /study-session/timer that is 202,635 B of catalog modules on a route that
 * registers no lane of its own.
 *
 * The rule: for each surface, the lanes painted by the `@/ui` components its subtree imports must be
 * lanes the surface itself loads, from its manifest or from a registrar its own files carry. A gap
 * here is a lane a surface is getting by accident, and the fix is to name it in the manifest and
 * drop the component's own import.
 *
 * Findings are a ratchet, like `check-surface-lanes.mjs`: `surface|lane` entries live in
 * `scripts/ui-lane-reach-baseline.json`, a run fails only on an entry that is not recorded, and a
 * run that finds recorded entries gone says so, so the ratchet gets lowered.
 *
 * Usage: node scripts/check-ui-lane-reach.mjs [--write-baseline] [--json]
 * Exit 2 is "could not run": a tree with no surfaces or no catalogs is a broken run, not a clean one.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : dirname(HERE)
const WEB = join(ROOT, 'apps/web')
const BASELINE = join(HERE, 'ui-lane-reach-baseline.json')
const EAGER = ['a16-nav', 'a15-route-titles', 'a15-announce']
const EXT = /\.(ts|tsx)$/
const SKIP = new Set(['node_modules', '.next', 'dist', 'out', 'coverage', 'tests', '__tests__', 'fixtures'])

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else if (EXT.test(entry.name)) out.push(path)
  }
  return out
}

const files = walk(WEB)
if (!files.length) {
  console.error('check:ui-lane-reach could not run: no source files under apps/web')
  process.exit(2)
}

/** key -> lanes, read from the generated subsets and the whole-lane registrars. */
const keyLanes = new Map()
function indexCatalog(file, lane) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/^\s*"([^"]+)"\s*:/gm)) {
    const lanes = keyLanes.get(match[1]) ?? new Set()
    lanes.add(lane)
    keyLanes.set(match[1], lanes)
  }
}
for (const file of files) {
  const name = basename(file)
  if (!file.includes('/lane-catalogs/')) continue
  const lane = /--([a-z0-9-]+)\.ts$/.exec(name)?.[1] ?? /^([a-z0-9-]+)\.ts$/.exec(name)?.[1]
  if (lane) indexCatalog(file, lane)
}
if (!keyLanes.size) {
  console.error('check:ui-lane-reach could not run: no catalog keys indexed under lane-catalogs')
  process.exit(2)
}

const KEY = /\bt\(\s*['"]([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+)['"]/g
const UI_IMPORT = /from\s+['"]@\/ui\/([^'"]+)['"]/g
const LANE_MODULE = /lane-catalogs\/(?:subsets\/)?([a-z0-9-]+)/g
// A registrar lists its lanes as an object literal, and the first version of this read only the
// first key of it: a surface that registered a lane third was invisible, so the gap it closed
// stayed in the findings and the entry stayed in the baseline. Read every key in the block.
const REGISTER_BLOCK = /registerLaneCatalogs\s*\(\s*\{([\s\S]*?)\}\s*\)/g
const REGISTERED_KEY = /['"]([a-z0-9-]+)['"]\s*:/g

/** Surfaces: a directory holding a `*-lanes.ts` manifest, owning its subtree down to the next one. */
const surfaces = new Map()
for (const file of files) {
  if (!/-lanes\.ts$/.test(basename(file))) continue
  const lanes = [...readFileSync(file, 'utf8').matchAll(/['"]([a-z0-9-]+)['"]/g)].map((m) => m[1])
  surfaces.set(dirname(file), new Set(lanes))
}
if (!surfaces.size) {
  console.error('check:ui-lane-reach could not run: no *-lanes.ts manifest found')
  process.exit(2)
}

function owner(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (surfaces.has(dir)) return dir
    if (dir === dirname(dir)) return undefined
  }
}

function resolveUi(spec) {
  const base = join(WEB, 'src/ui', spec)
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate
  }
  return undefined
}

const findings = new Map()
for (const [surface, manifestLanes] of surfaces) {
  const own = new Set(manifestLanes)
  const uiFiles = new Set()
  for (const file of files) {
    if (owner(file) !== surface || /-lanes\.ts$/.test(basename(file))) continue
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(LANE_MODULE)) own.add(match[1])
    for (const block of text.matchAll(REGISTER_BLOCK))
      for (const key of block[1].matchAll(REGISTERED_KEY)) own.add(key[1])
    for (const match of text.matchAll(UI_IMPORT)) {
      const target = resolveUi(match[1])
      if (target) uiFiles.add(target)
    }
  }
  const reached = new Map()
  for (const file of uiFiles) {
    for (const match of readFileSync(file, 'utf8').matchAll(KEY)) {
      for (const lane of keyLanes.get(match[1]) ?? []) {
        if (own.has(lane) || EAGER.includes(lane)) continue
        const via = reached.get(lane) ?? new Set()
        via.add(relative(ROOT, file))
        reached.set(lane, via)
      }
    }
  }
  for (const [lane, via] of reached) {
    findings.set(`${relative(ROOT, surface)}|${lane}`, { surface: relative(ROOT, surface), lane, via: [...via].sort() })
  }
}

const sorted = [...findings.keys()].sort()
if (process.argv.includes('--write-baseline')) {
  writeFileSync(
    BASELINE,
    `${JSON.stringify(
      {
        note: 'Lanes a surface only gets because an @/ui component its subtree renders registers them itself. One-way ratchet: entries may only be removed. `node scripts/check-ui-lane-reach.mjs --write-baseline` records the current set; a run fails only on an entry that is not here. Removing an entry means the surface names the lane in its manifest and the component no longer imports the catalog.',
        occurrences: sorted.length,
        entries: sorted,
      },
      null,
      2,
    )}\n`,
  )
  console.log(`ui lane reach: baseline written - ${sorted.length} surface/lane gap(s) across ${surfaces.size} surface(s)`)
  process.exit(0)
}

let known = new Set()
try {
  known = new Set(JSON.parse(readFileSync(BASELINE, 'utf8')).entries ?? [])
} catch {
  console.error('check:ui-lane-reach could not run: scripts/ui-lane-reach-baseline.json is missing; run with --write-baseline')
  process.exit(2)
}
const fresh = sorted.filter((entry) => !known.has(entry))
const stale = [...known].filter((entry) => !findings.has(entry)).sort()
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ occurrences: sorted.length, fresh, stale, entries: sorted }, null, 2))
} else {
  for (const entry of fresh) {
    const finding = findings.get(entry)
    console.log(`  ${entry}: painted by ${finding.via.join(', ')}`)
  }
  for (const entry of stale) console.log(`  STALE ${entry}: the surface now loads this lane; remove it from the baseline`)
}
console.log(`ui lane reach: ${sorted.length} gap(s), ${fresh.length} new, ${stale.length} stale, across ${surfaces.size} surface(s)`)
process.exit(fresh.length || stale.length ? 1 : 0)
