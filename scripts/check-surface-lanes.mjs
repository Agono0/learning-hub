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
 * Harness directories that ship no route are not scanned: see `scripts/surface-lane-exempt.mjs`.
 *
 * Usage: node scripts/check-surface-lanes.mjs [--root=<dir>] [--list] [--write-baseline] [--map[=<file>]] [--check-map=<file>]
 *   (run through tsx: npm run check:surface-lanes)
 *
 * --map writes the per-file lane map: for every file under a manifest, the lanes that file paints
 * and whether that set was derived or assigned. It exists because a codemod cannot split a
 * module-level lane registration into per-component ones without knowing, per file, which lanes that
 * file paints, and some files call `t()` with an argument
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
import { loadTs } from './lib/ts-module.mjs'

const { LEGACY_EN } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'check:surface-lanes',
  import.meta.url,
)
const { EAGER_LANE_TAGS } = await loadTs(
  '../packages/core/src/i18n/catalogs/registry.ts',
  'check:surface-lanes',
  import.meta.url,
)
const { LANE_FILES } = await loadTs(
  '../packages/core/src/i18n/catalogs/lanes/files.ts',
  'check:surface-lanes',
  import.meta.url,
)
import { LANE_LOADERS } from '../packages/core/src/i18n/catalogs/lanes/lane-loaders.mjs'
import { execFileSync } from 'node:child_process'
import { SURFACE_KEY as KEY, calledSurfaceKeys } from './lib/surface-lane-keys.mjs'
import { EXEMPT_ROOTS } from './surface-lane-exempt.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'
import { resolveSurfaceRegistrations } from './lib/surface-lane-registrations.mjs'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const args = process.argv.slice(2)
const rootArg = args.find((a) => a.startsWith('--root='))
const wantsMap = args.some(
  (arg) => arg === '--map' || arg.startsWith('--map=') || arg.startsWith('--check-map='),
)
const ROOTS = rootArg ? [rootArg.slice('--root='.length)] : ['apps']
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  '.render-preview',
  'coverage',
  '.turbo',
  // A test cannot render a page, so a key a test calls is not a key a surface paints. Flagging one
  // asked for a `*-lanes.ts` above `apps/web/tests`, which would be a manifest no surface reads
  // (#3341). Tests that assert catalog keys are the other checks' business.
  'tests',
  '__tests__',
])
const EXT = /\.(ts|tsx|js|jsx|mjs)$/
// A test file never ships to a user, so a key it asserts on cannot render as the key itself. It was
// scanned anyway, and 41 of the 48 new violations on main at 6bf81c30 were test files that read a
// lane's copy to assert on it, which no surface manifest can or should name.
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/
/**
 * Tests are not surfaces, and a whole test directory is test-only even when its files are not named
 * like tests (`tests/helpers/...`). The walk covers all of `apps`, so a `t('k')` inside an assertion
 * or a helper was read as a call site: on 2026-12-05 fifteen of the gate's entries were one test
 * file asserting a translation exists, and no route renders it. The manifest suite
 * (`apps/web/tests/surface-lane-manifests.test.ts`) already scans only `src/` and `app/`.
 */
const TEST_DIRS = new Set(['tests', '__tests__'])
const MANIFEST = /-lanes\.ts$/
/** Parse translation calls for the map without changing the existing gate's scan. */
function mapCalls(file, text) {
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const aliases = new Set(['t', 'tr'])
  const visit = (node, fn) => {
    fn(node)
    ts.forEachChild(node, (child) => visit(child, fn))
  }
  // Follow simple aliases transitively. Unknown/indirect use of a translator remains dynamic.
  let changed = true
  while (changed) {
    changed = false
    visit(tree, (node) => {
      if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.initializer &&
        ts.isIdentifier(node.initializer) &&
        aliases.has(node.initializer.text) &&
        !aliases.has(node.name.text)
      ) {
        aliases.add(node.name.text)
        changed = true
      }
    })
  }
  const keys = []
  let dynamic = false
  visit(tree, (node) => {
    if (!ts.isIdentifier(node) || !aliases.has(node.text)) return
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
      if (ts.isTypeNode(ancestor)) return
    }
    const parent = node.parent
    if (ts.isCallExpression(parent) && parent.expression === node) {
      const arg = parent.arguments[0]
      if (arg && ts.isStringLiteral(arg)) keys.push(arg.text)
      else dynamic = true
    } else if (ts.isVariableDeclaration(parent) && parent.initializer === node) {
      // Its alias is scanned above.
    } else if (
      (ts.isVariableDeclaration(parent) ||
        ts.isParameter(parent) ||
        ts.isFunctionDeclaration(parent) ||
        ts.isImportSpecifier(parent) ||
        ts.isBindingElement(parent)) &&
      parent.name === node
    ) {
      // Declaration, not a translation use.
    } else if (ts.isPropertyAccessExpression(parent) && parent.name === node) {
      dynamic = true
    } else {
      dynamic = true
    }
  })
  return { keys, dynamic }
}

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
    if (stat.isDirectory()) {
      if (TEST_DIRS.has(name)) continue
      yield* walk(path)
    } else if (EXT.test(name) && !TEST_FILE.test(name)) yield path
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
    // A filter this gate cannot apply changes the population it scans, so continuing would report on
    // a different tree than the one it names. Exit 2 is the repo's code for could not run.
    console.error(
      `could not check: git could not say which paths are ignored (${error?.message ?? error}), so the files this gate scans are not the files it would have scanned`,
    )
    process.exit(2)
  }
}

const isExempt = (path) =>
  EXEMPT_ROOTS.some((root) => {
    const rel = relative('.', path).split('\\').join('/')
    return rel === root || rel.startsWith(`${root}/`)
  })
const files = dropIgnored(ROOTS.flatMap((r) => [...walk(r)])).filter((path) => !isExempt(path))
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
    // A lane the manifest names but the loader table cannot fetch is a key that never resolves:
    // `ensureLanes` rejects with "unknown catalog lane" and the surface prints the key. The table
    // is generated from the lane files, so the two can disagree whenever one moves without the
    // other, and nothing asserted that they do not until this line.
    else if (!LANE_LOADERS[lane])
      problems.push(`${relative('.', file)}: lane "${lane}" has no entry in lanes/lane-loaders.mjs`)
  }
}

const allLaneKeys = new Set(Object.values(LANE_FILES).flatMap((l) => Object.keys(l.en)))
const legacy = new Set(Object.keys(LEGACY_EN))
const eager = new Set(EAGER_LANE_TAGS.flatMap((t) => Object.keys(LANE_FILES[t]?.en ?? {})))

/**
 * Retiring a baselined entry does not mean the call site was fixed. At 17e4abc6b2, 1084 entries
 * were reported gone: 405 stopped being scanned when the TEST_FILE exclusion landed, and 678 of the
 * remaining 679 still paint their key in the file the entry names. They were retired because a
 * manifest above the file started naming the key's lane, and this walk is what makes that a real
 * retirement - the key resolves through the nearest manifest and renders translated even though the
 * `t('key')` call is unchanged. Read "violation retired" as "the surface now loads that lane" until
 * a diff shows the call was removed.
 */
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

const registrationRoots = new Map(
  [...surfaces].map(([dir]) => [
    dir,
    files.filter((file) => owner(file) === dir && !MANIFEST.test(basename(file))),
  ]),
)
const registrationCoverage = resolveSurfaceRegistrations({
  surfaces: registrationRoots,
  readFile: (file) => readFileSync(file, 'utf8'),
  isFile: (file) => Boolean(statSync(file, { throwIfNoEntry: false })?.isFile()),
  aliases: [resolve('apps/web/src')],
})
const registrationFallbacks = [...registrationCoverage].flatMap(([surface, result]) =>
  result.fallbacks.map((fallback) => `${relative('.', surface)}: ${fallback}`),
)

for (const file of files) {
  const dir = owner(file)
  const text = readFileSync(file, 'utf8')
  // The map covers files under a manifest, and not the manifests themselves.
  const mapped = wantsMap && dir && !MANIFEST.test(basename(file))
  const literalLanes = new Set()
  const calls = mapped ? mapCalls(file, text) : { keys: [], dynamic: false }
  let keys = 0
  for (const key of calls.keys) {
    if (!KEY.test(key) || !allLaneKeys.has(key)) continue
    keys++
    for (const lane of keyToLanes(key)) if (!EAGER_LANE_TAGS.includes(lane)) literalLanes.add(lane)
  }
  for (const key of calledSurfaceKeys(text)) {
    if (!KEY.test(key) || !allLaneKeys.has(key)) continue
    checked++
    if (!dir) {
      // A directory that paints a lane key and holds no manifest: nothing loads that lane for it.
      if (!eager.has(key) && !legacy.has(key)) add('orphan', file, key, keyToLanes(key).join(','))
      continue
    }
    const own = new Set(
      surfaces.get(dir).lanes.flatMap((l) => Object.keys(LANE_FILES[l]?.en ?? {})),
    )
    const reachable = registrationCoverage.get(dir)?.byRoot.get(resolve(file))?.lanes ?? new Set()
    const reachableKeys = new Set(
      [...reachable].flatMap((lane) => Object.keys(LANE_FILES[lane]?.en ?? {})),
    )
    if (own.has(key) || reachableKeys.has(key) || eager.has(key) || legacy.has(key)) continue
    add('uncovered', file, key, keyToLanes(key).join(','))
  }
  if (mapped) {
    perFile.set(file, { dir, keys, dynamic: calls.dynamic, lanes: [...literalLanes].sort() })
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
  for (const fallback of registrationFallbacks) console.log(`  FALLBACK ${fallback}`)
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
    for (const lane of info.dynamic ? surfaces.get(info.dir).lanes : info.lanes) {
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
  for (const problem of problems) process.stderr.write(`  PROBLEM ${problem}\n`)
  process.exit(problems.length === 0 && fresh.length === 0 ? 0 : 1)
}
if (checkMapArg) checkMap(checkMapArg.slice('--check-map='.length))

console.log(
  `surface lanes: ${surfaces.size} manifest(s), ${checked} lane key use(s) checked, ${sorted.length} violation(s) (${known.size} baselined, ${fresh.length} new)`,
)
for (const fallback of registrationFallbacks) console.log(`  FALLBACK ${fallback}`)
for (const entry of fresh) {
  const v = violations.get(entry)
  console.log(
    v.kind === 'orphan'
      ? `  NEW ${v.file}: t('${v.key}') is in lane ${v.lane}, and no directory above it holds a *-lanes.ts`
      : `  NEW ${v.file}: t('${v.key}') is in lane ${v.lane}, and the surface's manifest does not name it`,
  )
}
const slackFound = reportSlack({
  gate: 'surface lanes',
  entries: stale,
  command: 'node scripts/check-surface-lanes.mjs --write-baseline',
  unit: 'baselined violation(s)',
})
// Manifest problems are not ratcheted: a manifest that names a lane with no catalog file, or an
// eager lane, is wrong whatever the baseline says. They were collected above and never read.
for (const problem of problems) console.log(`  PROBLEM ${problem}`)
for (const p of mapProblems) console.log(`  ${p}`)
process.exit(
  fresh.length === 0 && problems.length === 0 && mapProblems.length === 0 && !slackFound ? 0 : 1,
)
