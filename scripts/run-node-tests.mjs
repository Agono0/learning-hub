#!/usr/bin/env node
/**
 * `node --test` over an explicit file list, with the list checked and the count held to a floor.
 *
 * The exit code of `node --test a.test.mjs b.test.mjs` is not the gate it looks like. Two ways it
 * reports success while testing less than it says, both measured on this repo:
 *
 * 1. A path that does not exist is ignored as long as any other path runs. `node --test real.test.mjs
 *    gone.test.mjs` exits 0 and runs only the real file, so a renamed or deleted entry in a check
 *    script stays green. Only when every path is missing does node exit 1.
 * 2. A test file that contains no tests still reports one passing test, because node counts the file
 *    itself: `# tests 1 / # pass 1`. A file whose tests were all removed, or never written, passes.
 *
 * So the runner refuses to start when a listed path is missing (the rename), and fails when the pass
 * count drops under a floor the caller states (the emptied file). It reads the counts from TAP, and
 * an output with no summary is a failure rather than a pass on an absent count.
 *
 * The floor is required and has no default: a defaulted floor is a floor nobody chose. The caller
 * states the number, so it is in `package.json` next to the list where a reviewer sees whether it
 * moved. Nothing in the environment changes it.
 *
 * Usage: node scripts/run-node-tests.mjs --min-pass 79 <file...>
 * Exit 0 when the run met the floor, 1 when it did not, 2 on a usage error.
 */
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/** Listed paths that are not on disk. Pure, with `exists` injectable so the test needs no files. */
export function missingPaths(paths, exists = existsSync) {
  return paths.filter((path) => !exists(path))
}

/** The TAP summary counts as numbers. NaN when a line is absent, which is itself a failure. */
export function parseTap(output) {
  const read = (key) => {
    const found = (String(output ?? '').match(new RegExp(`^# ${key} (\\d+)$`, 'm')) ?? [])[1]
    return found === undefined ? NaN : Number(found)
  }
  return { pass: read('pass'), fail: read('fail') }
}

/**
 * The decision, separated from the process so it can be tested without spawning node.
 * `ok` is false for a missing path, a missing summary, any failing test, or too few passing tests.
 */
export function verdict({ missing = [], pass = NaN, fail = NaN, minPass }) {
  if (missing.length > 0) {
    return { ok: false, message: `listed test file(s) do not exist: ${missing.join(', ')}` }
  }
  if (Number.isNaN(pass) || Number.isNaN(fail)) {
    return { ok: false, message: 'no TAP summary in the output, so nothing was measured' }
  }
  if (fail > 0) {
    return { ok: false, message: `${fail} test(s) failed` }
  }
  if (pass < minPass) {
    return {
      ok: false,
      message: `${pass} tests passed, under the floor of ${minPass}: a listed file lost its tests, an entry stopped running, or the floor needs re-measuring for a list that changed - and that is a decision with a reason, not a number to lower`,
    }
  }
  return { ok: true, message: `${pass} tests passed, floor ${minPass}` }
}

/** `--min-pass N` out of the arguments, and the rest. `minPass` is null when absent or not a count. */
export function takeArgs(argv) {
  const paths = []
  let minPass = null
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--min-pass') {
      minPass = Number(argv[i + 1])
      i += 1
    } else {
      paths.push(argv[i])
    }
  }
  return { paths, minPass: Number.isInteger(minPass) && minPass >= 0 ? minPass : null }
}

function main() {
  const { paths, minPass } = takeArgs(process.argv.slice(2))
  if (minPass === null) {
    console.error(
      'run-node-tests: --min-pass <n> is required: the floor is a measured count the caller states, not a default',
    )
    process.exit(2)
  }
  if (paths.length === 0) {
    console.error('run-node-tests: no test paths given')
    process.exit(2)
  }
  // Printed on every run, before anything is measured: what this run claims to cover, and the floor.
  console.log(`run-node-tests: ${paths.length} file(s), floor ${minPass}`)
  for (const path of paths) console.log(`  ${path}`)

  const missing = missingPaths(paths)
  if (missing.length > 0) {
    console.error(`run-node-tests: ${verdict({ missing }).message}`)
    console.error(
      'A gate that lists a missing file runs less than it claims and still exits 0, so this fails instead.',
    )
    process.exit(1)
  }

  // NODE_TEST_CONTEXT is inherited when this runner is itself started by `node --test`, and it makes
  // the child speak the serialized protocol instead of TAP: no summary, so the count cannot be read
  // and a healthy run would look unmeasured.
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...paths], {
    encoding: 'utf8',
    env,
  })
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`
  const { pass, fail } = parseTap(output)
  const decision = verdict({ pass, fail, minPass })
  // The TAP summary lines, so a reader sees the numbers the verdict came from without opening TAP.
  for (const line of output
    .split('\n')
    .filter((l) => /^# (tests|pass|fail|cancelled|skipped|todo)/.test(l))) {
    console.log(line)
  }
  if (run.error) {
    console.error(`run-node-tests: could not run ${process.execPath}: ${run.error.message}`)
    process.exit(1)
  }
  if (!decision.ok) {
    console.error(`run-node-tests: ${decision.message}`)
    process.exit(1)
  }
  console.log(`run-node-tests: ${decision.message}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
