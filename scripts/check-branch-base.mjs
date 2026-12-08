#!/usr/bin/env node
/**
 * A PR branch must start at current main and carry only the commits meant for it.
 *
 * Why. A worktree left at an old base is clean, so `git status` says ready, and a branch cut from it
 * looks like one commit of work. The diff a reviewer is shown is then not the change that was
 * written: a branch 64 commits behind main and 2 ahead produced a 267-file diff for a two-paragraph
 * documentation change, and it was opened before anyone read it. Reviewing that diff costs a
 * reviewer more than it cost to make, and merging it by accident costs everyone.
 *
 * So the check runs before the PR exists, not after:
 *
 *   node scripts/check-branch-base.mjs                      # HEAD against origin/main
 *   node scripts/check-branch-base.mjs --allow-ahead 3      # a branch that carries three commits
 *   node scripts/check-branch-base.mjs --branch triage-a7f3/x --root /tmp/wt-g
 *   node scripts/check-branch-base.mjs --fetch              # fetch origin first, then check
 *
 * Two refusals, both reported with the counts that caused them:
 *   - behind: any commit on the base the branch does not have. The branch is not the tree the PR
 *     claims to be; rebase onto the base and re-verify.
 *   - ahead by more than `--allow-ahead`: the branch carries work that is not this PR.
 *
 * Exit codes: 0 the branch is a fair base, 1 it is not, 2 the check could not run (a missing ref is a
 * refusal, never a pass - a check that cannot see the base has not checked anything).
 */
import { execFileSync } from 'node:child_process'

const argv = process.argv.slice(2)
const option = (name, fallback) => {
  const at = argv.indexOf(`--${name}`)
  return at === -1 ? fallback : argv[at + 1]
}
const flag = (name) => argv.includes(`--${name}`)

const branch = option('branch', 'HEAD')
const base = option('base', 'origin/main')
const allowAhead = Number(option('allow-ahead', '1'))
const root = option('root', process.cwd())
const asJson = flag('json')

const git = (args) =>
  execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()

function fail(message) {
  if (asJson) console.log(JSON.stringify({ ok: false, reason: message }))
  else console.error(message)
  process.exit(2)
}

if (!Number.isInteger(allowAhead) || allowAhead < 0)
  fail(`--allow-ahead must be a whole number, got "${option('allow-ahead', '')}"`)

if (flag('fetch')) {
  try {
    git(['fetch', '--quiet', 'origin'])
  } catch (error) {
    fail(`could not fetch origin: ${error.message.split('\n')[0]}`)
  }
}

try {
  git(['rev-parse', '--verify', `${base}^{commit}`])
} catch {
  fail(
    `the base ref "${base}" does not resolve in ${root}; fetch it, or pass --base. A check that cannot see the base has not checked anything.`,
  )
}
try {
  git(['rev-parse', '--verify', `${branch}^{commit}`])
} catch {
  fail(`the branch "${branch}" does not resolve in ${root}.`)
}

const count = (range) => Number(git(['rev-list', '--count', range]))
const ahead = count(`${base}..${branch}`)
const behind = count(`${branch}..${base}`)
const aheadSubjects =
  ahead > 0 ? git(['log', '--oneline', '--no-decorate', `${base}..${branch}`]).split('\n') : []

const problems = []
if (behind > 0) {
  problems.push(
    `the branch is ${behind} commit${behind === 1 ? '' : 's'} behind ${base}: it is not the tree this PR claims to be. Rebase onto ${base} and re-verify before opening or updating the PR.`,
  )
}
if (ahead > allowAhead) {
  problems.push(
    `the branch is ${ahead} commits ahead of ${base} and --allow-ahead is ${allowAhead}: it carries work that is not this PR.`,
  )
}

const result = {
  ok: problems.length === 0,
  branch,
  base,
  ahead,
  behind,
  allowAhead,
  problems,
  commits: aheadSubjects,
}
if (asJson) console.log(JSON.stringify(result, null, 2))
else {
  console.log(
    `${branch} against ${base}: ${ahead} ahead, ${behind} behind (allowed ahead: ${allowAhead})`,
  )
  for (const line of aheadSubjects) console.log(`  ahead: ${line}`)
  for (const problem of problems) console.error(`refused: ${problem}`)
  if (problems.length === 0) console.log('the branch is a fair base for a PR')
}
process.exit(problems.length === 0 ? 0 : 1)
