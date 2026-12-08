/**
 * Per-locale catalog coverage, run via `npm run check:i18n-coverage` (tsx).
 *
 *   npm run check:i18n-coverage                  coverage table for every shipped locale
 *   npm run check:i18n-coverage -- --missing fr   the keys fr has not translated, with the English text
 *
 * Why coverage and not a marker in the file: a marker ("TODO: untranslated") is a comment that
 * stays after the work is done or disappears while it is half done. Coverage is counted from the
 * file's own keys every run, so the number cannot disagree with the file. A locale that is
 * `partial` in the manifest (every scaffolded one) falls back to English for missing keys and the
 * table says exactly how many; a `complete` locale (en, ar) fails when one is missing.
 *
 * Fails (exit 1) when:
 *  1. the manifest is malformed: a code that is not 2 or 3 lowercase letters, a duplicate, `en`
 *     not first, or a shipped locale with no loader in the registry;
 *  2. a `complete` locale is missing a key;
 *  3. any locale has an empty value (it renders as blank text, not as English), a key English
 *     does not have (stale), a placeholder set that differs from English, or an invalid message.
 */
import { loadTs } from './lib/ts-module.mjs'

const { LOCALES } = await loadTs(
  '../packages/core/src/i18n/locales.ts',
  'check:i18n-coverage',
  import.meta.url,
)
const { CATALOG_LOADERS } = await loadTs(
  '../packages/core/src/i18n/catalogs/registry.ts',
  'check:i18n-coverage',
  import.meta.url,
)
const { en } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'check:i18n-coverage',
  import.meta.url,
)
const { validateMessage } = await loadTs(
  '../packages/core/src/i18n/plural.ts',
  'check:i18n-coverage',
  import.meta.url,
)
import { placeholderDiff } from './i18n-placeholders.mjs'

const args = process.argv.slice(2)
const missingIdx = args.indexOf('--missing')
const wantMissing = missingIdx === -1 ? null : args[missingIdx + 1]

const errors = []
const codes = LOCALES.map((l) => l.code)
if (codes[0] !== 'en') errors.push('manifest: en must be the first locale')
if (new Set(codes).size !== codes.length) errors.push('manifest: duplicate locale code')
for (const l of LOCALES) {
  if (!/^[a-z]{2,3}$/.test(l.code)) errors.push(`manifest: bad code "${l.code}"`)
  if (l.code !== 'en' && !CATALOG_LOADERS[l.code]) {
    errors.push(`manifest: ${l.code} has no loader in catalogs/registry.ts (CATALOG_LOADERS)`)
  }
}
for (const code of Object.keys(CATALOG_LOADERS)) {
  if (!codes.includes(code))
    errors.push(`registry: loader for ${code}, which is not in the manifest`)
}

const total = Object.keys(en).length
const rows = []
for (const l of LOCALES) {
  if (l.code === 'en' || !CATALOG_LOADERS[l.code]) continue
  const catalog = await CATALOG_LOADERS[l.code]()
  const missing = Object.keys(en).filter((k) => !(k in catalog))
  if (wantMissing === l.code) {
    for (const key of missing) console.log(`${key}\t${en[key].replace(/\n/g, '\\n')}`)
  }
  if (l.coverage === 'complete') {
    for (const key of missing) errors.push(`${l.code}: missing ${key} (locale is complete)`)
  }
  let translated = 0
  for (const [key, value] of Object.entries(catalog)) {
    if (!(key in en)) {
      errors.push(`${l.code}: ${key} is not an English key`)
      continue
    }
    if (value.trim() === '') {
      errors.push(`${l.code}: ${key} is empty (blank on screen; leave the key out to show English)`)
      continue
    }
    translated += 1
    for (const problem of validateMessage(l.code, value)) errors.push(`${l.code}:${key} ${problem}`)
    const diff = placeholderDiff(en[key], value)
    if (diff.missingInRight.length > 0 || diff.onlyInRight.length > 0) {
      errors.push(
        `${l.code}:${key} placeholders differ from English (missing: ${diff.missingInRight.join(', ') || 'none'}; extra: ${diff.onlyInRight.join(', ') || 'none'})`,
      )
    }
  }
  rows.push({ code: l.code, coverage: l.coverage, translated, total, missing: total - translated })
}

if (wantMissing === null) {
  console.log(`English keys: ${total}`)
  for (const r of rows) {
    const pct = total === 0 ? 100 : (100 * r.translated) / total
    console.log(
      `${r.code}  ${r.coverage.padEnd(8)}  ${r.translated}/${r.total} translated (${pct.toFixed(1)}%), ${r.missing} fall back to English`,
    )
  }
  if (rows.length === 0) console.log('No non-English locale ships.')
}
if (errors.length > 0) {
  console.error(`\ncheck:i18n-coverage found ${errors.length} problem(s):`)
  for (const e of errors.slice(0, 50)) console.error(`  ${e}`)
  if (errors.length > 50) console.error(`  ... and ${errors.length - 50} more`)
  process.exit(1)
}
