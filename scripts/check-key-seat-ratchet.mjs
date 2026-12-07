#!/usr/bin/env node
/**
 * Fail when a MUTATING route-method admits an API key with no capability named.
 *
 * This replaces `check-key-route-ratchet.mjs`, which measured the bucket `refuse` - "a key is
 * admitted on identity alone". That bucket inverted when `apps/web/src/lib/key-route-policy.json`
 * split its subject: a key is admitted at identity and refused at the END of the request unless
 * something marked it (`apps/web/src/lib/api.ts:419`, `key_route_ungated`), so `refuse` in the key
 * column now means "no key reaches this method". Counting refused writes would have counted safety
 * as a violation, and raising the old baseline to fit would have been the moment the ratchet stopped
 * being one. The old file is gone rather than re-baselined; this one measures the quantity the old
 * one was reaching for.
 *
 * What that quantity is, in the table's own words: a mutating method whose KEY verdict is `seat` -
 * something checked the caller's seat or workspace pin, and nothing named a capability. The key is
 * then treated as its owner and the scopes it was minted with bound nothing. A capability the table
 * cannot name at the call site (`capability`, no name) is not this finding: the handler does bound
 * the key, and the name is one import away from the call site rather than absent.
 *
 * How it decides, against `scripts/key-seat-ratchet-baseline.json`: the baseline is the list of
 * `METHOD /route` pairs that were seat-only when it was measured, and the criterion is the SET, not
 * the number. A count passes a swap, and a swap is how a regression hides behind a fix. So:
 *
 *   a pair present now and absent from the baseline   a finding. Exit 1, and every such pair is
 *                                                    printed by name.
 *   every pair still present, some gone               a pass, and it says the baseline can be
 *                                                    lowered to the number measured now.
 *   nothing moved                                     a pass.
 *
 * The baseline records the sha and the command it was measured with as well as the list, and the
 * number must equal the list's length or nothing is compared: that invariant is what keeps a hand
 * edit to one of them from going unnoticed. The number is a recorded measurement, never the
 * criterion. It may only shrink: a pair this file holds and the file at the merge base did not is a
 * finding in the commit that added it.
 *
 * Exit codes are this repo's convention: 0 pass, 1 finding, 2 could not run (no `apps/web/app`, a
 * table that could not be built, a scan that found no route methods, or a baseline whose number and
 * list disagree - nothing was compared in any of those).
 *
 *   node scripts/check-key-seat-ratchet.mjs
 *   node scripts/check-key-seat-ratchet.mjs --root <checkout>     measure another tree
 *   node scripts/check-key-seat-ratchet.mjs --base <ref>          the merge base to compare with
 *   node scripts/check-key-seat-ratchet.mjs --write-baseline --reason '#issue'
 *                                                                 measure and write the file
 *   KEY_SEAT_BASELINE=<path> node scripts/check-key-seat-ratchet.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy } from './gen-key-route-policy.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)

/** The methods that change something. A read on a seat alone is a smaller thing than a write. */
export const MUTATING = ['POST', 'PATCH', 'PUT', 'DELETE']

/** The key column's word for "a key is admitted, and nothing named a capability". */
export const SEAT_ONLY = 'seat'

/** Where the baseline lives, beside the other ratchets' baselines. */
export const BASELINE_FILE = 'scripts/key-seat-ratchet-baseline.json'

/** `METHOD /route`, so a set difference is a difference of strings. */
const keyOf = (hit) => `${hit.method} ${hit.route}`

/** Every mutating method whose KEY verdict is `seat`, ordered by route then method. */
export function mutatingSeatKeys(routes) {
  const hits = []
  for (const [route, methods] of Object.entries(routes)) {
    for (const [method, entry] of Object.entries(methods)) {
      if (!MUTATING.includes(method)) continue
      if (!String(entry?.key ?? '').startsWith(SEAT_ONLY)) continue
      hits.push({ route, method })
    }
  }
  return hits.sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method))
}

/**
 * The tree against the baseline. Pure.
 *
 * `verdict` is 'added' when a pair is present now and absent from the baseline (a swap included),
 * 'lower' when the baseline holds pairs the tree no longer has, and 'level' otherwise.
 */
export function compare(current, baseline) {
  const now = current.map(keyOf)
  const before = (baseline.mutating ?? []).slice()
  const nowSet = new Set(now)
  const beforeSet = new Set(before)
  const added = now.filter((key) => !beforeSet.has(key)).sort()
  const cleared = before.filter((key) => !nowSet.has(key)).sort()
  return {
    count: now.length,
    baselineCount: baseline.count,
    added,
    cleared,
    consistent: Array.isArray(baseline.mutating) && before.length === baseline.count,
    verdict: added.length > 0 ? 'added' : cleared.length > 0 ? 'lower' : 'level',
  }
}

/** A pair the baseline records with no issue behind it. */
export function reasonGaps(baseline) {
  return (baseline.mutating ?? []).filter((key) => !baseline.reasons?.[key])
}

/**
 * The pairs the baseline holds that the file at `base` did not: the "may only shrink" rule.
 * A tree with no git, or a ref git cannot resolve, compares nothing and says so.
 */
export function baselineGrowth(baseline, base, root = REPO_ROOT) {
  if (!base) return { checked: false, grown: [] }
  const path = BASELINE_FILE
  let before
  try {
    before = JSON.parse(
      execFileSync('git', ['-C', root, 'show', `${base}:${path}`], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    )
  } catch {
    // The file did not exist at the base: every pair it holds now is new, which is exactly the
    // growth this rule is about.
    return { checked: true, grown: (baseline.mutating ?? []).slice().sort() }
  }
  const beforeSet = new Set(before.mutating ?? [])
  return {
    checked: true,
    grown: (baseline.mutating ?? []).filter((key) => !beforeSet.has(key)).sort(),
  }
}

/** The commit the tree is at, or null when it is not a git checkout (a scratch tree in a test). */
export function shaOf(root) {
  try {
    return execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
  }
}

const short = (sha) => (sha ? sha.slice(0, 8) : 'unavailable')

function flag(name, argv) {
  const at = argv.indexOf(name)
  return at === -1 ? null : (argv[at + 1] ?? null)
}

function main(argv = process.argv.slice(2)) {
  const root = resolve(flag('--root', argv) ?? REPO_ROOT)
  const base = flag('--base', argv)
  const write = argv.includes('--write-baseline')
  const reason = flag('--reason', argv)
  const baselinePath = process.env.KEY_SEAT_BASELINE
    ? resolve(process.env.KEY_SEAT_BASELINE)
    : join(root, BASELINE_FILE)

  if (!existsSync(join(root, 'apps/web/app'))) {
    console.error(`key-seat-ratchet: no apps/web/app under ${root}, so nothing was scanned`)
    return 2
  }
  let routes
  try {
    ;({ routes } = buildKeyRoutePolicy(root))
  } catch (error) {
    console.error(`key-seat-ratchet: the table could not be built: ${error.message}`)
    return 2
  }
  const methods = Object.values(routes).reduce((n, ms) => n + Object.keys(ms).length, 0)
  if (methods === 0) {
    console.error('key-seat-ratchet: the scan found no route methods, so nothing was compared')
    return 2
  }
  const current = mutatingSeatKeys(routes)
  const sha = shaOf(root)

  if (write) {
    if (!reason) {
      console.error('key-seat-ratchet: --write-baseline needs --reason #issue')
      return 2
    }
    const body = {
      $comment:
        "Generated by `node scripts/check-key-seat-ratchet.mjs --write-baseline --reason '#issue'`. The mutating route-methods (POST, PATCH, PUT, DELETE) whose generated KEY verdict is `seat` - an API key admitted with no capability named - when this was measured at the sha below. The set is compared, not the number: a pair present in the tree and absent here is a finding, even when another pair left. The file may only shrink.",
      measuredAt: sha,
      command: 'node scripts/check-key-seat-ratchet.mjs --write-baseline --reason <issue>',
      count: current.length,
      mutating: current.map(keyOf),
      reasons: Object.fromEntries(current.map((hit) => [keyOf(hit), reason])),
    }
    writeFileSync(baselinePath, `${JSON.stringify(body, null, 2)}\n`)
    console.log(
      `key-seat-ratchet: wrote ${baselinePath} with ${current.length} pair(s) measured at ${short(sha)}`,
    )
    return 0
  }

  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    console.error(`key-seat-ratchet: ${baselinePath} is missing or not JSON. Run: --write-baseline`)
    return 2
  }
  const result = compare(current, baseline)
  if (!result.consistent) {
    console.error(
      `key-seat-ratchet: the baseline records ${result.baselineCount} but lists ${(baseline.mutating ?? []).length}, so nothing was compared`,
    )
    return 2
  }
  const gaps = reasonGaps(baseline)
  if (gaps.length > 0) {
    console.error(`key-seat-ratchet: ${gaps.length} baseline pair(s) carry no reason:\n  ${gaps.join('\n  ')}`)
    return 1
  }
  const growth = baselineGrowth(baseline, base, root)
  if (growth.grown.length > 0) {
    console.error(
      `key-seat-ratchet: ${growth.grown.length} pair(s) were added to the baseline since ${base}:\n  ${growth.grown.join('\n  ')}`,
    )
    return 1
  }
  const summary = `key-seat-ratchet: ${result.count} mutating method(s) admit a key on a seat alone, baseline ${result.baselineCount}, at ${short(sha)}`
  if (result.added.length > 0) {
    console.error(`${summary} - FINDING`)
    for (const key of result.added) console.error(`  ${key} admits an API key with no capability named`)
    return 1
  }
  console.log(
    result.verdict === 'lower'
      ? `${summary} - lower it to ${result.count}: ${result.cleared.join(', ')}`
      : summary,
  )
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main())
