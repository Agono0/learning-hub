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
 * Usage: node scripts/check-surface-lanes.mjs [--root=<dir>] [--list] [--write-baseline]
 *   (run through tsx: npm run check:surface-lanes)
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LEGACY_EN } from '../packages/core/src/i18n/catalogs/en.ts'
import { EAGER_LANE_TAGS } from '../packages/core/src/i18n/catalogs/registry.ts'
import { LANE_FILES } from '../packages/core/src/i18n/catalogs/lanes/files.ts'
import { execFileSync } from 'node:child_process'
import { EXEMPT_ROOTS } from './surface-lane-exempt.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'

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
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
const CALLS = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]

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
    console.warn(`warn: could not ask git which paths are ignored (${error?.message ?? error})`)
    return paths
  }
}

const isExempt = (path) =>
  EXEMPT_ROOTS.some((root) => {
    const rel = relative('.', path).split('\\').join('/')
    return rel === root || rel.startsWith(`${root}/`)
  })
const files = dropIgnored(ROOTS.flatMap((r) => [...walk(r)])).filter((path) => !isExempt(path))
const problems = []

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
  for (const re of CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const key = m[1]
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
      if (own.has(key) || eager.has(key) || legacy.has(key)) continue
      add('uncovered', file, key, keyToLanes(key).join(','))
    }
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
const slackFound = reportSlack({
  gate: 'surface lanes',
  entries: stale,
  command: 'node scripts/check-surface-lanes.mjs --write-baseline',
  unit: 'baselined violation(s)',
})
// Manifest problems are not ratcheted: a manifest that names a lane with no catalog file, or an
// eager lane, is wrong whatever the baseline says. They were collected above and never read.
for (const problem of problems) console.log(`  PROBLEM ${problem}`)
process.exit(fresh.length === 0 && problems.length === 0 && !slackFound ? 0 : 1)
