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
 * The baseline is a measurement, never a hand edit: `--write-baseline` produces it from the tree,
 * so a re-baseline is a diff a reviewer can read. Two rules keep the file from being the place a
 * regression is accepted:
 *
 *   every entry carries a reason      `reasons` maps each `METHOD /route` to the issue it was
 *                                    accepted under, the way `scripts/knip-baseline.json` pairs a
 *                                    category with its note. An entry with no reason is a finding:
 *                                    the file must say why the row is still there.
 *   the file may only shrink          the set in this file is compared with the set in the file at
 *                                    the MERGE BASE, not at `origin/main`. Comparing to
 *                                    `origin/main` stops working the moment a growth is merged
 *                                    (that is #5161's lesson for `check-route-bytes`); the merge
 *                                    base is the tree this branch actually starts from, so a pair
 *                                    added to this file is a finding in the same commit that adds
 *                                    it, which is the hole a reviewer measured on #5044.
 *
 * So the only legitimate re-baseline is a lowering, and `--write-baseline` records it without
 * anyone typing a number.
 *
 *   node scripts/check-key-route-ratchet.mjs
 *   node scripts/check-key-route-ratchet.mjs --root <checkout>     measure another tree
 *   node scripts/check-key-route-ratchet.mjs --base <ref>          the merge base to compare with
 *   node scripts/check-key-route-ratchet.mjs --write-baseline --reason '#4995'
 *                                                                  measure and write the file
 *   KEY_ROUTE_BASELINE=<path> node scripts/check-key-route-ratchet.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy, rowBounds } from './gen-key-route-policy.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = dirname(here)

/** The methods that change something. */
export const MUTATING = ['POST', 'PATCH', 'PUT', 'DELETE']

/** The generated table's word for "a key is admitted on identity alone". */
export const IDENTITY_ONLY = 'refuse'

/** Where the baseline lives, beside the other ratchets' baselines. */
export const BASELINE_FILE = 'scripts/key-route-ratchet-baseline.json'

/** The generated table, read at the merge base to tell a new write from a newly measured route. */
export const POLICY_FILE = 'apps/web/src/lib/key-route-policy.json'

/** `METHOD /route`, so a set difference is a difference of strings. */
const keyOf = (hit) => `${hit.method} ${hit.route}`

/** Every mutating method whose policy is the identity-only bucket, ordered by route then method. */
export function mutatingRefusals(routes) {
  const hits = []
  for (const [route, methods] of Object.entries(routes)) {
    for (const [method, policy] of Object.entries(methods)) {
      if (!MUTATING.includes(method)) continue
      // `refuse` alone is the identity-only bucket. `refuse:key-refused` is the opposite answer -
      // the method throws for every key before it asks anything (#5530) - so a prefix match would
      // count the strongest bound in the table as the hole this ratchet exists to measure.
      // A row is one bound or several; `refuse` is one of them or it is not there at all.
      if (!rowBounds(policy).includes(IDENTITY_ONLY)) continue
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

/** The pairs a baseline records, as `METHOD /route` strings. */
export function baselinePairs(baseline) {
  return Array.isArray(baseline?.mutating) ? baseline.mutating.slice() : []
}

/**
 * The pairs this file holds that the file at the merge base did not. Pure.
 *
 * `grew` is what the guard fails on: a baseline may lower itself (a fix removed a row), and may
 * never raise itself, because a raise is a new identity-only write accepted by editing a JSON file
 * in the same commit that introduced it. `base === null` means there was no file at the merge base
 * (this is the first landing), so nothing is compared and the caller says so.
 *
 * `unmeasured` is the exemption, and it is narrow on purpose: a pair whose row in the table at the
 * merge base was `none`/`unrecognised` is not a new arrival, because the generator could not classify
 * the route then and measuring it is what the baseline records. Anything else - a pair absent from
 * the merge base, or one that read a capability there and reads `refuse` now - is a raise, and a
 * raise is exactly what this guard exists to refuse. Those pairs are returned as `measured` so the
 * run can name them instead of folding them into a pass.
 */
export function baselineGrowth(baseline, base, unmeasured = []) {
  if (base === null) return { compared: false, grew: [], measured: [] }
  const before = new Set(baselinePairs(base))
  const exempt = new Set(unmeasured)
  const raised = baselinePairs(baseline).filter((key) => !before.has(key))
  const grew = raised.filter((key) => !exempt.has(key)).sort()
  const measured = raised.filter((key) => exempt.has(key)).sort()
  return { compared: true, grew, measured }
}

/** Pairs with no issue recorded against them: the file must say why each row is still there. */
export function reasonGaps(baseline) {
  const reasons = baseline?.reasons ?? {}
  return baselinePairs(baseline)
    .filter((key) => typeof reasons[key] !== 'string' || reasons[key].trim() === '')
    .sort()
}

/** The baseline body for a measurement, with the reasons the old file already recorded. */
export function baselineBody(pairs, measuredAt, previous, reason) {
  const reasons = {}
  const before = previous?.reasons ?? {}
  for (const key of pairs) reasons[key] = before[key] ?? reason
  return {
    $comment:
      "Generated by `node scripts/check-key-route-ratchet.mjs --write-baseline --reason '#issue'`. The mutating route-methods (POST, PATCH, PUT, DELETE) whose generated policy is 'refuse' - a key admitted on identity alone - when this was measured at the sha below. scripts/check-key-route-ratchet.mjs compares the SET: a pair present in the tree and absent here is a finding, even when another pair left and the number is unchanged. `reasons` records the issue each pair was accepted under. The file may only shrink: a pair this file holds and the file at the merge base did not is a finding in the commit that added it, unless the table at the merge base could not classify that route (`none`/`unrecognised`) - measuring an unmeasured route is not a new write, and the run names those pairs separately.",
    measuredAt,
    count: pairs.length,
    mutating: pairs,
    reasons,
  }
}

/** The baseline committed at the merge base with `ref`, or null when there is none to read. */
function baselineAtMergeBase(root, ref) {
  let mergeBase = ''
  try {
    mergeBase = execFileSync('git', ['-C', root, 'merge-base', 'HEAD', ref], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return { sha: null, baseline: null }
  }
  if (!mergeBase) return { sha: null, baseline: null }
  // The file may not exist at the merge base (the first landing of this gate), and that is a
  // different fact from having no merge base at all: the sha still names the tree measured from.
  try {
    const raw = execFileSync('git', ['-C', root, 'show', `${mergeBase}:${BASELINE_FILE}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return { sha: mergeBase, baseline: JSON.parse(raw) }
  } catch {
    return { sha: mergeBase, baseline: null }
  }
}

/** The generated table committed at the merge base, so a pair's earlier verdict can be read. */
function policyAtMergeBase(root, ref) {
  const at = baselineAtMergeBase(root, ref)
  if (!at.sha) return { sha: null, routes: null }
  try {
    const raw = execFileSync('git', ['-C', root, 'show', `${at.sha}:${POLICY_FILE}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    return { sha: at.sha, routes: JSON.parse(raw).routes ?? null }
  } catch {
    return { sha: at.sha, routes: null }
  }
}

/**
 * The pairs that read `none`/`unrecognised` at the merge base: the routes the generator could not
 * classify then. Measuring one is not accepting a new write, which is why the growth guard exempts
 * them and names them separately.
 */
export function unmeasuredAtBase(routes, pairs) {
  if (!routes) return []
  const out = []
  for (const key of pairs) {
    const [method, ...rest] = key.split(' ')
    const path = rest.join(' ')
    const row = routes[path]?.[method]
    if (row === 'none' || row === 'unrecognised') out.push(key)
  }
  return out
}

function main() {
  const argv = process.argv.slice(2)
  const flag = (name) => {
    const at = argv.indexOf(name)
    return at >= 0 ? (argv[at + 1] ?? '') : null
  }
  const root = resolve(flag('--root') ?? process.env.LH_GATE_ROOT ?? REPO_ROOT)
  const baselinePath = resolve(process.env.KEY_ROUTE_BASELINE ?? join(root, BASELINE_FILE))
  const baseRef = flag('--base') ?? 'origin/main'
  const writing = argv.includes('--write-baseline')
  const reason = flag('--reason')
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

  const pairs = mutatingRefusals(built.routes).map(keyOf)
  const atBase = baselineAtMergeBase(root, baseRef)

  if (writing) {
    // The write path is the only way the file is produced, and it refuses to invent a reason: a
    // pair the old file did not hold needs one from the command line, so the acceptance is named.
    const previous = existsSync(baselinePath)
      ? JSON.parse(readFileSync(baselinePath, 'utf8'))
      : { mutating: [], reasons: {} }
    const before = new Set(baselinePairs(previous))
    const arriving = pairs.filter((key) => !before.has(key))
    const unstated = arriving.filter((key) => (previous?.reasons ?? {})[key] === undefined)
    if (unstated.length > 0 && (!reason || reason.trim() === '')) {
      console.log(
        `key-route ratchet: ${unstated.length} pair(s) would arrive with no reason sha=${short(sha)}`,
      )
      for (const key of unstated) console.log(`  + ${key}`)
      console.log(
        "  pass --reason '#issue' so each arrival is recorded, or name a capability on the",
      )
      console.log('  route: the baseline is not where a new identity-only write is accepted')
      return 2
    }
    const body = baselineBody(pairs, atBase.sha ?? sha, previous, reason ?? '')
    writeFileSync(baselinePath, `${JSON.stringify(body, null, 2)}\n`)
    console.log(
      `key-route ratchet: wrote ${baselinePath} count=${body.count} measured-at=${short(body.measuredAt)}`,
    )
    for (const key of arriving) console.log(`  + ${key}   ${body.reasons[key]}`)
    const gone = [...before].filter((key) => !pairs.includes(key)).sort()
    for (const key of gone) console.log(`  - ${key}   no longer identity-only`)
    return 0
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

  // The file may only shrink. Compared with the file at the merge base, so a pair added to the
  // baseline in the same commit that adds the route is a finding here rather than a quiet accept.
  const atBasePolicy = policyAtMergeBase(root, baseRef)
  const exempt = unmeasuredAtBase(
    atBasePolicy.routes,
    baselinePairs(baseline).filter((key) => !baselinePairs(atBase.baseline ?? {}).includes(key)),
  )
  const growth = baselineGrowth(baseline, atBase.baseline, exempt)
  if (growth.measured.length > 0) {
    console.log(
      `  ${growth.measured.length} baseline pair(s) were unmeasured at the merge base ${short(atBasePolicy.sha)} and are recorded now:`,
    )
    for (const key of growth.measured.slice(0, 5)) console.log(`  ~ ${key}`)
    if (growth.measured.length > 5) console.log(`  ... and ${growth.measured.length - 5} more`)
  }
  if (growth.grew.length > 0) {
    console.log(`  the baseline grew against the merge base ${short(atBase.sha)}:`)
    const reasons = baseline.reasons ?? {}
    for (const key of growth.grew)
      console.log(
        `  + ${key}   ${typeof reasons[key] === 'string' ? reasons[key] : 'no reason recorded'}`,
      )
    console.log(
      '  a new identity-only write is not accepted by editing this file: name a capability on the',
    )
    console.log('  route, or call a helper that reads the key scopes. Lowering is the only write.')
    return 1
  }
  if (growth.compared) {
    console.log(`  the baseline did not grow against the merge base ${short(atBase.sha)}`)
  } else {
    console.log(`  no baseline at the merge base of ${baseRef}: growth was not compared`)
  }

  const gaps = reasonGaps(baseline)
  if (gaps.length > 0) {
    console.log(`  ${gaps.length} baseline pair(s) with no reason recorded:`)
    for (const key of gaps.slice(0, 10)) console.log(`  ? ${key}`)
    if (gaps.length > 10) console.log(`  ... and ${gaps.length - 10} more`)
    console.log("  every row says which issue accepted it: run --write-baseline --reason '#issue'")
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
