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
 * Usage: node scripts/check-surface-lanes.mjs [--root=<dir>] [--list]
 *   (run through tsx: npm run check:surface-lanes)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { LEGACY_EN } from '../packages/core/src/i18n/catalogs/en.ts'
import { EAGER_LANE_TAGS } from '../packages/core/src/i18n/catalogs/registry.ts'
import { LANE_FILES } from '../packages/core/src/i18n/catalogs/lanes/files.ts'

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
const KEY = /^[a-z][a-z0-9]*(\.[a-z0-9][a-z0-9_-]*)+$/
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
    if (stat.isDirectory()) yield* walk(path)
    else if (EXT.test(name)) yield path
  }
}

const files = ROOTS.flatMap((r) => [...walk(r)])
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

/** The nearest manifest directory at or above a file, so a nested manifest owns its subtree. */
function owner(file) {
  for (let d = dirname(file); ; d = dirname(d)) {
    if (surfaces.has(d)) return d
    if (d === dirname(d) || d === '.') return undefined
  }
}

let checked = 0
for (const file of files) {
  const dir = owner(file)
  if (!dir || MANIFEST.test(basename(file))) continue
  const text = readFileSync(file, 'utf8')
  if (!text.includes('t(')) continue
  const own = new Set(surfaces.get(dir).lanes.flatMap((l) => Object.keys(LANE_FILES[l]?.en ?? {})))
  for (const re of CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const key = m[1]
      if (!KEY.test(key) || !allLaneKeys.has(key)) continue
      checked++
      if (own.has(key) || eager.has(key) || legacy.has(key)) continue
      const lanes = Object.entries(LANE_FILES)
        .filter(([, l]) => key in l.en)
        .map(([n]) => n)
      problems.push(
        `${relative('.', file)}: t('${key}') is in lane ${lanes.join(', ')}, not in ${relative('.', surfaces.get(dir).file)}`,
      )
    }
  }
}

console.log(
  `surface lanes: ${surfaces.size} manifest(s), ${checked} lane key use(s) checked, ${problems.length} problem(s)`,
)
for (const p of problems) console.log(`  ${p}`)
process.exit(problems.length === 0 ? 0 : 1)
