/**
 * Arabic count-message ratchet (spec 13.11 FMT-004, FMT-007) - `npm run check:plural`.
 *
 * `npm run check:i18n` already validates the plural blocks that exist: `other`
 * is required, and Arabic needs all six CLDR categories (zero, one, two, few,
 * many, other). It cannot see the larger class: a message that carries a count
 * and never selects on it, so every number a reader sees goes through one fixed
 * Arabic form. "تدرّب على {count} سؤالا" is right for 11 to 99 and wrong for
 * every other count, including 1, 2 and 3.
 *
 * This checks that class. One rule:
 *
 *  - count-not-plural: the Arabic value takes a count argument (`count`, `n`,
 *    `total`, `num`) and does not select on it with a plural block. The message
 *    is frozen in one grammatical form, whatever number arrives.
 *
 *  - locale-parity: the English value selects on a count with a plural block and
 *    the Arabic value does not. Asymmetric on purpose, and measured both ways when
 *    it was written: 767 English keys select on a count, 7 of them had a fixed-form
 *    Arabic value (the findings this reports), and 526 Arabic values select on a
 *    count where English does not - "{n} min", "+{count} more", "Starting in {n}
 *    seconds". Those 526 are not defects: English legitimately uses one fixed form
 *    for an abbreviation or a fragment where Arabic must inflect, so a symmetric
 *    rule would enforce English grammar on Arabic and bury the 7 real findings
 *    under 526 pieces of noise. The reference is the English value, always.
 *
 * **What this check cannot see, and now reports.** The rule above reads four
 * placeholder names as counts. A count that arrives in `{shown}`, `{asked}` or
 * any other name is invisible to it however many nouns follow: "أكثر {shown}
 * سؤالا" is a count and a counted noun, and the rule says nothing (#6849). So the
 * run also prints `unclassified`: every Arabic value that carries a placeholder
 * and no plural block, whatever the placeholder is called, minus the allowlist.
 * That is a **list, not a verdict** - each entry is either a counted noun to fix
 * or a placeholder that is not a count and belongs in the allowlist with a
 * reason. It does not fail the run: the classification is the work, and a gate
 * that fails on a list nobody has classified teaches the tree to ignore it.
 * `--list-unclassified` prints every entry rather than the first ten.
 *
 * A message that genuinely does not inflect ("عرض أول {count} من {total}") goes
 * in scripts/plural-allowlist.json with the reason. Anything else not yet
 * rewritten sits in scripts/plural-baseline.json, which only shrinks: a new or
 * reworded finding fails the run. English fixed-count forms are out of scope
 * here; this gate is about the Arabic categories.
 *
 * Needs tsx: the catalogs are TypeScript modules.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const { ar: arabicCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'scripts/check-plural-forms.mjs',
  import.meta.url,
)
const { en: englishCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'scripts/check-plural-forms.mjs',
  import.meta.url,
)
import {
  collectFindings,
  fixedEntries,
  localeParityFindings,
  pluralisedCount,
  pluralisedCounts,
  regressions,
  scannedCount,
  staleAllowlist,
  unclassifiedFindings,
  placeholderBeforeWord,
} from './plural-rules.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
// CATALOGS.ar is empty until a locale registers itself: the app loads Arabic on demand. This check
// used to read it as is, saw no message at all ("0 keys, N baseline entries no longer found") and
// passed while guarding nothing. Read the whole Arabic catalog, base and every lane, the way
// scripts/check-i18n-parity.mjs does.
const ALL_AR = arabicCatalog
const ALL_EN = englishCatalog

const BASELINE = join(root, 'scripts', 'plural-baseline.json')
const ALLOWLIST = join(root, 'scripts', 'plural-allowlist.json')
// The unclassified count is a ratchet, not a fact: it may only fall (#6849).
const UNCLASSIFIED_BASELINE = join(root, 'scripts', 'plural-unclassified-baseline.json')

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const scanned = scannedCount(ALL_AR)
  // A run that reads no value guards nothing. This file already shipped that bug once (an empty
  // catalog, "0 keys", a green tick), so an empty scan is a failure, not a pass.
  if (scanned === 0) {
    console.error(
      'plural: scanned 0 values - the catalog did not load, so this check proved nothing',
    )
    process.exit(1)
  }
  const current = collectFindings(ALL_AR, ALL_EN)
  // Second rule: a count the reference locale selects on must be selected on here too.
  for (const f of localeParityFindings(ALL_EN, { ar: ALL_AR })) {
    if (!(f.key in current)) current[f.key] = f.why
  }
  const allowlist = existsSync(ALLOWLIST) ? JSON.parse(readFileSync(ALLOWLIST, 'utf8')) : {}
  const ids = Object.keys(current).filter((id) => !(id in allowlist))
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(ids.sort().map((id) => [id, current[id]]))
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    console.log(
      `plural baseline written: ${ids.length} findings (${pluralisedCount(ALL_AR)} messages already pluralised, ${Object.keys(allowlist).length} allowlisted)`,
    )
  } else {
    const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
    const bad = regressions(current, baseline, allowlist)
    if (bad.length) {
      for (const b of bad) {
        console.error(`plural: ${b.id}`)
        console.error(`  ${b.why}${b.was ? ` (baselined as: ${b.was})` : ' (not in the baseline)'}`)
      }
      console.error(
        `plural: ${scanned} values scanned, ${Object.keys(current).length} findings, ${bad.length} new or changed`,
      )
      console.error(
        'Select on the count with a plural block carrying all six Arabic categories, or allowlist the key with a reason. How to write one: packages/core/src/i18n/catalogs/lanes/README.md',
      )
      process.exit(1)
    }
    // A baseline entry whose key no longer exists in any Arabic catalog means the check is blind to
    // it (or the key was removed and the entry is stale). Either way the ratchet must not pass quietly.
    const missing = Object.keys(baseline).filter((id) => !(id in ALL_AR))
    if (missing.length) {
      for (const id of missing)
        console.error(`plural: baseline entry ${id} is not in any Arabic catalog`)
      console.error(
        'Remove stale baseline entries by hand (never --update), or fix what the check loads.',
      )
      process.exit(1)
    }
    // A key the allowlist now covers is allowance twice over: the allowlist grants it and the
    // baseline still records it. --update drops it; the check has to see the same thing.
    const fixed = fixedEntries(baseline, current, allowlist)
    if (
      reportSlack({
        gate: 'plural',
        entries: fixed,
        command: 'npx tsx scripts/check-plural-forms.mjs --update',
      })
    ) {
      process.exit(1)
    }
    // The name-based rule's blind spot, reported rather than enforced (#6849): any value with a
    // placeholder and no plural block, whatever the placeholder is called.
    const unclassified = Object.entries(ALL_AR)
      .filter(
        ([key, value]) =>
          typeof value === 'string' &&
          value.includes('{') &&
          !value.includes('plural') &&
          placeholderBeforeWord(value) &&
          !(key in allowlist),
      )
      .map(([key]) => key)
      .sort()
    // An absent baseline used to be read as "everything is baselined" - `recorded` became the count
    // it was compared against, so a missing file could never rise and the ratchet could not fire.
    // Absent is a could-not-run: there is nothing to compare against, and the run must say so
    // instead of passing (docs/checks-without-install.md).
    const recorded = existsSync(UNCLASSIFIED_BASELINE)
      ? JSON.parse(readFileSync(UNCLASSIFIED_BASELINE, 'utf8')).count
      : null
    if (process.argv.includes('--update-unclassified')) {
      writeFileSync(
        UNCLASSIFIED_BASELINE,
        JSON.stringify({ count: unclassified.length }, null, 2) + '\n',
      )
      console.log(`plural: unclassified baseline written: ${unclassified.length}`)
    } else if (recorded === null) {
      console.error(
        `plural: no ${UNCLASSIFIED_BASELINE} to compare against, so nothing was measured - exit 2 is could-not-run, not a pass. Write one with --update-unclassified in the PR that adds it.`,
      )
      process.exit(2)
    } else if (unclassified.length > recorded) {
      // The list may only fall. A rise means a new value arrived that the rule cannot see, and that is
      // the failure - not the absolute number, which is a tranche to shrink family by family.
      console.error(
        `plural: unclassified rose from ${recorded} to ${unclassified.length} - ${unclassified.length - recorded} new value(s) carry a placeholder and no plural block`,
      )
      process.exit(1)
    }
    if (unclassified.length) {
      const listed = process.argv.includes('--list-unclassified')
      if (listed) for (const key of unclassified) console.log(`plural: unclassified ${key}`)
      console.log(
        `plural: unclassified ${unclassified.length} value(s) carry a placeholder and no plural block, against a baseline of ${recorded ?? unclassified.length} - a list to classify, and it may only fall. Each is a counted noun to fix with its plural categories or a non-count to allowlist with a reason someone can disagree with${listed ? '' : ' (--list-unclassified to print them)'}`,
      )
    }
    // A count whose noun sits further from it than one word is neither a finding nor a clean value:
    // it is a value this rule cannot judge. Counted, printed, and enforced only against a recorded
    // ceiling - a class nobody has ruled on must not turn main red, or it gets reverted and becomes
    // invisible again. This is the window rule's number; the block above is the name rule's, and they
    // count different sets, which is why both are printed rather than one being folded into the other.
    const windowUnclassified = Object.keys(unclassifiedFindings(ALL_AR, ALL_EN)).filter(
      (id) => !(id in allowlist),
    )
    const WINDOW_CEILING = join(root, 'scripts', 'plural-unclassified.json')
    const windowRecorded = existsSync(WINDOW_CEILING)
      ? JSON.parse(readFileSync(WINDOW_CEILING, 'utf8'))
      : null
    if (windowRecorded && typeof windowRecorded.ceiling === 'number') {
      if (windowUnclassified.length > windowRecorded.ceiling) {
        for (const id of windowUnclassified.slice(0, 20))
          console.error(`plural-unclassified: ${id}`)
        console.error(
          `plural: ${windowUnclassified.length} value(s) sit beside a counted noun this rule cannot classify, above the recorded ${windowRecorded.ceiling} - each one needs a plural block, or the rule needs widening; a name list is not the instrument`,
        )
        process.exit(1)
      }
      if (windowUnclassified.length < windowRecorded.ceiling)
        console.log(
          `plural: unclassified counts fell from ${windowRecorded.ceiling} to ${windowUnclassified.length}: lower scripts/plural-unclassified.json`,
        )
    } else {
      // The ceiling is the only thing that enforces the window rule, so an absent one left the rule
      // unenforced and the run green. Reported-and-not-enforced is the shape this repo keeps finding:
      // a measurement that did not happen read as a pass. It is a could-not-run (#7560, #7998).
      console.error(
        `plural: ${windowUnclassified.length} value(s) sit beside a counted noun this rule cannot classify, and no ceiling is recorded in scripts/plural-unclassified.json, so the window rule was not enforced - exit 2 is could-not-run, not a pass`,
      )
      process.exit(2)
    }
    // An allowlist entry whose key this run does not flag suppresses nothing: its reason describes a
    // string that was never reported. Printed on every run so it is a standing number rather than a
    // one-time observation. The names are a slice to look at, not a list to delete: a spent entry is
    // either a string that was fixed and whose entry can go, or a string this rule cannot see -
    // `path.bottleneck-threshold` was the second kind - and deleting that one would hide a defect the
    // gate never saw. The estimate that prompted this, and its error bar, are on `staleAllowlist`.
    const stale = staleAllowlist(allowlist, current)
    if (stale.length) {
      console.log(
        `plural: ${stale.length} of ${Object.keys(allowlist).length} allowlist entries suppress nothing in this tree - each is a reason written about a string this run did not flag`,
      )
      console.log(
        `plural: first few, in key order - a slice to look at, not a list to delete: ${stale.slice(0, 5).join(', ')}`,
      )
    }
    // Ratchet, armed when a run exists. A count of spent exemptions is only actionable against a
    // ceiling a real run measured; arming it on the replication above would record the replication's
    // errors as allowance. When such a run exists: write `{ "count": N }` to
    // scripts/plural-allowlist-stale.json and replace this comment with the comparison the
    // unclassified count already uses - a rise fails with exit 1, a fall asks for the file to be
    // lowered, and an absent file is exit 2 (could-not-run), never a pass.
    const { keys: pluralKeys, blocks: pluralBlocks } = pluralisedCounts(ALL_AR)
    console.log(
      `plural: ok (${scanned} values scanned, ${pluralKeys} keys, ${pluralBlocks} blocks pluralised, ${ids.length} baselined, ${Object.keys(allowlist).length} allowlisted, ${fixed.length} baseline entries no longer found, none new or changed)`,
    )
  }
}
