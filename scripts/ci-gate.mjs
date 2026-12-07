// The gate's decision, as a function so it can be tested: does this run prove anything, and did
// everything that ran pass?
//
// Run: node scripts/ci-gate.mjs   (reads RESULTS and EMPTY from the environment, exits 0 pass / 1 fail / 2 not run)
//
// Why it is a script and not five lines of shell in the workflow: on 2026-12-05 three pull request
// runs planned zero changed files - a title edit, a ready_for_review event, and a re-run - and each
// reported a passing gate. The unit and DOM jobs had skipped, the new test in the PR never executed,
// and the conclusion the merge path read was success. An empty plan verifying nothing must never be
// readable as a pass, and the only way to prove that is to test the decision rather than the YAML.

import { fileURLToPath } from 'node:url'

/** Jobs whose result is "ran and passed" or "correctly skipped because the plan did not need it". */
const PASSING = new Set(['success', 'skipped'])

/** Results that mean "nothing was decided", not "the code failed": a bulk cancel, a concurrency
 * cancel, or CI switched off all produce them, and no code caused any of them. */
const NOT_RUN = new Set(['cancelled', 'skipped', 'neutral'])

/** Exit codes: a caller that needs to know whether code passed can tell the three apart. */
export const EXIT = { pass: 0, fail: 1, notRun: 2 }

/**
 * @param {{results: Record<string, string>, empty: boolean}} input
 *   results: job name -> conclusion, as GitHub reports it for a `needs` context
 *   empty:   true when the plan resolved to zero changed files
 * @returns {{ok: boolean, state: 'pass' | 'fail' | 'not-run', reason: string}}
 *   state 'not-run' means no verdict: the run was cancelled or never planned. It is never ok, and it
 *   is never reported as a failure of the code either.
 */
export function gateVerdict({ results, empty }) {
  if (empty) {
    return {
      ok: false,
      state: 'fail',
      reason:
        'the plan resolved to zero changed files, so nothing was verified: this run cannot pass. ' +
        'It fails rather than skips, because GitHub counts a skipped required check as satisfied.',
    }
  }
  // A real failure wins over a cancellation: code that failed did fail.
  const failed = Object.entries(results)
    .filter(([, result]) => !PASSING.has(result) && !NOT_RUN.has(result))
    .map(([job]) => job)
  if (failed.length > 0) {
    const planner = failed.includes('changes') ? ' (the planner did not succeed)' : ''
    return { ok: false, state: 'fail', reason: `not successful: ${failed.join(', ')}${planner}` }
  }
  if (results.changes !== 'success') {
    return {
      ok: false,
      state: 'not-run',
      reason:
        `the planner did not run to success (${results.changes ?? 'missing'}), so nothing was ` +
        'verified and nothing failed: this is no verdict on the code',
    }
  }
  const stopped = Object.entries(results)
    .filter(([, result]) => result === 'cancelled' || result === 'neutral')
    .map(([job]) => job)
  if (stopped.length > 0) {
    return {
      ok: false,
      state: 'not-run',
      reason: `not run to completion: ${stopped.join(', ')}. No verdict on the code.`,
    }
  }
  return { ok: true, state: 'pass', reason: 'every job that ran succeeded' }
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
  console.log(`verdict: ${verdict.state}`)
  process.exit(
    verdict.state === 'pass' ? EXIT.pass : verdict.state === 'fail' ? EXIT.fail : EXIT.notRun,
  )
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
