/**
 * Every catalog key parses - the question `check:i18n-parity` asks and a pull request never did
 * (#8086).
 *
 * `packages/core/src/i18n/plural.ts` states the rules: an `other` clause on every block, all six
 * CLDR categories in an Arabic `plural`, and a bare word as a `select` case. `check:i18n-parity`
 * applies them to every key of every catalog, but it is a member of `check:members`, which `ci.yml`
 * runs on main after the merge and `pr-checks.yml` deliberately does not run on a pull request. The
 * check that does run on a pull request, `check-plural-forms.mjs`, reads the values that select on a
 * count, so a block it does not select on is invisible to it: #8056 added four selects with no
 * `other` and an Arabic plural with no `zero`, merged green, and stayed on main until the next pull
 * request happened to read the same rule by hand.
 *
 * Exit codes: 0 when every key parsed, 1 when any did not, 2 when the catalogs could not be read or
 * came back empty. Exit 2 is the repo's "could not run" code, so a broken import cannot look like a
 * pass.
 *
 * Usage: npm run check:catalog-parse
 */
import { loadTs } from './lib/ts-module.mjs'

const { en } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'check:catalog-parse',
  import.meta.url,
)
const { ar } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'check:catalog-parse',
  import.meta.url,
)
const { validateMessage } = await loadTs(
  '../packages/core/src/i18n/plural.ts',
  'check:catalog-parse',
  import.meta.url,
)

const problems = []
let measured = 0

for (const [locale, catalog] of [
  ['en', en],
  ['ar', ar],
]) {
  const keys = Object.keys(catalog ?? {})
  measured += keys.length
  for (const key of keys) {
    for (const problem of validateMessage(locale, String(catalog[key] ?? ''))) {
      problems.push(`${locale}:${key} ${problem}`)
    }
  }
}

// Empty is the input a verdict cannot be computed from, not a verdict: an import that resolved to
// nothing must not read as "nothing to parse".
if (measured === 0) {
  console.error('check:catalog-parse: the catalogs came back empty, so nothing was parsed')
  process.exit(2)
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem)
  console.error(
    `check:catalog-parse: ${problems.length} problem(s) across ${measured} keys. The rules are in packages/core/src/i18n/plural.ts: an other clause on every block, six CLDR categories in an Arabic plural, a bare word as a select case.`,
  )
  process.exit(1)
}

console.log(`check:catalog-parse: ${measured} keys parsed`)
