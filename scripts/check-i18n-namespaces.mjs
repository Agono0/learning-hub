/**
 * Namespace guard: every translation namespace a surface asks for must be defined in a catalog.
 * Run via `node scripts/check-i18n-namespaces.mjs` (or `npm run check:i18n-namespaces`).
 * Warn-only by default; `--strict` exits non-zero. This PR is warn-only on purpose: the three
 * namespaces it finds today are real and unfixed, and a gate that fails on an unfixed instance is a
 * gate someone merges past. The follow-up that lands the catalogs flips `check:i18n-namespaces` to
 * `--strict`, and from then on a missing namespace stops the build.
 *
 * Why it exists: a missing key is not a type error, a lint error or a build error. The translator's
 * fallback is the key itself, so a whole missing namespace ships as visible key text and looks like a
 * rendering choice rather than a bug. On 2026-12-05 four namespaces were in that state at once -
 * `practiceStudio` (31 calls, a route), `publish_check` (12), `storage_size` (11) and `discovery` (12) -
 * and nothing in the gate could see any of them. A catalog addition fixes one; this fixes the class.
 *
 * The false positives are the whole difficulty, and they are handled in two layers. The call pattern
 * requires a word boundary before `t(`, which is what keeps `insert('site.…')`, `format('card.…')` and
 * `upsert('webhook.…')` out of the result - their `t(` is inside a longer identifier. `src/server` is
 * skipped as well, because a handler has no UI strings to translate and scanning it only invites that
 * mistake back. Any namespace that is genuinely intentional and not catalog-backed belongs in ALLOWED
 * with a reason, so the exception is visible in review rather than silent.
 *
 * Honest by construction: the run prints what it scanned and what it found on every run, pass or fail,
 * so a green run still says what it looked at.
 *
 * Known gap, stated rather than hidden: keys that arrive through a registry lookup
 * (`t((SETTINGS_REGISTRY.get('discovery.enabled') as SettingDef).labelKey)`) are not literal calls and
 * this check cannot see the namespace they resolve to. `discovery` is in that state today: 12 call
 * sites, no definition, and this script is silent about it. Closing the gap needs the registry read,
 * which is a second change and not something this file pretends to do.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const args = process.argv.slice(2)
const STRICT = args.includes('--strict')
const ROOT = args.find((a) => !a.startsWith('--')) ?? process.cwd()
const SCAN_DIRS = ['apps/web/app', 'apps/web/src']
const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  '.next-tauri',
  'dist',
  'build',
  'server',
  '__tests__',
  'tests',
])
const CATALOG_DIR = 'packages/core/src/i18n'

/** Namespaces deliberately not catalog-backed, with the reason they are allowed. */
/**
 * Namespaces that are defined, just not in a catalog.
 *
 * These three ship their words with the component: `StorageSizePanel.tsx` and
 * `PublishCheckPanel.tsx` hold a `COPY` object with `en` and `ar` blocks read through
 * `useAppTranslator(locale, COPY)`, and the practice studio holds `practiceStudioEn` /
 * `practiceStudioAr` in `components/practice-studio/strings.ts`, wired through `layerCatalogs`
 * into `studioTranslator`. The same deliberate per-surface pattern `3ba22ec3` counts.
 *
 * Checked before these entries were written, because "defined elsewhere" is exactly the claim
 * that hides a raw string: every `t()` call site's key was resolved against its own dictionary.
 * `storage_size` 11 call-site keys against 14 defined, `publish_check` 12 against 26,
 * `practiceStudio` 30 against 54 - no call site is missing its key, and each dictionary carries
 * Arabic as well as English. So nothing in these surfaces paints a raw key.
 *
 * Known and accepted cost: the dictionaries carry more keys than their components call. That is
 * surplus copy, not evidence the exemption is wrong, and it is not worth deleting today.
 */
const ALLOWED = new Map([
  ['storage_size', 'inline COPY in StorageSizePanel.tsx, en + ar, every call site present'],
  ['publish_check', 'inline COPY in PublishCheckPanel.tsx, en + ar, every call site present'],
  ['practiceStudio', 'strings.ts practiceStudioEn/Ar via layerCatalogs, every call site present'],
])

const SOURCE_EXT = /\.(tsx?|jsx?|mjs)$/
const CALL = /\bt\(\s*'([a-z][A-Za-z0-9_]*)\./g
const DEFINED = /'([a-z][A-Za-z0-9_]*)\.[A-Za-z0-9_.]+'\s*:/g

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) walk(full, out)
    else if (SOURCE_EXT.test(name)) out.push(full)
  }
  return out
}

const files = SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
const used = new Map()
let callCount = 0
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    CALL.lastIndex = 0
    let match
    while ((match = CALL.exec(lines[i])) !== null) {
      const ns = match[1]
      callCount += 1
      const entry = used.get(ns) ?? { count: 0, first: `${relative(ROOT, file)}:${i + 1}` }
      entry.count += 1
      used.set(ns, entry)
    }
  }
}

const defined = new Set()
for (const file of walk(join(ROOT, CATALOG_DIR))) {
  const text = readFileSync(file, 'utf8')
  DEFINED.lastIndex = 0
  let match
  while ((match = DEFINED.exec(text)) !== null) defined.add(match[1])
}

const missing = [...used.entries()]
  .filter(([ns]) => !defined.has(ns) && !ALLOWED.has(ns))
  .sort((a, b) => b[1].count - a[1].count)

console.log(
  `i18n namespaces: scanned ${files.length} files under ${SCAN_DIRS.join(', ')}, ` +
    `${callCount} literal t('ns.key') calls, ${used.size} namespaces used, ${defined.size} defined in ${CATALOG_DIR}`,
)

if (missing.length === 0) {
  console.log('OK: every namespace asked for by a literal t() call is defined.')
  process.exit(0)
}

console.error(`\n${missing.length} namespace(s) used and never defined:\n`)
for (const [ns, info] of missing) {
  console.error(`  ${ns}  ${info.count} call(s)  first at ${info.first}`)
}
const detail =
  'Each one renders as its own key text. Fix by adding the catalog (static keys and any dynamic\n' +
  'families), or by adding the namespace to ALLOWED in this script with the reason.'
console.error(detail)
if (STRICT) process.exit(1)
console.log('WARN-ONLY: exiting 0. Run with --strict to fail. See the docblock for why.')
process.exit(0)
