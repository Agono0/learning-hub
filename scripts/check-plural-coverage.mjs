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
 *   node scripts/check-plural-coverage.mjs             print the two blocks and exit 0
 *   node scripts/check-plural-coverage.mjs --json <p> also write the full lists to <p>
 *   node scripts/check-plural-coverage.mjs --strict    exit 1 if any exemption is stale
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
  if (process.argv.includes('--strict') && report.allowlist.stale.length > 0) {
    for (const key of report.allowlist.stale) console.log(`  stale exemption: ${key}`)
    process.exit(1)
  }
}
