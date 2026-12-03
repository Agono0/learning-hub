#!/usr/bin/env node
/**
 * `node --test` with the file list checked first.
 *
 * `node --test a.test.mjs b.test.mjs` where `b.test.mjs` does not exist runs `a.test.mjs` and exits
 * 0. The missing path is silently dropped, so a gate that lists a deleted file, or a file another
 * branch has not landed yet, reports green while running less than it claims. That is the shape of
 * every bad gate: it runs, it reports nothing, it exits zero.
 *
 * This asserts every path exists before handing the list to the runner, and fails with the missing
 * paths named. It is a thin wrapper on purpose - the runner still decides what a passing test is.
 */
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/** The paths in `paths` that are not there. Pure, so the test drives it with values. */
export function missingPaths(paths) {
  return paths.filter((path) => !existsSync(path))
}

/**
 * The environment for the child run. `NODE_TEST_CONTEXT` is set by the test runner in the process
 * that a test spawns things from, and an inherited value makes a nested `node --test` behave as a
 * child of the outer run rather than a run of its own - a failing file can then exit 0. A gate
 * has to start from a clean runner, so the variable does not cross this boundary.
 */
export function childEnv(env) {
  const clean = { ...env }
  delete clean.NODE_TEST_CONTEXT
  return clean
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const paths = process.argv.slice(2)
  if (paths.length === 0) {
    console.error('usage: node scripts/run-node-tests.mjs <test-file> [<test-file> ...]')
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
  process.exit(result.status ?? 1)
}
