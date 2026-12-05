// The gate's decision, as a function so it can be tested: does this run prove anything, and did
// everything that ran pass?
//
// Run: node scripts/ci-gate.mjs   (reads RESULTS and EMPTY from the environment, exits 0 pass / 1 fail)
//
// Why it is a script and not five lines of shell in the workflow: on 2026-12-05 three pull request
// runs planned zero changed files - a title edit, a ready_for_review event, and a re-run - and each
// reported a passing gate. The unit and DOM jobs had skipped, the new test in the PR never executed,
// and the conclusion the merge path read was success. An empty plan verifying nothing must never be
// readable as a pass, and the only way to prove that is to test the decision rather than the YAML.

import { fileURLToPath } from 'node:url'

/** Jobs whose result is "ran and passed" or "correctly skipped because the plan did not need it". */
const PASSING = new Set(['success', 'skipped'])

/**
 * @param {{results: Record<string, string>, empty: boolean}} input
 *   results: job name -> conclusion, as GitHub reports it for a `needs` context
 *   empty:   true when the plan resolved to zero changed files
 * @returns {{ok: boolean, reason: string}}
 */
export function gateVerdict({ results, empty }) {
  if (empty) {
    return {
      ok: false,
      reason:
        'the plan resolved to zero changed files, so nothing was verified: this run cannot pass. ' +
        'It is skipped rather than failed - a title edit verifies the title, not the code.',
    }
  }
  const cancelled = Object.entries(results)
    .filter(([, result]) => result === 'cancelled')
    .map(([job]) => job)
  if (results.changes === 'cancelled') {
    // A cancelled planner means a newer event superseded this run before it planned anything: no
    // compiler and no test ran. It still cannot pass, but it must not read as a defect in the code.
    return {
      ok: false,
      reason:
        'the planner was cancelled (a newer run superseded this one), so no check ran on this head. ' +
        'This is not a code failure: read the newest run for this commit, or re-run this one. ' +
        `cancelled: ${cancelled.join(', ')}`,
    }
  }
  if (results.changes !== 'success') {
    return { ok: false, reason: 'the planner did not succeed, so nothing can be trusted as skipped' }
  }
  const bad = Object.entries(results)
    .filter(([, result]) => !PASSING.has(result))
    .map(([job]) => job)
  if (bad.length > 0) return { ok: false, reason: `not successful: ${bad.join(', ')}` }
  return { ok: true, reason: 'every job that ran succeeded' }
}

function main() {
  const raw = process.env.RESULTS ?? '{}'
  let results
  try {
    const parsed = JSON.parse(raw)
    results = Object.fromEntries(
      Object.entries(parsed).map(([job, value]) => [job, String(value?.result ?? value)]),
    )
  } catch {
    console.error(`Could not read the job results: ${raw}`)
    process.exit(1)
  }
  for (const [job, result] of Object.entries(results)) console.log(`${job}: ${result}`)
  const verdict = gateVerdict({ results, empty: process.env.EMPTY === 'true' })
  console.log(verdict.reason)
  process.exit(verdict.ok ? 0 : 1)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
