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
import { CATALOGS } from '../packages/core/src/i18n/index.ts'
import { collectFindings, pluralisedCount, pluralisedCounts, regressions } from './plural-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'plural-baseline.json')
const ALLOWLIST = join(root, 'scripts', 'plural-allowlist.json')

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = collectFindings(CATALOGS.ar)
  const allowlist = existsSync(ALLOWLIST) ? JSON.parse(readFileSync(ALLOWLIST, 'utf8')) : {}
  const ids = Object.keys(current).filter((id) => !(id in allowlist))
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(ids.sort().map((id) => [id, current[id]]))
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    console.log(
      `plural baseline written: ${ids.length} findings (${pluralisedCount(CATALOGS.ar)} messages already pluralised, ${Object.keys(allowlist).length} allowlisted)`,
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
        'Select on the count with a plural block carrying all six Arabic categories, or allowlist the key with a reason.',
      )
      process.exit(1)
    }
    const fixed = Object.keys(baseline).filter((id) => !(id in current)).length
    const { keys: pluralKeys, blocks: pluralBlocks } = pluralisedCounts(CATALOGS.ar)
    console.log(
      `plural: ok (${pluralKeys} keys, ${pluralBlocks} blocks pluralised, ${ids.length} baselined, ${Object.keys(allowlist).length} allowlisted, ${fixed} baseline entries no longer found, none new or changed)`,
    )
  }
}
