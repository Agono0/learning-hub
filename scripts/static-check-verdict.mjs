#!/usr/bin/env node
/**
 * The repo-check verdict, measured against the base commit instead of against zero.
 *
 * On 2026-12-05 main carried seven red repo checks (hooks, numbers, perf, stray-python,
 * surface-lanes, touch-targets, unused) and `check:members` exits 1 if any member is red. Every
 * pull request therefore showed a red "Typecheck, lint, format, commitlint" job for seven findings
 * its author did not write, and a real new red was indistinguishable from the inherited ones. A
 * gate that fails for no one teaches everyone to read red as normal - the same defect the format
 * gate was fixed for (#3303), one level up.
 *
 * This compares the per-check verdicts of the merge base with the per-check verdicts of this run,
 * by check name:
 *
 *   inherited   red here and red on the base - reported by name with the base sha, not failed
 *   NEW         red here and not red on the base - the failure this run is about
 *   fixed       red on the base and green here - reported, so the inherited set can be seen shrinking
 *   added       a check this change adds, green - reported; a check added red is NEW
 *   disappeared a check the base ran and this run does not - a failure, never a pass
 *
 * A base that could not run a check (NO-START, NO-TOOL) does not excuse it here: the base has no
 * verdict to inherit, so a red now is NEW.
 *
 * Usage:
 *   node scripts/static-check-verdict.mjs --head <json> [--base <json>] [--base-sha <sha>]
 *
 * The JSON on both sides is what `run-checks.mjs` writes: { results: [{ name, state }] }.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** States that are not a pass. NO-START and NO-TOOL are failures, never skips. */
export const RED = new Set(['FAIL', 'NO-START', 'NO-TOOL'])

/** A base state that cannot vouch for a check: the base never ran it to a verdict. */
export const NO_VERDICT = new Set(['NO-START', 'NO-TOOL'])

/**
 * The per-check verdicts from a `run-checks.mjs` JSON file, or null when the file is missing or
 * carries no results. Null is "this run has no verdicts", which is a failure and never a pass.
 */
export function readVerdicts(path) {
  if (!path || !existsSync(path)) return null
  let doc
  try {
    doc = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
  const results = Array.isArray(doc) ? doc : doc?.results
  if (!Array.isArray(results)) return null
  const rows = results.filter((r) => r && typeof r.name === 'string')
  return rows.length > 0 ? rows : null
}

const stateOf = (rows, name) => rows?.find((r) => r.name === name)?.state

/**
 * Compare one run's check verdicts with the base's. Pure: takes the two lists, returns the table
 * and whether this run should fail.
 */
export function compare({ head, base, baseSha }) {
  const problems = []
  const rows = []
  if (!head) {
    // An empty verdict is the defect this gate exists for: a job that reports success on an empty
    // set. Say so and fail, whatever the base says.
    problems.push('this run produced no per-check verdicts, so nothing was compared')
  }
  const headNames = head?.map((r) => r.name) ?? []
  const baseNames = base?.map((r) => r.name) ?? []
  if (head && !base) {
    problems.push(
      `no verdict for the base${baseSha ? ` ${baseSha}` : ''}, so nothing can be inherited: every red here is this run's`,
    )
  }
  for (const name of [...new Set([...headNames, ...baseNames])].sort()) {
    const h = stateOf(head, name)
    const b = stateOf(base, name)
    let verdict
    if (h === undefined) {
      // The base ran it and this run does not: a check that silently left the list.
      verdict = 'disappeared'
      problems.push(`${name} ran on the base and not here`)
    } else if (b === undefined) {
      if (RED.has(h)) {
        verdict = 'NEW'
        problems.push(`${name} is ${h} and the base has no verdict for it`)
      } else {
        verdict = 'added'
      }
    } else if (RED.has(h)) {
      if (RED.has(b) && !NO_VERDICT.has(b)) {
        verdict = 'inherited'
      } else {
        verdict = 'NEW'
        problems.push(`${name} is ${h} and was ${b} on the base`)
      }
    } else {
      verdict = RED.has(b) ? 'fixed' : 'pass'
    }
    rows.push({ name, head: h ?? 'not run', base: b ?? 'not in base', verdict })
  }
  return { rows, problems, failed: problems.length > 0 }
}

/** The table a person reads, in the run summary and on stdout. */
export function renderVerdict({ rows, problems, failed }, baseSha) {
  const count = (v) => rows.filter((r) => r.verdict === v).length
  const inherited = rows.filter((r) => r.verdict === 'inherited').map((r) => r.name)
  const lines = []
  lines.push(
    `### Repo checks against the base${baseSha ? ` ${baseSha}` : ''}: ${failed ? 'failure' : 'pass'}`,
  )
  lines.push('')
  if (inherited.length) {
    lines.push(
      `${inherited.length} red on the base${baseSha ? ` ${baseSha}` : ''} and red here, reported not failed: ${inherited.join(', ')}.`,
    )
    lines.push('')
  }
  const fixed = rows.filter((r) => r.verdict === 'fixed').map((r) => r.name)
  if (fixed.length) lines.push(`Green here, red on the base: ${fixed.join(', ')}.`)
  const added = rows.filter((r) => r.verdict === 'added').map((r) => r.name)
  if (added.length) lines.push(`Added by this change: ${added.join(', ')}.`)
  lines.push('')
  lines.push('| check | base | here | verdict |')
  lines.push('| --- | --- | --- | --- |')
  for (const r of rows) lines.push(`| ${r.name} | ${r.base} | ${r.head} | ${r.verdict} |`)
  if (problems.length) {
    lines.push('')
    for (const p of problems) lines.push(`- ${p}`)
  }
  return lines.join('\n')
}

function main() {
  const args = process.argv.slice(2)
  const opt = (flag) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const head = readVerdicts(opt('--head'))
  const base = readVerdicts(opt('--base'))
  const baseSha = opt('--base-sha')
  const result = compare({ head, base, baseSha })
  const text = renderVerdict(result, baseSha)
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
  if (result.failed) {
    console.error(
      `::error title=Repo checks::${result.problems.length} check(s) failed that the base did not: ${result.problems.join('; ')}`,
    )
    process.exit(1)
  }
  console.log(
    `\n::notice title=Repo checks::every red here is red on the base${baseSha ? ` ${baseSha}` : ''}; nothing new failed`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
