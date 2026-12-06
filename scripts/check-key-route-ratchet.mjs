#!/usr/bin/env node
/**
 * Fail when a MUTATING route-method that answers an API key on identity alone arrives.
 *
 * `requirePrincipal` admits a key by resolving who is asking. When the call names no capability and
 * the handler calls no helper that reads the key's scopes or refuses the key, the key is then treated
 * as its owner: the owner's seat decides the rest, and the scopes it was minted with bound nothing.
 * `scripts/gen-key-route-policy.mjs` already classifies every route that way, and its own header
 * defines the bucket: `refuse` is "the method resolves an identity and nothing reads the key's
 * scopes". `apps/web/tests/key-route-policy.test.ts` keeps the generated table current.
 *
 * Neither of those is a bound. The table is a description of what the handlers do today, so a new
 * route can land in the bucket, or a helper can be removed from an old one, and every gate stays
 * green. That is the defect this file fixes, and it fixes the class rather than the instances.
 *
 * What it counts: POST, PATCH, PUT and DELETE methods whose policy is `refuse`. A read on identity
 * alone is a smaller thing than a write, and counting both together would let one class hide the
 * other's growth. `GET` and `HEAD` are therefore not this ratchet's question. *
 * How it decides, against `scripts/key-route-ratchet-baseline.json`: the baseline is the list of
 * `METHOD /route` pairs that were identity-only when it was measured, and the criterion is the SET,
 * not the number. A count passes a swap, and a swap is how a regression hides behind a fix: close one
 * identity-only write and open another in the same batch, and the number holds while the ratchet says
 * nothing. So:
 *
 *   a pair present now and absent from the baseline   a finding. Exit 1, and every such pair is
 *                                                    printed by name - a swap at the same count is
 *                                                    included, because the pair is what matters.
 *   every pair still present, some gone               a pass, and it says the baseline can be
 *                                                    lowered to the number measured now, so a fix
 *                                                    does not have to edit this file.
 *   nothing moved                                     a pass.
 *
 * The baseline records the number as well as the list, and the number must equal the list's length or
 * nothing is compared: that invariant is what keeps a hand edit to one of them from going unnoticed.
 * The number is a recorded measurement, never the criterion.
 *
 * The run prints the count, the baseline count and the sha it compared, so a pass cannot be confused
 * with a comparison that saw nothing.
 *
 * Exit codes are this repo's convention: 0 pass, 1 finding, 2 could not run (no `apps/web/app`, a
 * table that could not be built, a scan that found no route methods, or a baseline whose number and
 * list disagree - nothing was compared in any of those).
 *
 *   node scripts/check-key-route-ratchet.mjs
 *   node scripts/check-key-route-ratchet.mjs --root <checkout>     measure another tree
 *   KEY_ROUTE_BASELINE=<path> node scripts/check-key-route-ratchet.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy } from './gen-key-route-policy.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)

/** The methods that change something. */
export const MUTATING = ['POST', 'PATCH', 'PUT', 'DELETE']

/** The generated table's word for "a key is admitted on identity alone". */
export const IDENTITY_ONLY = 'refuse'

/** Where the baseline lives, beside the other ratchets' baselines. */
export const BASELINE_FILE = 'scripts/key-route-ratchet-baseline.json'

/** `METHOD /route`, so a set difference is a difference of strings. */
const keyOf = (hit) => `${hit.method} ${hit.route}`

/** Every mutating method whose policy is the identity-only bucket, ordered by route then method. */
export function mutatingRefusals(routes) {
  const hits = []
  for (const [route, methods] of Object.entries(routes)) {
    for (const [method, policy] of Object.entries(methods)) {
      if (!MUTATING.includes(method)) continue
      if (policy.split(':')[0] !== IDENTITY_ONLY) continue
      hits.push({ route, method })
    }
  }
  return hits.sort((a, b) => a.route.localeCompare(b.route) || a.method.localeCompare(b.method))
}

/**
 * The tree against the baseline. Pure.
 *
 * `verdict` is 'added' when a pair is present now and absent from the baseline (a swap included),
 * 'lower' when the baseline holds pairs the tree no longer has, and 'level' otherwise. `added` and
 * `cleared` are `METHOD /route` strings, and `added` is what makes a failure name its cause.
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

function main() {
  const argv = process.argv.slice(2)
  const at = argv.indexOf('--root')
  const root = resolve(at >= 0 ? (argv[at + 1] ?? '') : (process.env.LH_GATE_ROOT ?? REPO_ROOT))
  const baselinePath = resolve(process.env.KEY_ROUTE_BASELINE ?? join(root, BASELINE_FILE))
  const sha = shaOf(root)

  if (!existsSync(join(root, 'apps/web/app'))) {
    console.log(`key-route ratchet: no apps/web/app under ${root} sha=${short(sha)}`)
    console.log('  nothing was compared: this is not a checkout of this repo')
    return 2
  }

  let built
  try {
    built = buildKeyRoutePolicy(root)
  } catch (err) {
    console.log(`key-route ratchet: the table could not be built at sha=${short(sha)}`)
    console.log(`  ${err instanceof Error ? err.message : String(err)}`)
    return 2
  }
  if (built.counts.methods === 0) {
    console.log(`key-route ratchet: the scan found no route methods at sha=${short(sha)}`)
    console.log('  nothing was compared: an empty scan is not a pass')
    return 2
  }

  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch (err) {
    console.log(`key-route ratchet: no readable baseline at ${baselinePath} sha=${short(sha)}`)
    console.log(`  ${err instanceof Error ? err.message : String(err)}`)
    return 2
  }

  const result = compare(mutatingRefusals(built.routes), baseline)
  if (!result.consistent) {
    console.log(`key-route ratchet: the baseline disagrees with itself sha=${short(sha)}`)
    console.log(
      `  count says ${result.baselineCount}, the list holds ${(baseline.mutating ?? []).length}; nothing was compared`,
    )
    return 2
  }

  const line = `key-route ratchet: count=${result.count} baseline=${result.baselineCount} sha=${short(sha)} measured-at=${short(baseline.measuredAt)}`
  console.log(line)

  if (result.verdict === 'added') {
    for (const key of result.added)
      console.log(`  + ${key}   a mutating route method that reads nothing of the key's scopes`)
    console.log(
      '  a pair the baseline does not hold may not arrive, even when another one left: the set is the',
    )
    console.log(
      "  criterion, so name a capability on requirePrincipal, or call a helper that reads the key's",
    )
    console.log('  scopes or refuses a key (pageScope, requireKeyHolds, requireSessionPrincipal)')
    return 1
  }

  for (const key of result.cleared) console.log(`  - ${key}   no longer identity-only`)
  if (result.verdict === 'lower') {
    console.log(
      `  ${result.count} now against ${result.baselineCount} in the baseline: it can be lowered to ${result.count}`,
    )
  }
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main())
