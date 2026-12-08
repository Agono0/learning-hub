#!/usr/bin/env node
/**
 * Usage: node scripts/check-stale-deletions.mjs [--base <ref>] [--head <ref>] [--hours <n>] [--json]
 *
 * Reports a branch that deletes lines which landed on the base recently, so a rebuild from a stale
 * copy of a file cannot remove work that is already on main without anyone reading it.
 *
 * The signal is the removed lines, not the base: #6157 rebuilt
 * `packages/db/tests/workspace-admin-repo.test.ts` from a copy older than the commit that had just
 * added four suspension-refusal cases to it, deleted 395 lines, and every runner stayed green. Its
 * base was current to within a minute, so "is my branch behind" would have passed it.
 *
 * What it cannot see, stated because it matters more than what it can:
 *
 *  - A deletion of a few lines is the case that gets missed. The first hand-run of this check over 26
 *    pull requests used a five-line floor and flagged one; two more in that same batch were reverting
 *    a line each, and only a merge conflict caught them. There is no floor here for that reason, but
 *    a branch that changes the line it deletes by one word passes: the comparison is textual.
 *  - Only a line whose introducing commit is inside the window is reported. A rebuild from a copy
 *    older than the window is invisible here, and so is a deletion that reverts a line older than it.
 *  - A file that adds at least as many lines as it removes is treated as a rewrite and not reported.
 *    That is the right call for reformatting and for a block rewritten in place, and it is the wrong
 *    call for a rebuild that happens to add lines around the ones it drops.
 *  - A generated file is skipped: its line counts are an artifact of its generator, and
 *    `scripts/generated-paths.json` already names what `check-land-ready` reports instead.
 *  - A revert done by rewriting history, or a branch that re-adds the line it removed, is not a
 *    deletion in the diff and is not seen here.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback
}
const base = flag('base', 'origin/main')
const head = flag('head', 'HEAD')
const hours = Number(flag('hours', '12'))
const asJson = args.includes('--json')

function git(argv) {
  const result = spawnSync('git', argv, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

function cannotRun(reason) {
  console.error(`stale-deletions: COULD-NOT-RUN (${reason})`)
  process.exit(2)
}

if (!Number.isFinite(hours) || hours <= 0) cannotRun('--hours must be a positive number')

const toplevel = git(['rev-parse', '--show-toplevel'])
if (toplevel.status !== 0) cannotRun('not inside a git work tree')
const root = toplevel.stdout.trim()

const fork = git(['merge-base', head, base])
if (fork.status !== 0 || !fork.stdout.trim()) cannotRun(`no common ancestor of ${head} and ${base}`)
const forkSha = fork.stdout.trim()

const cutoff = Date.now() - hours * 3_600_000
const cutoffSeconds = Math.floor(cutoff / 1000)

/** The artifacts a generator writes, from scripts/generated-paths.json; never judged here. */
function generatedMatchers() {
  // From the base, not the worktree: a branch rebuilt from an older copy carries an older manifest,
  // and the file it just regenerated would then be judged as a hand-written deletion.
  const fromBase = git(['show', `${base}:scripts/generated-paths.json`])
  const manifest = join(root, 'scripts/generated-paths.json')
  const text =
    fromBase.status === 0
      ? fromBase.stdout
      : existsSync(manifest)
        ? readFileSync(manifest, 'utf8')
        : ''
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(parsed?.files)) return []
  return parsed.files
    .filter((row) => row && typeof row.path === 'string')
    .map((row) => {
      const pattern = row.path
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*\*\/?/g, '§')
        .replace(/\*/g, '[^/]*')
        .replace(/§/g, '.*')
      return new RegExp(`^${pattern}${row.path.endsWith('/') ? '.*' : '$'}`)
    })
}

const isGenerated = (() => {
  const matchers = generatedMatchers()
  return (path) => matchers.some((re) => re.test(path))
})()

/**
 * The lines this branch removes, per file, relative to its own fork point.
 *
 * The fork point, not the base: on a branch that is behind, a two-dot diff against the base carries
 * the base's own work backwards and every file main touched reads as a deletion here.
 */
const diff = git(['diff', '--unified=0', '--no-color', '--diff-filter=ACMR', forkSha, head])
if (diff.status !== 0) cannotRun(diff.stderr.trim() || 'diff failed')

const removedByFile = new Map()
let file = null
for (const line of diff.stdout.split('\n')) {
  if (line.startsWith('+++ b/')) {
    file = line.slice('+++ b/'.length)
    if (!removedByFile.has(file)) removedByFile.set(file, [])
    continue
  }
  if (!file || !line.startsWith('-') || line.startsWith('---')) continue
  const text = line.slice(1).trimEnd()
  if (!text.trim()) continue
  removedByFile.get(file).push(text)
}

/** Lines the base gained inside the window on this file, each with the commit that added it. */
function addedRecently(file) {
  const log = git([
    'log',
    '--format=@@@%h%x09%ct%x09%s',
    '--unified=0',
    `--since=@${cutoffSeconds}`,
    head,
    '--',
    file,
  ])
  if (log.status !== 0) return new Map()
  const added = new Map()
  let current = null
  for (const line of log.stdout.split('\n')) {
    if (line.startsWith('@@@')) {
      const [sha, ct, ...subject] = line.slice(3).split('\t')
      current = { sha, time: Number(ct), subject: subject.join('\t') }
      continue
    }
    if (!current || !(current.time >= cutoffSeconds)) continue
    if (!line.startsWith('+') || line.startsWith('+++')) continue
    const text = line.slice(1).trimEnd()
    if (!text.trim()) continue
    if (!added.has(text)) added.set(text, current)
  }
  return added
}

/**
 * A file that adds at least as many lines as it removes is a rewrite, not a loss: its removals are
 * reformatting, a move, or a block rewritten in place. `check-land-ready` makes the same distinction
 * for the same reason - measured over one 45-PR batch, 16 of the 18 pull requests this check flagged
 * were rewrites (one of them 703 lines added against 3 removed), and only the file that only loses
 * lines is the shape a stale rebuild takes.
 */
function isRewrite(path) {
  const stat = git(['diff', '--numstat', forkSha, head, '--', path])
  if (stat.status !== 0) return false
  const row = stat.stdout.trim().split('\n')[0]
  if (!row) return false
  const [added, removed] = row.split('\t').map(Number)
  if (!Number.isFinite(added) || !Number.isFinite(removed)) return false
  return added >= removed
}

const findings = []
const rewrites = []
let checked = 0
for (const [path, lines] of removedByFile) {
  if (lines.length === 0) continue
  if (isGenerated(path)) continue
  checked += 1
  if (isRewrite(path)) {
    rewrites.push(path)
    continue
  }
  const added = addedRecently(path)
  if (added.size === 0) continue
  for (const text of lines) {
    const commit = added.get(text)
    if (!commit) continue
    findings.push({ path, line: text, commit })
  }
}

if (asJson) {
  console.log(
    JSON.stringify({ base, head, fork: forkSha, hours, checked, rewrites, findings }, null, 2),
  )
} else {
  for (const finding of findings) {
    const snippet = finding.line.length > 100 ? `${finding.line.slice(0, 100)}...` : finding.line
    console.log(
      `stale-deletions: ${finding.path}: removes "${snippet}", which ${finding.commit.sha} "${finding.commit.subject}" added in the last ${hours}h`,
    )
  }
  if (findings.length) {
    console.error(
      `stale-deletions: FAIL (${findings.length} removed line(s) in ${checked} file(s) with deletions revert work that landed in the last ${hours}h)`,
    )
  } else {
    console.log(
      `stale-deletions: ok (${checked} file(s) with deletions, ${rewrites.length} of them rewrites, none reverts a line that landed in the last ${hours}h)`,
    )
  }
}
process.exit(findings.length ? 1 : 0)
