#!/usr/bin/env node
/**
 * Flake report CLI (spec 22/12 REL-1402).
 *
 * Reads one JSON file of stored retries and prints the tests that flaked in
 * the last 30 days, worst cost first. Names and counts only, no test output.
 *
 *   node scripts/flake-report.mjs <retries.json> [--today YYYY-MM-DD] [--json]
 *
 * retries.json: { "records": [{ test, job, at, commit? }], "jobSeconds": {}, "owners": {} }
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildFlakeReport } from './lib/flake-report.mjs'

export function renderMarkdown(report, ranAt) {
  const lines = [
    `Flake report (last ${report.windowDays} days), ran ${ranAt}`,
    `${report.testCount} test(s) flaked, ${report.unownedCount} unowned.`,
    '',
    '| Test | Flakes | Cost (job seconds) | Jobs | Last flake | Owner |',
    '| --- | ---: | ---: | --- | --- | --- |',
    ...report.rows.map(
      (r) =>
        `| ${r.test} | ${r.flakes} | ${r.cost} | ${r.jobs.join(', ')} | ${r.lastFlake} | ${r.owner} |`,
    ),
  ]
  if (report.flaggedCommits.length > 0) {
    lines.push('', 'Commits with more than 5 flakes (usually an environment change):')
    for (const c of report.flaggedCommits) lines.push(`- ${c.commit}: ${c.flakes} flakes`)
  }
  return lines.join('\n')
}

function main(argv) {
  const path = argv.find((arg, i) => !arg.startsWith('--') && argv[i - 1] !== '--today')
  if (!path) {
    console.error(
      'usage: node scripts/flake-report.mjs <retries.json> [--today YYYY-MM-DD] [--json]',
    )
    return 2
  }
  const todayIndex = argv.indexOf('--today')
  const today = todayIndex >= 0 ? argv[todayIndex + 1] : new Date().toISOString().slice(0, 10)
  const input = JSON.parse(readFileSync(path, 'utf8'))
  const report = buildFlakeReport(input.records ?? [], {
    today,
    jobSeconds: input.jobSeconds ?? {},
    owners: input.owners ?? {},
  })
  const ranAt = new Date().toISOString()
  console.log(
    argv.includes('--json')
      ? JSON.stringify({ ranAt, ...report }, null, 2)
      : renderMarkdown(report, ranAt),
  )
  return 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
