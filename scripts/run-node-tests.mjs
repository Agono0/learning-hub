#!/usr/bin/env node
/**
 * `node --test` with the file list checked first and the pass count held to a floor.
 *
 * Two phantoms, both measured on this repo, make a bare `node --test <list>` a gate that can be
 * green without running what it claims:
 *
 * 1. A path that does not exist is silently dropped. `node --test a.test.mjs gone.test.mjs` runs
 *    `a.test.mjs` and exits 0 - the missing path is only an error when it is the only path given.
 *    So a list with one renamed entry still reports green.
 * 2. A test file that contains no tests still reports one passing test, because node counts the
 *    file itself. A file that lost its tests - or never had any - reports `pass 1`, exit 0.
 *
 * So the exit code is not the gate. This asserts every listed path exists before handing the list
 * to the runner, and then requires the run's pass count to reach a floor recorded from a real run.
 * It is a thin wrapper on purpose: the runner still decides what a passing test is.
 */
import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/**
 * The number of passing tests the `check:tooling` list produces, and the floor a run must meet.
 *
 * 80 = 55 + 13 + 12, measured rather than assumed:
 *   55  the seven paths the list carried before this branch, measured on node v22.23.5
 *   13  scripts/check-commit-identity.test.mjs
 *   12  scripts/run-node-tests.test.mjs (its own tests count like any other file's)
 *
 * Re-measure whenever the list changes, and write the new number here with what changed:
 *   npm run -s check:tooling | tail -8        # the `pass N` line is the floor
 * Raising it when tests are added is the point. Lowering it to clear a red is the one thing that
 * must not happen: a red here means the gate ran less than it lists, so the answer is the missing
 * tests, not the number. No environment variable changes it; a subset run says so out loud with
 * --min-pass.
 */
export const MIN_PASS = 80

/** The paths in `paths` that are not there. Pure, so the test drives it with values. */
export function missingPaths(paths) {
  return paths.filter((path) => !existsSync(path))
}

/**
 * The environment for the child run. `NODE_TEST_CONTEXT` is set by the test runner in the process
 * a test spawns from, and an inherited value makes a nested `node --test` behave as a child of the
 * outer run rather than a run of its own - a failing file can then exit 0. A gate has to start from
 * a clean runner, so the variable does not cross this boundary.
 */
export function childEnv(env) {
  const clean = { ...env }
  delete clean.NODE_TEST_CONTEXT
  return clean
}

/**
 * The `pass N` count in a test run's output, or null when the output does not carry one. Reads both
 * the spec reporter's `ℹ pass 73` and the TAP reporter's `# pass 73`, and takes the last, which is
 * the summary rather than a nested subtest.
 */
export function passCount(output) {
  const found = [...String(output ?? '').matchAll(/^[ \t]*(?:ℹ|#) pass (\d+)[ \t]*$/gm)]
  return found.length === 0 ? null : Number(found[found.length - 1][1])
}

/** `--min-pass N` out of the arguments, and the rest. Null when the value is not a count. */
export function takeMinPass(argv) {
  const at = argv.indexOf('--min-pass')
  if (at < 0) return { minPass: MIN_PASS, paths: argv }
  const value = Number(argv[at + 1])
  const paths = [...argv.slice(0, at), ...argv.slice(at + 2)]
  if (!Number.isInteger(value) || value < 0) return { minPass: null, paths }
  return { minPass: value, paths }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { minPass, paths } = takeMinPass(process.argv.slice(2))
  if (minPass === null) {
    console.error('run-node-tests: --min-pass needs a whole number, e.g. --min-pass 55')
    process.exit(2)
  }
  if (paths.length === 0) {
    console.error('usage: node scripts/run-node-tests.mjs [--min-pass N] <test-file> [<test-file> ...]')
    process.exit(2)
  }
  const missing = missingPaths(paths)
  if (missing.length > 0) {
    console.error(
      [
        `run-node-tests: ${missing.length} listed test file(s) do not exist:`,
        ...missing.map((path) => `  ${path}`),
        'A gate that lists a missing file runs less than it claims and still exits 0, so this fails instead.',
      ].join('\n'),
    )
    process.exit(1)
  }
  // Captured and re-emitted rather than inherited, so the runner's own output can be read by the
  // test that drives it; `stdio: 'inherit'` gives a parent test an empty string either way.
  const result = spawnSync(process.execPath, ['--test', ...paths], {
    encoding: 'utf8',
    env: childEnv(process.env),
  })
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  if (result.error) {
    console.error(`run-node-tests: could not run ${process.execPath}: ${result.error.message}`)
    process.exit(1)
  }
  if (result.status !== 0) process.exit(result.status ?? 1)
  const passes = passCount(result.stdout)
  if (passes === null) {
    console.error(
      `run-node-tests: could not read a pass count from the run, so the floor of ${minPass} cannot be checked. This fails rather than assuming the run was whole.`,
    )
    process.exit(1)
  }
  if (passes < minPass) {
    console.error(
      [
        `run-node-tests: ${passes} test(s) passed, below the floor of ${minPass}.`,
        'A test file that lost its tests still reports one pass, so the count is the only check that sees it.',
        'Either the list lost a file, a file lost its tests, or the floor needs re-measuring for a list that changed - and that is a decision with a reason, not a number to lower.',
      ].join('\n'),
    )
    process.exit(1)
  }
  console.log(`run-node-tests: ${passes} passed, floor ${minPass}`)
}
