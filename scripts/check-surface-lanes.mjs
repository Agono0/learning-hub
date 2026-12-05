/**
 * Surface lane gate: a surface may only ask for keys its lane manifest loads.
 *
 * A route carries the English lanes it renders (`ensureLanes`, catalogs/registry.ts). A key outside
 * those lanes and outside the eager core renders as the key itself, in English as well as Arabic,
 * because the fallback chain ends at the key. `check:i18n` cannot see it: the key exists in a lane,
 * just not in one this surface loads.
 *
 * A surface is a directory holding a manifest, a file named `*-lanes.ts` that exports a string
 * array of lane names (`export const READING_LANES = ['l6-reading', 'l6u-lists'] as const`). The
 * check covers every source file under that directory, down to the next manifest, which owns its own
 * subtree. It fails when
 *   - a manifest names a lane that has no catalog file,
 *   - a manifest lists an eager lane, which is always loaded and only costs a line, or
 *   - a file calls `t('k')` with a key that is in none of: the manifest's lanes, the eager lanes,
 *     the legacy catalog.
 * Keys no lane defines at all are `check-i18n-keys-used.mjs`'s business, so they are skipped here.
 *
 * The key pattern matches camelCase segments (`audioPacks.title`, `s4.el.platformServer.title`).
 * It did not until 2026-12-05: every segment had to be lowercase, so a surface whose words are
 * camelCase keys was never checked at all, and `/diagnostics/platform-server` shipped 87 of them as
 * text in the prerendered HTML while this gate reported 0 problems. Widening it took the scanned
 * lane key uses from 10099 to 14846, which is the size of that blind spot.
 *
 * A widening cannot be a flag day, so violations are a ratchet. Every violation is recorded one by
 * one in `surface-lane-baseline.json` as `kind|file|key` (`uncovered`: the surface's manifest does
 * not name the key's lane; `orphan`: no directory above the file holds a manifest), and a run fails
 * only on an entry that is not in that file. `--write-baseline` records the current set; it keeps
 * the sections it does not own, because the manifest test writes `literalOnlyLanes` there. A run
 * that finds baselined entries gone says so, so the ratchet gets lowered rather than forgotten.
 *
 * Usage: node scripts/check-surface-lanes.mjs [--root=<dir>] [--list] [--write-baseline] [--map[=<file>]] [--check-map=<file>]
 *   (run through tsx: npm run check:surface-lanes)
 *
 * --map writes the per-file lane map: for every file under a manifest, the lanes that file paints
 * and whether that set was derived or assigned. It exists because a codemod cannot split a
 * module-level lane registration into per-component ones without knowing, per file, which lanes that
 * file paints, and 116 of the 167 files under `apps/web/src/components` call `t()` with an argument
 * that is not a string literal, so their lane set cannot be read from their source at all.
 *
 *   derived   every `t('k')` key the file names resolves to a lane in its manifest, and the file has
 *             no dynamic call, so the set is exactly what it paints.
 *   dynamic   the file calls `t(` with a template literal or a variable, so it can paint any key in
 *             its surface's manifest; it is given every lane the manifest names, the same answer the
 *             hand-written `Toggle.tsx` exception gives for `t(toggleStateKey(checked))`, derived
 *             instead of remembered.
 *
 * --check-map reads a map back and fails when the tree has drifted from it: a file the map does not
 * name, a file marked `derived` that has since gained a dynamic call, a file whose lanes no longer
 * cover a literal key it names, or a lane outside the file's own manifest. That is what makes the map
 * safe to drive a codemod with: the codemod's input cannot silently rot.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LEGACY_EN } from '../packages/core/src/i18n/catalogs/en.ts'
import { EAGER_LANE_TAGS } from '../packages/core/src/i18n/catalogs/registry.ts'
import { LANE_FILES } from '../packages/core/src/i18n/catalogs/lanes/files.ts'
import { execFileSync } from 'node:child_process'

const args = process.argv.slice(2)
const rootArg = args.find((a) => a.startsWith('--root='))
const ROOTS = rootArg ? [rootArg.slice('--root='.length)] : ['apps']
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  '.render-preview',
  'coverage',
  '.turbo',
])
const EXT = /\.(ts|tsx|js|jsx|mjs)$/
const MANIFEST = /-lanes\.ts$/
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
const CALLS = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
/**
 * A message call whose first argument is not a string literal: `t(\`k.${x}\`)`, `t(key)`, `tr(name)`,
 * `t?.(x)`. A file with one of these can paint a key no static read can name, so its lane set is not
 * derivable and the map hands it every lane its manifest names.
 */
const DYNAMIC = [/\bt\s*\??\.?\s*\(\s*(?!['"])/g, /\btr\s*\(\s*(?!['"])/g]

function* walk(dir) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return
  }
  for (const name of entries) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (path.endsWith(join('render-preview', 'sweep', 'gen'))) continue
    const stat = statSync(path, { throwIfNoEntry: false })
    if (!stat) continue
    if (stat.isDirectory()) yield* walk(path)
    else if (EXT.test(name)) yield path
  }
}

/**
 * Ignored paths are not source.
 *
 * The walk below is a filesystem walk, so a harness that writes a bundle into `render-preview`
 * gets read as a call site. One generated bundle once produced 189 violations against a patch that
 * added no `t()` call at all, and a gate that can be red for a reason nobody can act on stops being
 * read. Filtering through git asks the question the gate actually cares about: could this file be
 * in a commit?
 */
function dropIgnored(paths) {
  try {
    const out = execFileSync('git', ['check-ignore', '--stdin'], {
      input: paths.join('\n'),
      encoding: 'utf8',
    })
    const ignored = new Set(out.split('\n').filter(Boolean))
    return paths.filter((path) => !ignored.has(path))
  } catch (error) {
    // Exit 1 is git saying "none of these are ignored", which is the common case and not a failure.
    if (error?.status === 1) return paths
    console.warn(`warn: could not ask git which paths are ignored (${error?.message ?? error})`)
    return paths
  }
}

const files = dropIgnored(ROOTS.flatMap((r) => [...walk(r)]))
const problems = []
/** What `--check-map` finds. Kept apart from `problems`, which this gate has never failed a run on. */
const mapProblems = []

// Manifests: directory -> { file, lanes }.
const surfaces = new Map()
for (const file of files) {
  if (!MANIFEST.test(basename(file))) continue
  const text = readFileSync(file, 'utf8')
  const m = /export\s+const\s+\w+\s*(?::[^=]+)?=\s*\[([^\]]*)\]/.exec(text)
  if (!m) continue
  const lanes = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1])
  surfaces.set(dirname(file), { file, lanes })
  for (const lane of lanes) {
    if (!LANE_FILES[lane])
      problems.push(`${relative('.', file)}: lane "${lane}" has no catalog file`)
    else if (EAGER_LANE_TAGS.includes(lane))
      problems.push(`${relative('.', file)}: lane "${lane}" is eager, drop it from the manifest`)
  }
}

const allLaneKeys = new Set(Object.values(LANE_FILES).flatMap((l) => Object.keys(l.en)))
const legacy = new Set(Object.keys(LEGACY_EN))
const eager = new Set(EAGER_LANE_TAGS.flatMap((t) => Object.keys(LANE_FILES[t]?.en ?? {})))

/** The nearest manifest directory at or above a file, so a nested manifest owns its subtree. */
function owner(file) {
  for (let d = dirname(file); ; d = dirname(d)) {
    if (surfaces.has(d)) return d
    if (d === dirname(d) || d === '.') return undefined
  }
}

let checked = 0
/** Per file: the lanes its literal keys resolve to, and whether it also calls t() dynamically. */
const perFile = new Map()
const HERE = dirname(fileURLToPath(import.meta.url))
const BASELINE_PATH = resolve(HERE, 'surface-lane-baseline.json')

/** Violations as stable keys, so the baseline can name them one by one and a count cannot hide a swap. */
const violations = new Map()
const add = (kind, file, key, lane) => {
  violations.set(`${kind}|${relative('.', file)}|${key}`, { kind, file, key, lane })
}

for (const file of files) {
  const dir = owner(file)
  const text = readFileSync(file, 'utf8')
  if (!text.includes('t(')) continue
  // The map covers files under a manifest, and not the manifests themselves.
  const mapped = dir && !MANIFEST.test(basename(file))
  const literalLanes = new Set()
  let keys = 0
  for (const re of CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const key = m[1]
      if (!KEY.test(key) || !allLaneKeys.has(key)) continue
      checked++
      if (mapped) {
        keys++
        // Every lane a literal key lives in is a lane this file paints, whether or not the manifest
        // already names it; the map's whole job is to say which. Eager lanes cost a line and are
        // always loaded, so they are not registered per file.
        for (const lane of keyToLanes(key))
          if (!EAGER_LANE_TAGS.includes(lane)) literalLanes.add(lane)
      }
      if (!dir) {
        // A directory that paints a lane key and holds no manifest: nothing loads that lane for it.
        if (!eager.has(key) && !legacy.has(key)) add('orphan', file, key, keyToLanes(key).join(','))
        continue
      }
      const own = new Set(
        surfaces.get(dir).lanes.flatMap((l) => Object.keys(LANE_FILES[l]?.en ?? {})),
      )
      if (own.has(key) || eager.has(key) || legacy.has(key)) continue
      add('uncovered', file, key, keyToLanes(key).join(','))
    }
  }
  if (mapped) {
    const dynamic = DYNAMIC.some((re) => {
      re.lastIndex = 0
      return re.test(text)
    })
    perFile.set(file, { dir, keys, dynamic, lanes: [...literalLanes].sort() })
  }
}

function keyToLanes(key) {
  return Object.entries(LANE_FILES)
    .filter(([, l]) => key in l.en)
    .map(([n]) => n)
}

const sorted = [...violations.keys()].sort()
const writeBaseline = process.argv.includes('--write-baseline')

if (writeBaseline) {
  // Keep every section this script does not own: `literalOnlyLanes` is written by the manifest test,
  // which is the only place that scans literal mentions as well as `t()` calls.
  let existing = {}
  try {
    existing = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
  } catch {
    existing = {}
  }
  writeFileSync(
    BASELINE_PATH,
    `${JSON.stringify(
      {
        ...existing,
        note: 'Lane keys a surface paints without its manifest naming the lane, plus lane keys painted in a directory that holds no manifest at all. One-way ratchet: entries may only be removed. `node scripts/check-surface-lanes.mjs --write-baseline` records the current set; a run fails only on an entry that is not here. Remove the entries a fix earns and delete the file when it reaches zero.',
        occurrences: sorted.length,
        entries: sorted,
      },
      null,
      2,
    )}\n`,
  )
  console.log(
    `surface lanes: baseline written - ${sorted.length} violation(s) across ${surfaces.size} manifest(s), ${checked} lane key use(s) checked`,
  )
  process.exit(0)
}

let baseline = null
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
} catch {
  baseline = null
}
const known = new Set(baseline?.entries ?? [])
const fresh = sorted.filter((entry) => !known.has(entry))
const stale = [...known].filter((entry) => !violations.has(entry)).sort()

/**
 * The map a codemod consumes. A `dynamic` file gets every lane its manifest names, because its keys
 * cannot be read from its source; a `derived` file gets exactly the lanes its literal keys resolve
 * to, and a file that names no lane key at all gets none, which is the codemod's signal to drop the
 * registration from that file rather than shrink it.
 */
function buildMap() {
  const byDir = {}
  for (const [dir, surface] of surfaces) {
    byDir[relative('.', dir)] = { manifest: relative('.', surface.file), lanes: [...surface.lanes] }
  }
  const out = {}
  for (const [file, info] of perFile) {
    const manifestLanes = surfaces.get(info.dir).lanes
    out[relative('.', file)] = {
      lanes: info.dynamic ? [...manifestLanes] : info.lanes,
      dynamic: info.dynamic,
      source: info.dynamic ? 'dynamic' : 'derived',
      keys: info.keys,
      surface: relative('.', info.dir),
    }
  }
  return {
    generatedBy: 'scripts/check-surface-lanes.mjs --map',
    note: 'Per-file lane map for splitting module-level lane registrations. dynamic means the lane set was assigned from the manifest, not derived: the file calls t() with a non-literal argument and may paint any key the manifest names.',
    surfaces: byDir,
    files: out,
  }
}

/** Reads a map back and fails when the tree has drifted from it. */
function checkMap(mapPath) {
  const map = JSON.parse(readFileSync(mapPath, 'utf8'))
  const declared = map.files ?? {}
  for (const [file, info] of perFile) {
    const key = relative('.', file)
    const entry = declared[key]
    if (!entry) {
      mapProblems.push(`${key}: not in ${mapPath}; regenerate the map`)
      continue
    }
    if (entry.source === 'derived' && info.dynamic) {
      mapProblems.push(
        `${key}: the map says derived, but the file now calls t() with a non-literal argument; regenerate the map so it gets its manifest's lanes`,
      )
      continue
    }
    const declaredLanes = new Set(entry.lanes ?? [])
    for (const lane of info.lanes) {
      if (!declaredLanes.has(lane))
        mapProblems.push(`${key}: paints lane ${lane}, the map does not name it`)
    }
    const manifestLanes = new Set(surfaces.get(info.dir).lanes)
    for (const lane of declaredLanes) {
      if (!manifestLanes.has(lane))
        mapProblems.push(`${key}: the map names lane ${lane}, outside its surface's manifest`)
    }
  }
  for (const key of Object.keys(declared)) {
    if (![...perFile.keys()].some((file) => relative('.', file) === key))
      mapProblems.push(`${key}: in ${mapPath} but not in the tree; regenerate the map`)
  }
}

const mapArg = args.find((a) => a === '--map' || a.startsWith('--map='))
const checkMapArg = args.find((a) => a.startsWith('--check-map='))
if (mapArg) {
  const target = mapArg.startsWith('--map=') ? mapArg.slice('--map='.length) : ''
  const json = `${JSON.stringify(buildMap(), null, 2)}\n`
  if (target) writeFileSync(target, json)
  else process.stdout.write(json)
  const files = [...perFile.values()]
  const dynamic = files.filter((f) => f.dynamic).length
  process.stderr.write(
    `surface lane map: ${perFile.size} file(s), ${dynamic} dynamic, ${perFile.size - dynamic} derived\n`,
  )
  process.exit(mapProblems.length === 0 && fresh.length === 0 ? 0 : 1)
}
if (checkMapArg) checkMap(checkMapArg.slice('--check-map='.length))

console.log(
  `surface lanes: ${surfaces.size} manifest(s), ${checked} lane key use(s) checked, ${sorted.length} violation(s) (${known.size} baselined, ${fresh.length} new)`,
)
for (const entry of fresh) {
  const v = violations.get(entry)
  console.log(
    v.kind === 'orphan'
      ? `  NEW ${v.file}: t('${v.key}') is in lane ${v.lane}, and no directory above it holds a *-lanes.ts`
      : `  NEW ${v.file}: t('${v.key}') is in lane ${v.lane}, and the surface's manifest does not name it`,
  )
}
if (stale.length > 0) {
  console.log(
    `surface lanes: ${stale.length} baselined violation(s) are gone - run with --write-baseline to lower the ratchet.`,
  )
}
for (const p of mapProblems) console.log(`  ${p}`)
process.exit(fresh.length === 0 && mapProblems.length === 0 ? 0 : 1)
