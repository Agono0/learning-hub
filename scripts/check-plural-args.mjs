/**
 * Plural-argument gate (spec 13.11 FMT-004; the call-site half of FMT-007) - `npm run check:plural-args`.
 *
 * `check:plural` guards the message: a count that never selects on it. `check:i18n` guards the
 * blocks that exist. Neither can see the call site, and the failure there is not a wrong word, it
 * is a dead page. The Arabic message for `l7.ov.notice.failing` is a `{n, plural, ...}`, the call
 * passed `String(n.failures)`, and `packages/core/src/i18n/plural.ts` threw "needs a finite number,
 * got the string" during render, so the route was replaced by the error boundary. That one call
 * site failed 8 Arabic automations shots and 4 focus shots in run 47542182401 while every request
 * returned 2xx, so no loading gate could have found it.
 *
 * It does not throw any more. #5891 made `plural.ts:297-303` write nothing for a non-finite
 * number, and an undefined selector falls to the `other` category, so a bad call site now renders
 * a sentence with the figure missing and, in Arabic, the wrong category where zero or few was
 * right. Quieter, and still wrong: the rule and its findings are unchanged.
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
 * passes, anything else fails. The baseline only shrinks; a run that finds a baselined entry gone
 * says so, and `--write-baseline` records the current set.
 *
 * Needs tsx: the catalogs are TypeScript modules.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const { ar: arabicCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'check:plural-args',
  import.meta.url,
)
const { en: englishCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'check:plural-args',
  import.meta.url,
)
import { gateRoot, missingBaselinePaths } from './lib/baseline-paths.mjs'
import { pluralArguments, scanText } from './plural-args-rules.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'

const root = gateRoot(dirname(dirname(fileURLToPath(import.meta.url))))
const BASELINE = join(root, 'scripts', 'plural-args-baseline.json')
const EXTS = /\.(ts|tsx)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', '.git', 'tests', 'coverage'])
const ROOTS = ['apps/web', 'packages']
const BASELINE_NOTE =
  'Debt, not a pass. Two rules: `file|key|arg` is a t() call that hands a plural message something other than a number; `plural-arg-may-be-undefined|file|key|arg` is a selector written as a member access (`p.total`), which nothing static proves finite. One-way ratchet: entries may only be removed. `npm run check:plural-args -- --write-baseline` records the current set; a run fails only on a name that is not here.'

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
  const stale = missingBaselinePaths(root, baseline)
  if (stale.length > 0) {
    console.error(
      `\n${stale.length} baseline entr${stale.length === 1 ? 'y names a file that does' : 'ies name files that do'} not exist; a stale entry absorbs a future finding in that path. Remove from scripts/plural-args-baseline.json:`,
    )
    for (const name of stale) console.error(`  ${name}`)
  }
  const slackFound = reportSlack({
    gate: 'plural-args',
    entries: fixed,
    command: 'node scripts/check-plural-args.mjs --write-baseline',
  })
  if (fresh.length > 0) {
    console.error(
      `\n${fresh.length} plural argument(s) cannot select a category: hand the block a number, or make a member access finite at the call site (\`total: p.total ?? 0\`). A plural message renders those as the \`other\` category with the figure missing.`,
    )
  }
  if (fresh.length > 0 || stale.length > 0 || slackFound) process.exit(1)
  console.log(
    fixed.length > 0
      ? `no new plural argument (${fixed.length} baselined entries are gone: information above, not a pass)`
      : 'no new plural argument',
  )
}
