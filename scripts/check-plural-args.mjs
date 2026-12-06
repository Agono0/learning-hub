/**
 * Plural-argument gate (spec 13.11 FMT-004; the call-site half of FMT-007) - `npm run check:plural-args`.
 *
 * `check:plural` guards the message: a count that never selects on it. `check:i18n` guards the
 * blocks that exist. Neither can see the call site, and the failure there is not a wrong word, it
 * is a dead page. The Arabic message for `l7.ov.notice.failing` is a `{n, plural, ...}`, the call
 * passed `String(n.failures)`, `packages/core/src/i18n/plural.ts` throws "needs a finite number,
 * got the string", the throw happens during render, and the route is replaced by the error
 * boundary. That one call site failed 8 Arabic automations shots and 4 focus shots in run
 * 47542182401 while every request returned 2xx, so no loading gate could have found it.
 *
 * One rule, in scripts/plural-args-rules.mjs:
 *
 *  - plural-arg-not-a-number: a `t()` call whose key is an ICU plural in some locale passes
 *    something that is not a number as the plural's selector. Flagged shapes: `String(x)`, a
 *    quoted or template literal, and a formatter call (`formatNumber`, `formatAppNumber`,
 *    `formatCompact*`, `toLocaleString`, `toFixed`, `.format`), which returns a localized string
 *    and can return Arabic-Indic digits.
 *
 * The key does not have to be the literal right after `t(`: a ternary between two keys is the shape
 * the live bug has, so every string literal in the first argument is resolved against the catalogs.
 *
 * Findings are reported one per line with a stable name, `file|key|arg`, so a run can be compared
 * with the base by name: an entry in scripts/plural-args-baseline.json is inherited debt and
 * passes, anything else fails. The baseline only shrinks, and a run that finds a baselined entry gone
 * fails too: a fix that lands a baselined call site prunes its entry in the same PR. `--write-baseline`
 * records the current set.
 *
 * Needs tsx: the catalogs are TypeScript modules.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar as arabicCatalog } from '../packages/core/src/i18n/catalogs/ar.ts'
import { en as englishCatalog } from '../packages/core/src/i18n/catalogs/en.ts'
import { pluralArguments, scanText } from './plural-args-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'plural-args-baseline.json')
const EXTS = /\.(ts|tsx)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', '.git', 'tests', 'coverage'])
const ROOTS = ['apps/web', 'packages']
const BASELINE_NOTE =
  'A t() call that hands a plural message something other than a number, named file|key|arg. One-way ratchet: entries may only be removed. `npm run check:plural-args -- --write-baseline` records the current set; a run fails on a name that is not here, and on an entry whose finding is gone.'

function sources(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) sources(path, out)
    else if (EXTS.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(path)
  }
  return out
}

export function collectFindings(pluralArgs) {
  const found = []
  for (const dir of ROOTS) {
    for (const file of sources(join(root, dir))) {
      const text = readFileSync(file, 'utf8')
      if (!/\b(?:t|tr|tShared|translate)\(/.test(text)) continue
      found.push(...scanText(text, relative(root, file).split('\\').join('/'), pluralArgs))
    }
  }
  return found
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pluralArgs = pluralArguments([arabicCatalog, englishCatalog])
  const findings = collectFindings(pluralArgs)
  const baseline = existsSync(BASELINE)
    ? new Set(JSON.parse(readFileSync(BASELINE, 'utf8')).entries ?? [])
    : new Set()

  if (process.argv.includes('--write-baseline')) {
    const entries = [...new Set(findings.map((f) => f.name))].sort()
    writeFileSync(BASELINE, `${JSON.stringify({ note: BASELINE_NOTE, entries }, null, 2)}\n`)
    console.log(
      `${entries.length} plural-argument finding(s) recorded in scripts/plural-args-baseline.json`,
    )
    process.exit(0)
  }

  const fresh = findings.filter((f) => !baseline.has(f.name))
  const fixed = [...baseline].filter((name) => !findings.some((f) => f.name === name))

  console.log(
    `${pluralArgs.size} plural keys, ${findings.length} finding(s), ${findings.length - fresh.length} inherited`,
  )
  for (const f of findings) {
    console.log(
      `  ${baseline.has(f.name) ? 'inherited' : 'NEW'} ${f.where} ${f.key} ${f.arg}: ${f.value}`,
    )
  }
  if (fixed.length > 0) {
    console.error(
      `\n${fixed.length} baselined finding(s) are gone; remove them so the ratchet stays down:`,
    )
    for (const name of fixed) console.error(`  ${name}`)
    console.error('A fix that lands a baselined call site prunes its entry in the same PR.')
  }
  if (fresh.length > 0) {
    console.error(
      `\n${fresh.length} plural argument(s) are not a number; a plural message throws on those at render`,
    )
  }
  if (fresh.length > 0 || fixed.length > 0) process.exit(1)
  console.log('no new plural argument')
}
