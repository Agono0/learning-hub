/**
 * Plural coverage: how many catalog keys carry a count and never select on it, and whether every
 * exemption in `scripts/plural-allowlist.json` still describes the string it exempts (#2566, #3284).
 *
 * `check:plural` (`scripts/check-plural-forms.mjs`) already fails on the Arabic half of the first
 * question: an Arabic value that takes a count and has no plural block. It deliberately leaves the
 * English fixed-count forms out of scope, because English legitimately uses one form for an
 * abbreviation where Arabic must inflect. That leaves a number nobody could state: how large the
 * whole class is, in both locales, today.
 *
 * The second question is the one an allowlist always has. Every entry in
 * `scripts/plural-allowlist.json` is a claim - "nothing in this string agrees with the count" - and
 * nothing re-reads the claim after the string is rewritten. An exemption whose key now selects on a
 * plural claims the opposite of what the string does, and a reader cannot tell a live exemption from
 * a dead one, which is the same defect as a baseline that no longer describes the tree (#5213).
 *
 * The detection is `scripts/plural-rules.mjs`, the same module the gate uses, so this cannot drift
 * from the rule it reports on.
 *
 * Usage:
 *   node scripts/check-plural-coverage.mjs                   print the two blocks and exit 0
 *   node scripts/check-plural-coverage.mjs --json <p>        also write the full lists to <p>
 *   node scripts/check-plural-coverage.mjs --strict          exit 1 on a stale exemption that
 *                                                            scripts/plural-coverage-baseline.json
 *                                                            does not record
 *   node scripts/check-plural-coverage.mjs --write-baseline  rewrite that baseline from this tree
 *
 * --strict is a ratchet, not a wall (#6311). When the gate was restored the allowlist held 1039
 * entries and most of them no longer described their string, so "no stale exemption" would have been
 * red on main the day it landed, and a gate that cannot pass is one nobody can keep green - the same
 * reason check:i18n-keys carries a count down before --strict goes back on. The baseline has to be a
 * superset of the stale set, and it does not have to be a measurement: an entry missing from it reds
 * main, and an entry that turns out not to be stale is harmless and drops out on the next write. It
 * shipped as the allowlist's own keys, because nothing in this tree had run the instrument when the
 * gate landed. --write-baseline replaces it with the measured stale set, and from then on a stale
 * exemption the baseline does not record fails and the count only falls.
 *
 * Needs tsx: the catalogs are TypeScript modules.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectFindings, selectedArgs } from './plural-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/**
 * Pure: the report for one pair of catalogs and one allowlist. Nothing here reads the tree, so the
 * test can hand it fixtures and watch every number move.
 */
export function coverage({ en, ar, allowlist }) {
  const enFindings = collectFindings(en)
  const arFindings = collectFindings(ar, en)
  const enKeys = Object.keys(enFindings)
  const arKeys = Object.keys(arFindings)
  const both = enKeys.filter((key) => key in arFindings)
  const union = [...new Set([...enKeys, ...arKeys])].sort()

  const entries = Object.entries(allowlist)
  const present = ([key]) => key in en || key in ar
  const keyGone = entries.filter(([key]) => !present([key])).map(([key]) => key)
  // Stale means the gate does not report this key in either locale, so the exemption exempts
  // nothing. That is the only faithful test: the gate is the thing the entry exists to satisfy.
  // "The Arabic value selects on a count somewhere" is not the test - a string can pluralise one
  // argument and still read another one as a fixed form, and the exemption is about the second.
  const dead = entries.filter(
    ([key]) => present([key]) && !(key in enFindings) && !(key in arFindings),
  )
  const deadKeys = dead.map(([key]) => key)
  const deadNowSelects = deadKeys.filter((key) => selectedArgs(ar[key] ?? '').size > 0)
  const deadNoCount = deadKeys.filter((key) => selectedArgs(ar[key] ?? '').size === 0)

  return {
    keys: { en: Object.keys(en).length, ar: Object.keys(ar).length },
    findings: { en: enKeys.length, ar: arKeys.length, both: both.length, union: union.length },
    allowlist: {
      entries: entries.length,
      keyGone,
      dead: deadKeys.sort(),
      deadNowSelects,
      deadNoCount,
      stale: [...new Set([...keyGone, ...deadKeys])].sort(),
    },
    unionKeys: union,
  }
}

const BASELINE_NOTE =
  'Grandfather list, not a measurement: every key scripts/plural-allowlist.json exempted when this file was written, copied from its own keys and sorted, with no rule evaluation. The instrument had not been run at that point, so nothing here says which of these exemptions are stale. It is a superset by design, so the gate enforces forward from the day it landed without going red on main; node scripts/check-plural-coverage.mjs --write-baseline replaces it with the measured stale set the first time it runs, and a stale exemption the file does not record fails from then on. The count only falls.'

/**
 * The stale set a baseline file records, or null when there is nothing to read. A file that exists
 * and does not parse reads as unreadable rather than as an empty baseline: an empty one would pass
 * every stale exemption the file was written to record.
 */
function readBaseline(path) {
  let raw
  try {
    raw = readFileSync(path, 'utf8')
  } catch {
    return null
  }
  try {
    const data = JSON.parse(raw)
    const stale = Array.isArray(data) ? data : data?.stale
    return Array.isArray(stale) ? stale : null
  } catch {
    return null
  }
}

const isEntry = process.argv[1] && process.argv[1].endsWith('check-plural-coverage.mjs')
if (isEntry) {
  const { en } = await import('../packages/core/src/i18n/catalogs/en.ts')
  const { ar } = await import('../packages/core/src/i18n/catalogs/ar.ts')
  const allowlist = JSON.parse(readFileSync(join(root, 'scripts/plural-allowlist.json'), 'utf8'))
  const report = coverage({ en, ar, allowlist })
  const json = process.argv.indexOf('--json')
  if (json !== -1) writeFileSync(process.argv[json + 1], `${JSON.stringify(report, null, 2)}\n`)
  console.log(
    `plural coverage: ${report.keys.en} keys per locale; ${report.findings.union} take a count with no plural form (${report.findings.en} English, ${report.findings.ar} Arabic, ${report.findings.both} in both)`,
  )
  console.log(
    `plural allowlist: ${report.allowlist.entries} entries, ${report.allowlist.stale.length} stale (${report.allowlist.keyGone.length} key gone, ${report.allowlist.dead.length} dead: ${report.allowlist.deadNowSelects.length} now select on a count, ${report.allowlist.deadNoCount.length} no longer take one)`,
  )
  const baselinePath = join(root, 'scripts/plural-coverage-baseline.json')
  if (process.argv.includes('--write-baseline')) {
    const recorded = readBaseline(baselinePath)
    writeFileSync(
      baselinePath,
      `${JSON.stringify({ note: BASELINE_NOTE, stale: report.allowlist.stale }, null, 2)}\n`,
    )
    console.log(
      `plural coverage baseline: ${report.allowlist.stale.length} stale exemptions written to scripts/plural-coverage-baseline.json${recorded === null ? '' : `, replacing ${recorded.length} recorded`}`,
    )
    process.exit(0)
  }
  if (process.argv.includes('--strict')) {
    const recorded = readBaseline(baselinePath)
    if (recorded === null) {
      console.error(
        'plural coverage: scripts/plural-coverage-baseline.json is missing or unreadable, so the stale set has nothing to compare against. Run node scripts/check-plural-coverage.mjs --write-baseline.',
      )
      process.exit(2)
    }
    const known = new Set(recorded)
    const added = report.allowlist.stale.filter((key) => !known.has(key))
    const cleared = recorded.filter((key) => !report.allowlist.stale.includes(key))
    if (cleared.length > 0)
      console.log(
        `  ${cleared.length} recorded exemptions are no longer stale and drop out on the next --write-baseline: ${cleared.slice(0, 5).join(', ')}${cleared.length > 5 ? ', ...' : ''}`,
      )
    if (added.length > 0) {
      for (const key of added) console.log(`  stale exemption not in the baseline: ${key}`)
      console.error(
        `plural coverage: ${added.length} stale exemption(s) that scripts/plural-coverage-baseline.json does not record. An entry whose key is gone, or whose string the rule no longer reports in either locale, exempts nothing: rewrite the string, or delete the entry. If it is an exemption measured for the first time, the baseline has to be re-measured with node scripts/check-plural-coverage.mjs --write-baseline.`,
      )
      process.exit(1)
    }
    console.log(
      `plural coverage: every stale exemption is recorded (${report.allowlist.stale.length} stale, ${recorded.length} recorded, ${cleared.length} cleared since the last write)`,
    )
  }
}
