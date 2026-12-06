#!/usr/bin/env node
/**
 * check-test-collection.mjs — run a vitest project and say, in the run's own words, how many of the
 * files it selected actually collected.
 *
 * Why. A file that fails to collect makes vitest exit 1, so the job is red — but the line a person
 * quotes is the test count, and that line reads green: `Test Files 1 failed | 30 passed (31)` next
 * to `Tests 238 passed (238)`. Two files were absent from the suite and nothing said so (#3047).
 *
 * A count of the test files the tree holds cannot catch that: the file that failed to collect is
 * still a file in the tree, so the tree count does not move. `check-test-hygiene.mjs`'s rule 4 is
 * that count, and it answers a different question (the suite did not shrink on disk). Only the
 * runner knows which files it selected — on a `--changed` run that set is the import graph of the
 * diff, not a glob — so the runner is asked, through its own JSON report.
 *
 * Usage:
 *   node scripts/check-test-collection.mjs --config apps/web/vitest.dom.config.ts [vitest args...]
 *   node scripts/check-test-collection.mjs --report <json>     # read a report, run nothing
 *
 * Everything this script does not recognise is passed to `vitest run` unchanged, so
 * `bun run --filter @learning-hub/web test:dom --changed "$CI_BASE" --passWithNoTests` keeps its
 * meaning.
 *
 * Exit codes: 1 when any selected file did not collect, naming each one; otherwise the runner's own
 * exit code, so a genuine test failure is still a failure with its own output.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Statuses a file can hold when its contents ran. Anything else with no assertion is a collection failure. */
const RAN = new Set(['passed', 'pending', 'skipped', 'todo'])

/**
 * Split a runner's JSON report into the files that collected and the files that did not.
 *
 * A file whose tests ran and failed has `status: 'failed'` **and** assertion results, so it is not a
 * collection failure: the suite saw it, ran it, and the failure is reported where it belongs. A file
 * that never collected has no assertion results at all, which is the shape this looks for.
 */
export function collectionVerdict(report) {
  const files = Array.isArray(report?.testResults) ? report.testResults : []
  const collected = []
  const uncollected = []
  for (const file of files) {
    const name = file?.name ?? '(unnamed file)'
    const assertions = Array.isArray(file?.assertionResults) ? file.assertionResults.length : 0
    if (assertions > 0 || RAN.has(file?.status)) collected.push(name)
    else uncollected.push(name)
  }
  return { selected: files.length, collected, uncollected }
}

/** The line a person reads, whatever the verdict. */
export function summaryLine(verdict) {
  const { selected, collected, uncollected } = verdict
  if (selected === 0) return 'collection: 0 files selected by this run'
  if (uncollected.length === 0)
    return `collection: ${collected.length} of ${selected} selected files collected`
  return `collection: ${collected.length} of ${selected} selected files collected, ${uncollected.length} did not collect:\n${uncollected
    .map((name) => `  ${name}`)
    .join('\n')}`
}

function reportPath() {
  return join(mkdtempSync(join(tmpdir(), 'lh-collection-')), 'report.json')
}

function main(argv) {
  const reportIndex = argv.indexOf('--report')
  if (reportIndex !== -1) {
    const path = argv[reportIndex + 1]
    if (!path) {
      console.error('check-test-collection: --report needs a path to a JSON report')
      return 1
    }
    const verdict = collectionVerdict(JSON.parse(readFileSync(path, 'utf8')))
    console.log(summaryLine(verdict))
    return verdict.uncollected.length === 0 ? 0 : 1
  }

  const output = reportPath()
  const run = spawnSync(
    process.execPath,
    [
      join(import.meta.dirname, '..', 'node_modules', 'vitest', 'vitest.mjs'),
      'run',
      ...argv,
      '--reporter=default',
      '--reporter=json',
      `--outputFile.json=${output}`,
    ],
    { stdio: 'inherit' },
  )

  let report = null
  try {
    report = JSON.parse(readFileSync(output, 'utf8'))
  } catch {
    // The runner died before it could write a report (a bad flag, a missing config, a killed
    // process). Its own output and exit code are the verdict then; there is nothing to count.
    console.log('collection: no report written by this run, so the file count is unknown')
    rmSync(output, { force: true })
    return run.status ?? 1
  }
  rmSync(output, { force: true })

  const verdict = collectionVerdict(report)
  console.log(summaryLine(verdict))
  if (verdict.uncollected.length > 0) return 1
  return run.status ?? 1
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)))
