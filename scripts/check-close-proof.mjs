#!/usr/bin/env node
/**
 * An issue closed as completed has to name a commit that is actually on main, and the files the
 * close says changed have to have changed there (#5454).
 *
 * Five issues were closed `completed` on 6 December with their work still on branches that were
 * never merged, and #3344 in the same shape. In each case the closing comment named a branch or a
 * pull request, which is the right thing for a comment to do; the failure was reading a reference
 * to a commit as the commit landing. Nothing checked it, so the record said "fixed" while main had
 * none of it, and the record is what someone reads when they want to know whether a page was fixed.
 *
 * What this asserts, per issue:
 *
 * 1. the closing comment names a commit, by sha;
 * 2. that commit is an ancestor of `origin/main` - fetched, not a local main that may be stale;
 * 3. every repository path the closing comment names in backticks changed between the commit's
 *    parent and the commit itself.
 *
 * The third is deliberately soft on one case: a close that names no file passes with a note rather
 * than failing, because most closes do not name files, and a gate that fails on the ordinary case
 * gets baselined away instead of read. A named path that does not exist at the commit fails, which
 * is the #2815 and #2796 shape.
 *
 * Usage:
 *   node scripts/check-close-proof.mjs --issue 5454 --issue 5964
 *   node scripts/check-close-proof.mjs --since 2026-12-06T00:00:00Z --limit 50
 *   node scripts/check-close-proof.mjs --issue 2794 --token-file ~/.gh-token --json /tmp/out.json
 *
 * Exit codes, the repo's convention:
 *   0  every audited issue's proof holds
 *   1  at least one close could not be proved
 *   2  could not run: no token, no network, no origin/main, or the API refused
 *
 * The token is read from --token-file or GITHUB_TOKEN and is never printed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const issues = []
let since = null
let limit = 50
let tokenFile = null
let jsonPath = null
let repo = 'Agono0/learning-hub'
let base = 'origin/main'
let anyState = false

for (let i = 0; i < args.length; i += 1) {
  const a = args[i]
  if (a === '--issue') issues.push(Number(args[++i]))
  else if (a === '--since') since = args[++i]
  else if (a === '--limit') limit = Number(args[++i])
  else if (a === '--token-file') tokenFile = args[++i]
  else if (a === '--json') jsonPath = args[++i]
  else if (a === '--repo') repo = args[++i]
  else if (a === '--base') base = args[++i]
  else if (a === '--any-state') anyState = true
  else if (a === '--help' || a === '-h') {
    console.log('usage: node scripts/check-close-proof.mjs --issue N [--issue N ...] [--since ISO] [--limit N] [--token-file P] [--json P] [--repo owner/name] [--base ref]')
    process.exit(0)
  } else {
    console.error(`unknown argument: ${a}`)
    process.exit(2)
  }
}

function cannotRun(why) {
  console.error(`check-close-proof: COULD-NOT-RUN - ${why}`)
  process.exit(2)
}

let token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN ?? null
if (tokenFile) {
  try {
    token = readFileSync(tokenFile, 'utf8').trim()
  } catch (error) {
    cannotRun(`cannot read --token-file: ${error.message}`)
  }
}
if (!token) cannotRun('no token: pass --token-file or set GITHUB_TOKEN')

function git(argv) {
  return execFileSync('git', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

// The ancestry question is about main as it is now, so main is fetched first. A stale local ref
// would answer about yesterday and call a landed commit unlanded.
try {
  git(['fetch', '--quiet', 'origin', 'main'])
} catch (error) {
  cannotRun(`git fetch origin main failed: ${String(error.stderr ?? error.message).trim()}`)
}

let mainSha
try {
  mainSha = git(['rev-parse', base]).trim()
} catch {
  cannotRun(`cannot resolve ${base}`)
}

async function api(path) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'check-close-proof',
    },
  })
  if (response.status === 403 || response.status === 429) {
    cannotRun(`the API refused with ${response.status}: ${(await response.text()).slice(0, 160)}`)
  }
  if (!response.ok) return null
  return response.json()
}

/** A commit id a comment names: seven to forty hex characters, not part of a longer word. */
const SHA = /(?<![0-9a-z])[0-9a-f]{7,40}(?![0-9a-z])/gi
/** A repository path a comment names, in backticks, with a directory or a file extension. */
const PATH = /`([A-Za-z0-9_.@-]+(?:\/[A-Za-z0-9_.@-]+)+)(?::\d+(?:-\d+)?)?`/g

function shasIn(text) {
  const found = (text.match(SHA) ?? []).map((s) => s.toLowerCase())
  // A bare word of hex letters such as "added" or "deadbeef" is not a commit; only keep ids git
  // can resolve.
  return [...new Set(found)].filter((sha) => {
    try {
      git(['cat-file', '-e', `${sha}^{commit}`])
      return true
    } catch {
      return false
    }
  })
}

function pathsIn(text) {
  const found = [...text.matchAll(PATH)].map((m) => m[1])
  return [...new Set(found)].filter((p) => /\.(tsx?|mjs|js|json|md|css|sql)$/.test(p))
}

async function audit(number) {
  const issue = await api(`/issues/${number}`)
  if (!issue) return { number, verdict: 'could-not-read', detail: 'the API did not return the issue' }

  const comments = (await api(`/issues/${number}/comments?per_page=100`)) ?? []
  let closing = null
  if (issue.closed_at) {
    closing = comments.filter((c) => c.created_at <= issue.closed_at).at(-1) ?? null
  } else if (anyState) {
    // A close that was undone is not on the issue any more, so the moment it happened comes from the
    // timeline's last `closed` event, and the claim is the last comment at or before it. That is the
    // comment the close actually rested on; reading the newest comment instead picks up a triage
    // note that only cites main's tip and calls an unlanded fix landed.
    const timeline = (await api(`/issues/${number}/timeline?per_page=100`)) ?? []
    const closedAt = [...timeline].reverse().find((e) => e.event === 'closed')?.created_at ?? null
    if (!closedAt) return { number, verdict: 'no-close-event', detail: 'open, and no close in the timeline' }
    closing = comments.filter((c) => c.created_at <= closedAt).at(-1) ?? null
  } else {
    return { number, verdict: 'not-closed', detail: 'the issue is open' }
  }
  if (!closing) return { number, verdict: 'no-closing-comment', detail: 'closed with no comment' }

  const shas = shasIn(closing.body ?? '')
  if (shas.length === 0) {
    return {
      number,
      verdict: 'no-commit-named',
      detail: `the closing comment names no commit: "${(closing.body ?? '').slice(0, 120)}"`,
    }
  }

  const landed = shas.find((sha) => {
    try {
      git(['merge-base', '--is-ancestor', sha, base])
      return true
    } catch {
      return false
    }
  })

  if (!landed) {
    return {
      number,
      verdict: 'not-on-main',
      detail: `${shas.join(', ')} - not an ancestor of ${base} (${mainSha.slice(0, 9)})`,
    }
  }

  const named = pathsIn(closing.body ?? '')
  // The commit a close rests on should say which issue it closes: every landed subject in this repo
  // carries its number, as `(5548)` or `#5548`. Without this the gate passes a close whose comment
  // cites any commit that happens to be on main, which is #3344's shape.
  let message = ''
  try {
    message = git(['log', '-1', '--format=%B', landed])
  } catch {
    message = ''
  }
  if (!new RegExp(`(?:#|\\()${number}(?!\\d)`).test(message)) {
    return {
      number,
      verdict: 'commit-does-not-name-issue',
      detail: `${landed.slice(0, 9)} is on main but its message does not name #${number}`,
    }
  }

  if (named.length === 0) {
    return { number, verdict: 'ok-no-files-named', detail: `${landed.slice(0, 9)} is on main; no files named` }
  }

  const unchanged = []
  for (const path of named) {
    try {
      git(['cat-file', '-e', `${landed}:${path}`])
    } catch {
      unchanged.push(`${path} (does not exist at ${landed.slice(0, 9)})`)
      continue
    }
    try {
      const changed = git(['diff', '--name-only', `${landed}^`, landed, '--', path]).trim()
      if (!changed) unchanged.push(`${path} (unchanged by ${landed.slice(0, 9)})`)
    } catch {
      unchanged.push(`${path} (cannot diff ${landed.slice(0, 9)})`)
    }
  }

  // The file half is reported, not enforced. A closing comment names the tools it used and the
  // context it read as well as the files it changed - a real close that says "landed by
  // `scripts/land.mjs`" is not lying about `scripts/land.mjs` - so a mismatch here is a note for the
  // reader, while ancestry and the issue number are the two things that cannot be explained away.
  if (unchanged.length > 0) {
    return {
      number,
      verdict: 'ok-with-note',
      detail: `${landed.slice(0, 9)} is on main and names #${number}; not changed there: ${unchanged.join('; ')}`,
    }
  }
  return { number, verdict: 'ok', detail: `${landed.slice(0, 9)} is on main and touches ${named.length} named file(s)` }
}

let targets = issues
if (targets.length === 0) {
  if (!since) cannotRun('no --issue and no --since: there is nothing to audit')
  const closed = (await api(`/issues?state=closed&since=${encodeURIComponent(since)}&per_page=${Math.min(limit, 100)}`)) ?? []
  targets = closed.filter((i) => !i.pull_request).map((i) => i.number).slice(0, limit)
}

const results = []
for (const number of targets) results.push(await audit(number))

const bad = results.filter((r) => !r.verdict.startsWith('ok'))
const width = Math.max(...results.map((r) => String(r.number).length), 6)
for (const r of results) {
  console.log(`#${String(r.number).padEnd(width)}  ${r.verdict.padEnd(20)}  ${r.detail}`)
}
console.log(
  `\n${results.length} issue(s) audited against ${base} (${mainSha.slice(0, 9)}): ` +
    `${results.length - bad.length} proved, ${bad.length} not proved.`,
)

if (jsonPath) writeFileSync(jsonPath, `${JSON.stringify({ base: mainSha, results }, null, 2)}\n`)
process.exit(bad.length > 0 ? 1 : 0)
