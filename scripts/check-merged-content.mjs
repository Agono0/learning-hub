#!/usr/bin/env node
/**
 * A merged pull request is a claim: GitHub says `merged: true`, and everything downstream reads that
 * as "this change is on main". Twice in one evening that claim was false and nothing noticed.
 *
 * The first shape: a merge is flattened, or a branch is squashed from a stale base, and the diff the
 * PR described never reaches main while the PR still reads merged.
 * The second shape, found three times on 2026-12-06 (`#4061`, `#3772`, `#3879`): the change lands and
 * is then reverted by a `Revert "Merge branch 'pr-NNNN'"` commit. The PR stays `merged: true`, the
 * sha history stays intact, and the content is gone.
 *
 * Neither shape is visible to a sha check, because a revert leaves the sha and removes the content,
 * and a rebuild leaves the content and changes the sha. So this reads content: the lines a PR added,
 * looked for in the file main carries today.
 *
 *   node scripts/check-merged-content.mjs --token-file ~/.vault/token   # newest 200 merged PRs
 *   node scripts/check-merged-content.mjs --token-file ~/.vault/token --limit 2000
 *   node scripts/check-merged-content.mjs --token-file ~/.vault/token --json
 *
 * Read-only: it calls the GitHub API for pull requests and their patches, and it reads the local
 * repository with `git show`. It writes nothing to GitHub and nothing to the tree.
 *
 * What "present" means, precisely, and its one known blind spot: a file counts as present when at
 * least half of the non-trivial lines the PR added are found verbatim in main's copy of that file.
 * That tolerates the file having been edited since - a rename of a neighbour, a reformat, a later
 * fix - and it is why the threshold is a ratio rather than an exact blob match. It does not tolerate
 * a rewrite that reflows every added line, and it says so in the summary rather than pretending the
 * result is exact.
 *
 * Exit: 0 when every merged PR it looked at has its content on main, 1 when any does not, 2 when the
 * check could not run (no token, no repository, the API refused). A could-not-run is never a pass.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? fallback : args[i + 1]
}
const TOKEN_FILE = flag('token-file', process.env.GITHUB_TOKEN_FILE)
const REPO = flag('repo', 'Agono0/learning-hub')
const LIMIT = Number(flag('limit', '200'))
const ROOT = resolve(flag('root', '.'))
const AS_JSON = args.includes('--json')
const BASE = flag('base', 'origin/main')
// A line is worth looking for when it is more than punctuation: a bare `}`, `});` or `*/` survives a
// revert of the block around it and would make an absent change look present.
const TRIVIAL = /^[\s{}()[\];,*/`]+$/
const PRESENT_RATIO = 0.5

const die = (message, code = 2) => {
  console.error(`check-merged-content: ${message}`)
  process.exit(code)
}

if (!TOKEN_FILE || !existsSync(TOKEN_FILE))
  die('no --token-file, and GITHUB_TOKEN_FILE is not set to a readable file')
const token = readFileSync(TOKEN_FILE, 'utf8').trim()
if (!token) die('the token file is empty')

const git = (...argv) => {
  try {
    return execFileSync('git', ['-C', ROOT, ...argv], {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    })
  } catch {
    return ''
  }
}

if (!git('rev-parse', '--verify', '--quiet', BASE)) die(`no ${BASE} in ${ROOT} - fetch it first`)

const api = async (path) => {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'check-merged-content',
    },
  })
  if (res.status === 403 || res.status === 429) {
    const reset = res.headers.get('x-ratelimit-reset')
    die(
      `the API refused with ${res.status}${reset ? `; the limit resets at ${new Date(Number(reset) * 1000).toISOString()}` : ''}`,
    )
  }
  if (!res.ok) die(`the API answered ${res.status} for ${path}`)
  return res.json()
}

/** The lines a patch adds, minus the diff's own furniture and minus lines that carry no meaning. */
const addedLines = (patch) =>
  (patch ?? '')
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1).trim())
    .filter((line) => line.length > 2 && !TRIVIAL.test(line))

/**
 * Present when the file main carries today holds at least half of what the PR added.
 * A file the PR deleted counts as present only while main still does not have it.
 */
const fileVerdict = (file) => {
  const onMain = git('show', `${BASE}:${file.filename}`)
  if (file.status === 'removed')
    return { present: onMain === '', added: 0, found: 0, kind: onMain ? 'not-deleted' : 'deleted' }
  if (!onMain) {
    // The path is not in main's tree today. That is a deletion if main ever had it, and a change that
    // never arrived if it did not - two different findings, and only the second is about the PR.
    const deletedBy = git('log', '-1', '--format=%h %s', BASE, '--', file.filename).trim()
    return {
      present: Boolean(deletedBy),
      added: 0,
      found: 0,
      kind: deletedBy ? 'deleted-later' : 'never-arrived',
      deletedBy,
    }
  }
  const wanted = addedLines(file.patch)
  if (!wanted.length) return { present: true, added: 0, found: 0, kind: 'no-lines' }
  const found = wanted.filter((line) => onMain.includes(line)).length
  const present = found / wanted.length >= PRESENT_RATIO
  return { present, added: wanted.length, found, kind: present ? 'present' : 'lines-absent' }
}

/**
 * Who removed it, when a revert is the answer. A revert commit names the merge it undoes, and it is
 * the only commit on main whose subject starts with `Revert` and which touched this file last.
 */
const revertsFor = (path) => {
  const log = git('log', '--format=%h\t%s', '-20', BASE, '--', path)
  return log
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'))
    .filter(([, subject]) => subject.startsWith('Revert'))
    .map(([sha, subject]) => ({ sha, subject }))
}

const merged = []
for (let page = 1; merged.length < LIMIT; page++) {
  const batch = await api(
    `/pulls?state=closed&per_page=100&page=${page}&sort=updated&direction=desc`,
  )
  if (!batch.length) break
  merged.push(...batch.filter((pr) => pr.merged_at))
  if (batch.length < 100) break
}

const examined = []
const absent = []
const counts = {}
for (const pr of merged.slice(0, LIMIT)) {
  const files = await api(`/pulls/${pr.number}/files?per_page=100`)
  const verdicts = files.map((file) => ({ file, ...fileVerdict(file) }))
  const gone = verdicts.filter((v) => !v.present)
  examined.push(pr.number)
  // Three verdicts for content, plus the path distinction, because they need three different fixes:
  // reverted content needs a restore, superseded content needs a comment and nothing else, and a
  // merge missing from main needs a person. A check that calls superseded content a defect cries wolf
  // on its first real run and stops being read.
  // `reverted` is reserved for a file a Revert commit names. Lines that are simply not in main's copy
  // are `absent-no-revert`: the same measurement, a weaker claim, and the two lead to different work.
  const verdict = gone.some(
    (v) =>
      (v.kind === 'lines-absent' || v.kind === 'not-deleted') && revertsFor(v.file.filename).length,
  )
    ? 'reverted'
    : gone.some((v) => v.kind === 'lines-absent' || v.kind === 'not-deleted')
      ? 'absent-no-revert'
      : gone.some((v) => v.kind === 'never-arrived')
        ? 'flattened'
        : gone.length
          ? 'path-deleted-later'
          : verdicts.some((v) => v.added && v.found < v.added)
            ? 'superseded'
            : 'present'
  counts[verdict] = (counts[verdict] || 0) + 1
  if (!gone.length) continue
  absent.push({
    number: pr.number,
    title: pr.title,
    merged_at: pr.merged_at,
    verdict,
    files: gone.map((v) => ({
      path: v.file.filename,
      status: v.file.status,
      kind: v.kind,
      added: v.added,
      found: v.found,
      deletedBy: v.deletedBy,
      reverts: revertsFor(v.file.filename).slice(0, 2),
    })),
  })
}

const summary = {
  repo: REPO,
  base: BASE,
  base_sha: git('rev-parse', '--short', BASE).trim(),
  merged_prs_examined: examined.length,
  absent_count: absent.length,
  // Said out loud because it is the limit of the method: a wholesale reflow reads as absent.
  method: `content presence: >=${PRESENT_RATIO * 100}% of the non-trivial lines a PR added, found verbatim in the file main carries today`,
}

if (AS_JSON) {
  console.log(JSON.stringify({ summary, absent }, null, 2))
} else {
  console.log(
    `merged PRs examined: ${summary.merged_prs_examined} (base ${BASE} at ${summary.base_sha})`,
  )
  const byVerdict = counts
  summary.by_verdict = byVerdict
  console.log(`PRs with content absent from main: ${summary.absent_count}`)
  for (const [verdict, count] of Object.entries(byVerdict).sort())
    console.log(`  ${verdict}: ${count}`)
  console.log(`method: ${summary.method}`)
  for (const pr of absent) {
    console.log(`\n#${pr.number} ${pr.title}`)
    console.log(`  verdict: ${pr.verdict}`)
    for (const file of pr.files) {
      const lines = file.added
        ? `${file.found}/${file.added} added lines present`
        : file.kind === 'deleted-later'
          ? `path deleted later by ${file.deletedBy}`
          : file.kind === 'never-arrived'
            ? 'path never existed on main'
            : file.kind
      const revert = file.reverts.length
        ? ` - reverted by ${file.reverts.map((r) => `${r.sha} ${r.subject}`).join('; ')}`
        : ''
      console.log(`  ${file.path} (${file.status}, ${file.kind}): ${lines}${revert}`)
    }
  }
}

process.exit(absent.length ? 1 : 0)
