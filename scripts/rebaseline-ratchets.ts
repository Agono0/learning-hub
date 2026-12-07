/**
 * Re-baseline the two ratchets (#3784): measure the real trees and write the numbers down.
 *
 *   npx tsx scripts/rebaseline-ratchets.ts           write the measurement into the two baselines
 *   npx tsx scripts/rebaseline-ratchets.ts --check   report drift and write nothing (exit 1 on drift)
 *
 * REBASELINE_COMMIT (or GIT_COMMIT) must be set to the commit the measurement belongs to when the
 * script writes. There is no default and no fallback: with neither set the write path throws before
 * it writes anything, because a baseline recording a placeholder commit cannot be told from one
 * recording a real one - the test only checked that the string was at least seven characters, which
 * `unrecorded` is. `--check` writes nothing, so it needs no commit and runs bare.
 *
 * Why this exists. Both ratchets compare with a ceiling (`measured <= recorded`), so a recorded
 * number above the measurement passes: the difference is allowance a real regression can spend
 * without any gate failing. The comparison cannot be equality until the recorded numbers are
 * measurements of the tree they sit in. A baseline drifts from its tree the moment either moves, so
 * this script is the deliberate path that makes the recorded numbers current again, in a diff
 * someone reads, rather than a quiet edit to a constant - and `--check` is how you see whether they
 * are current without writing anything. This comment names no commit and no count on purpose: the
 * numbers belong in the baseline, and a sentence that repeats them goes stale on the next landing.
 *
 * What it measures, and with what: the same functions the tests call. `analyseContributorDocs` over
 * AGENTS.md, CONTRIBUTING.md, README.md and every `docs/**` markdown file (the inputs
 * packages/core/tests/contributor-docs-ratchet.test.ts builds), and `analyseSpec` over the
 * depth-proposal archive the folder 24 index cites, plus `docs/product-spec` when the checkout still
 * has it. The spec folder left main in `97ddee9` and `docs/spec-inventory.md` is its record, so this
 * script says which tree it measured and leaves the spec baseline alone when the folder is absent:
 * the numbers that baseline holds are the folder's, and the archive alone is a different tree.
 *
 * What it does not do: it does not change either comparison. The flip to equality is a four-line
 * follow-up that lands after this has been run once and its output committed, because equality
 * against a stale number is red on main for a reason that has nothing to do with the ratchet.
 *
 * It rewrites `measuredAt`, `commit` and the `counts` block of each baseline module and leaves the
 * rest of the file, comments included, alone. It also re-records `commit` when the counts have not
 * moved but the recorded commit is not the one it was told to measure at: a squash merge replaces the
 * branch commit with a new one on main, so a baseline can end up naming a commit that no longer
 * resolves from main's history while every count is still correct. Skipping the write whenever the
 * counts match is how that happens, so the condition here is "nothing to say" only when the counts
 * match *and* the commit already recorded is the commit being measured. The prose above each baseline still names the commit
 * it was measured at; update that line in the same diff, because the script cannot tell which
 * sentence in a comment is the old number.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  analyseContributorDocs,
  type DocFile,
} from '../packages/core/src/observability/contributor-docs'
import { analyseSpec, type SpecFile } from '../packages/core/src/observability/spec-honesty'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTRIBUTOR_BASELINE = join(
  ROOT,
  'packages/core/src/observability/contributor-docs.baseline.ts',
)
const SPEC_BASELINE = join(ROOT, 'packages/core/src/observability/spec-honesty.baseline.ts')

function markdown(dir: string, base: string, out: DocFile[] = []): DocFile[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) markdown(full, base, out)
    else if (entry.name.endsWith('.md'))
      out.push({ path: full.slice(base.length + 1), text: readFileSync(full, 'utf8') })
  }
  return out
}

function specTree(dir: string, base: string, prefix: string, out: SpecFile[] = []): SpecFile[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) specTree(full, base, prefix, out)
    else if (entry.name.endsWith('.md'))
      out.push({ path: prefix + full.slice(base.length + 1), text: readFileSync(full, 'utf8') })
  }
  return out
}

function measureContributorDocs(): Record<string, number> {
  const docs = join(ROOT, 'docs')
  return analyseContributorDocs({
    agents: readFileSync(join(ROOT, 'AGENTS.md'), 'utf8'),
    guides: [
      { path: 'CONTRIBUTING.md', text: readFileSync(join(ROOT, 'CONTRIBUTING.md'), 'utf8') },
      { path: 'README.md', text: readFileSync(join(ROOT, 'README.md'), 'utf8') },
    ],
    docs: markdown(docs, docs),
  }).counts as unknown as Record<string, number>
}

/**
 * The spec-honesty counts, and whether the tree they belong to was in the checkout.
 *
 * `docs/product-spec` was removed from main in `97ddee9` and `docs/spec-inventory.md` is its record,
 * so a checkout without it can measure only the archive. Those counts belong to a different tree, and
 * writing them would replace the folder's record with them: `main` reports that instead of passing
 * the archive's numbers off as the folder's.
 */
interface SpecMeasurement {
  readonly counts: Record<string, number>
  readonly wholeTree: boolean
}

function measureSpecHonesty(): SpecMeasurement {
  const tree = join(ROOT, 'docs/product-spec')
  const archive = join(ROOT, 'docs/spec/archive/24-depth-proposal')
  const wholeTree = existsSync(tree)
  return {
    wholeTree,
    counts: analyseSpec([
      ...(wholeTree ? specTree(tree, tree, '') : []),
      ...specTree(archive, archive, 'archive/24-depth-proposal/'),
    ]).counts as unknown as Record<string, number>,
  }
}

/** The recorded numbers, read out of the baseline module itself, so the check needs no second source. */
function recordedCounts(text: string): Record<string, number> {
  const block = countsBlock(text)
  const recorded: Record<string, number> = {}
  for (const match of block.text.matchAll(/^\s+(\w+): (-?\d+),$/gm))
    recorded[match[1]!] = Number(match[2])
  return recorded
}

function countsBlock(text: string): { start: number; end: number; text: string } {
  const start = text.indexOf('counts: {')
  if (start < 0) throw new Error('no counts block in the baseline')
  const end = text.indexOf('\n  },', start)
  if (end < 0) throw new Error('no end of the counts block in the baseline')
  return { start, end, text: text.slice(start, end) }
}

function rewritten(
  text: string,
  measured: Record<string, number>,
  measuredAt: string,
  commit: string,
): string {
  const block = countsBlock(text)
  const order = Object.keys(recordedCounts(text))
  const missing = order.filter((key) => measured[key] === undefined)
  if (missing.length) throw new Error(`the measurement has no count for: ${missing.join(', ')}`)
  const lines = order.map((key) => `    ${key}: ${measured[key]},`).join('\n')
  const next = `${text.slice(0, block.start)}counts: {\n${lines}${text.slice(block.end)}`
  return next
    .replace(/measuredAt: '[^']*'/, `measuredAt: '${measuredAt}'`)
    .replace(/commit: '[^']*'/, `commit: '${commit}'`)
}

function main(): void {
  const check = process.argv.includes('--check')
  const measuredAt = new Date().toISOString()
  const commit = process.env.REBASELINE_COMMIT ?? process.env.GIT_COMMIT
  // The requirement belongs to the write path, not to the mode that writes nothing. A `--check`
  // that refuses to run without a commit to record cannot be used as a gate: check mode has nothing
  // to record, so the only thing an unset variable could do there is stop the report.
  if (!check && (commit === undefined || commit === ''))
    throw new Error(
      'REBASELINE_COMMIT must be set to the commit this measurement belongs to; there is no default',
    )
  const spec = measureSpecHonesty()
  if (!spec.wholeTree)
    process.stdout.write(
      'spec-honesty: docs/product-spec is not in this checkout (removed in 97ddee9; docs/spec-inventory.md is its record), so the counts the baseline holds belong to a tree this checkout does not have: not compared and not written, because the archive alone measures a different tree\n',
    )
  const targets = [
    { path: CONTRIBUTOR_BASELINE, measured: measureContributorDocs(), name: 'contributor-docs' },
    ...(spec.wholeTree
      ? [{ path: SPEC_BASELINE, measured: spec.counts, name: 'spec-honesty' }]
      : []),
  ]

  let drift = 0
  for (const target of targets) {
    const text = readFileSync(target.path, 'utf8')
    const recorded = recordedCounts(text)
    const changed = Object.keys(recorded).filter((key) => recorded[key] !== target.measured[key])
    for (const key of changed)
      process.stdout.write(
        `${target.name}: ${key} recorded ${recorded[key]}, measured ${target.measured[key]}\n`,
      )
    drift += changed.length
    if (check) continue
    const recordedCommit = /commit: '([^']*)'/.exec(text)?.[1] ?? ''
    // Counts matching is not the same as the record being right: the commit field can name a commit
    // a squash merge left behind, so the write also happens when only the commit moved.
    const commitStale = recordedCommit !== commit
    if (changed.length === 0 && !commitStale) {
      process.stdout.write(`${target.name}: already current\n`)
      continue
    }
    // The write refuses on its own rather than trusting the check above it: a guard whose only
    // failure mode is another guard is not a guard, and `commit as string` would otherwise write the
    // literal 'undefined' into the baseline.
    if (commit === undefined || commit === '')
      throw new Error(
        'REBASELINE_COMMIT must be set to the commit this measurement belongs to; refusing to write a baseline without one',
      )
    writeFileSync(target.path, rewritten(text, target.measured, measuredAt, commit))
    process.stdout.write(
      changed.length === 0
        ? `${target.name}: counts current, re-recorded commit\n`
        : `${target.name}: wrote ${changed.length} count(s)\n`,
    )
  }

  if (!check)
    process.stdout.write(
      'Update the comment above each baseline to name the commit it was measured at; this script leaves comments alone.\n',
    )
  if (check && drift > 0) process.exitCode = 1
}

main()
