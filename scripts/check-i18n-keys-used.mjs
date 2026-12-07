/**
 * Code-to-catalog guard: every key the source asks for must exist in the catalogs.
 *
 * `check:i18n` compares en against ar, so a key missing from BOTH passes it perfectly - and that
 * is the one failure a person actually sees, a raw `admin.health.row.db` on the screen. This is the
 * opposite direction: collect the literals the code passes to `t(...)` and fail on any key no
 * catalog defines.
 *
 * A key is taken to be a dotted lowercase identifier (`admin.health.row.db`). A `t('Some sentence')`
 * is not a key and is ignored, which is what keeps the walk cheap and the result readable.
 *
 * A surface may keep its own catalog beside the components that read it (`release-readiness-copy.ts`,
 * `vault-items-copy.ts`, `practice-studio/strings.ts`) and build a translator over it, so those keys
 * are defined in both locales but not in the shared catalog this script reads. Those modules are
 * read too, and each one answers only for the directory it sits in: a key it declares is defined for
 * the files beside it, and a key no catalog anywhere declares still fails.
 *
 * A file may also build a translator over a catalog written inline, in the argument list of its own
 * `createTranslator(...)` - a test that needs a control case usually does, because the sentence it
 * wants to assert on has no place in a shipped catalog. The keys declared there are defined for the
 * file that declares them and for no other file, which is the narrowest reading that still matches
 * what the code says. A key a test asks for and does NOT declare stays a finding unless it is in the
 * baseline: `missing.key` is the point of that kind of test, and it is baselined, not defined.
 *
 * Usage: node scripts/check-i18n-keys-used.mjs [--list] [--max=50]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import { loadTs } from './lib/ts-module.mjs'

const { en: wholeEnglish } = await loadTs(
  new URL('../packages/core/src/i18n/catalogs/en.ts', import.meta.url),
  'check:i18n-keys-used',
)
import {
  inlineCatalogKeys,
  inlineDefinesKeyForEverySite,
  surfaceCoversEverySite,
} from './lib/i18n-inline-catalog.mjs'

const ROOTS = ['apps', 'packages']
/**
 * The files git tracks, or null when git cannot answer.
 *
 * The walk used to read the working tree, so any build artifact left in it was scanned as source: a
 * `render-preview/*-bundle.js` from a preview build contributed a "key"
 * (`ort.webgpu.bundle.min.mjs`) that no catalog defines, and the gate reported the catalog as
 * wrong. Tracked-ness is the question the walk is really asking - a file nobody committed cannot
 * be a key the app asks for - and it holds for every artifact at once instead of one pattern per
 * artifact. An empty answer is treated as no answer: a walk that scans nothing passes every key
 * and would hide a real finding.
 */
const tracked = (() => {
  try {
    const out = execFileSync('git', ['ls-files', '-z'], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
    const files = new Set(out.split('\0').filter(Boolean))
    return files.size > 0 ? files : null
  } catch {
    return null
  }
})()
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
/**
 * Files whose keys are deliberately not catalog values, by exact path. A fixture that asserts an
 * isolation boundary has to name a key that does not exist; counting that as debt would teach the
 * next person to delete the assertion. The list is paths, never a pattern, so it cannot widen.
 */
const FIXTURE_FILES = new Set(['apps/web/tests/rtl/i18n-isolation-boundaries.test.ts'])
/**
 * A key is a dotted identifier and its segments may be camelCase: `a11.weaknessHistory.title` is a
 * key in the catalogs, and the lowercase-only pattern this replaces read it as prose, so the key
 * was never counted as used. Copied from the surface-lane gate's `KEY`
 * (`scripts/check-surface-lanes.mjs:64`); change both together.
 */
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
const CALL = /\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g
const CALL_DQ = /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g
/** A surface's own catalog: a `*-copy.ts`, a `*-strings.ts`, a `strings.ts`, or a layered view. */
const SURFACE_CATALOG =
  /(?:^|[-.])copy\.(?:ts|tsx)$|(?:^|[-.])strings\.(?:ts|tsx)$|^strings\.(?:ts|tsx)$/
/** A module specifier in an import: relative, or the web app's `@/` alias for `apps/web/src`. */
const IMPORT_FROM = /\bfrom\s+'((?:\.{1,2}\/|@\/)[^']+)'/g
/** An import of a surface catalog: the module is named `copy` / `strings`, alone or as a suffix. */
const SURFACE_IMPORT = /(?:^|[/-])(?:copy|strings)$/
const PROPERTY = /^\s*(?:'([^'\\]+)'|"([^"\\]+)"|([A-Za-z_$][\w$]*))\s*:/gm

const args = new Set(process.argv.slice(2))
const max = Number((process.argv.find((a) => a.startsWith('--max=')) || '--max=50').split('=')[1])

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
    // The sweep runner's gitignored output: generated bundles, not source.
    if (path.endsWith(join('render-preview', 'sweep', 'gen'))) continue
    const stat = statSync(path, { throwIfNoEntry: false })
    if (!stat) continue
    const repoPath = path.split(sep).join('/')
    if (stat.isDirectory()) yield* walk(path)
    else if (
      EXT.test(name) &&
      (tracked === null || tracked.has(repoPath)) &&
      !FIXTURE_FILES.has(repoPath)
    )
      yield path
  }
}

const defined = new Set(Object.keys(wholeEnglish))
/** Keys each directory's surface catalog declares, so a call site there is not a raw key. */
const surfaceKeys = new Map()
const surfaceModules = new Set()
/** Keys each file declares in its own inline catalog, which answer for that file only. */
const inlineKeys = new Map()
/** Directories whose surface catalog answers for a file: its own, and those it imports one from. */
const fileDirs = new Map()
const used = new Map()
for (const root of ROOTS) {
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8')
    const dir = dirname(file)
    const isSurfaceCatalog =
      SURFACE_CATALOG.test(basename(file)) ||
      (!/\.test\.tsx?$/.test(file) && text.includes('layerCatalogs('))
    if (isSurfaceCatalog) {
      const keys = surfaceKeys.get(dir) ?? new Set()
      for (const m of text.matchAll(PROPERTY)) {
        const key = m[1] ?? m[2] ?? m[3]
        if (KEY.test(key)) keys.add(key)
      }
      surfaceKeys.set(dir, keys)
      if (keys.size > 0) surfaceModules.add(file)
    }
    const dirs = new Set([dir])
    for (const m of text.matchAll(IMPORT_FROM)) {
      const spec = m[1]
      if (!SURFACE_IMPORT.test(spec)) continue
      const base = spec.startsWith('@/')
        ? join('apps', 'web', 'src', spec.slice(2))
        : join(dir, spec)
      dirs.add(dirname(base))
    }
    fileDirs.set(relative('.', file), dirs)
    const inline = inlineCatalogKeys(text, (key) => KEY.test(key))
    if (inline.size > 0) inlineKeys.set(relative('.', file), inline)
    if (!text.includes('t(')) continue
    for (const re of [CALL, CALL_DQ]) {
      re.lastIndex = 0
      let m
      while ((m = re.exec(text)) !== null) {
        const key = m[1]
        if (!KEY.test(key)) continue
        if (!used.has(key)) used.set(key, new Set())
        used.get(key).add(relative('.', file))
      }
    }
  }
}

const baselinePath = join('scripts', 'i18n-keys-used-baseline.json')
const baseline = new Set(
  existsSync(baselinePath) ? (JSON.parse(readFileSync(baselinePath, 'utf8')).keys ?? []) : [],
)
/** A key is defined by the shared catalog or by the surface catalog in the call site's directory. */
const definesKey = (key, files) =>
  defined.has(key) ||
  surfaceCoversEverySite(key, files, fileDirs, surfaceKeys) ||
  // An inline catalog answers for the file that declares it and for nothing else, so every call
  // site has to declare the key. `k.count` is the case: one test declares it inline and a second
  // asks for it without declaring it, so it stays a baseline entry rather than becoming defined.
  inlineDefinesKeyForEverySite(key, files, inlineKeys)
const allMissing = [...used.entries()].filter(([key, files]) => !definesKey(key, files)).sort()
const missing = allMissing.filter(([key]) => !baseline.has(key))
const fixed = [...baseline].filter((key) => defined.has(key) || !used.has(key)).sort()
const surfaceKeyCount = [...surfaceKeys.values()].reduce((n, keys) => n + keys.size, 0)
const inlineKeyCount = [...inlineKeys.values()].reduce((n, keys) => n + keys.size, 0)
console.log(
  `i18n keys used: ${used.size} distinct, defined in the catalogs: ${defined.size} (plus ${surfaceKeyCount} in ${surfaceModules.size} surface catalogs, ${inlineKeyCount} in ${inlineKeys.size} inline ones)`,
)
console.log(
  `keys used but not defined: ${allMissing.length} (${missing.length} not in the baseline)`,
)
if (fixed.length > 0) {
  console.log(
    `baseline entries that no longer need to be there: ${fixed.length} - shrink the baseline`,
  )
  for (const key of fixed.slice(0, 10)) console.log(`  ${key}`)
}
for (const [key, files] of missing.slice(0, args.has('--list') ? missing.length : max)) {
  console.log(`  ${key}  <- ${[...files].slice(0, 3).join(', ')}`)
}
if (missing.length > max && !args.has('--list')) {
  console.log(`  ... ${missing.length - max} more (--list for all)`)
}
process.exit(missing.length === 0 ? 0 : 1)
