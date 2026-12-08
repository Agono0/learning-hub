#!/usr/bin/env node
/**
 * An issue closed as completed has to name a commit that is actually on main, and that commit has
 * to be the one that closed it (#5454).
 *
 * Five issues were closed `completed` on 6 December with their work still on branches that were
 * never merged, and #3344 in the same shape. In each case the closing comment named a branch or a
 * pull request, which is the right thing for a comment to do; the failure was reading a reference
 * to a commit as the commit landing. Nothing checked it, so the record said "fixed" while main had
 * none of it, and the record is what someone reads when they want to know whether a page was fixed.
 * #2370 then shows why a cleanup is not enough: it was closed a second time at 23:42Z citing
 * `f6f6c82ae` and `apps/web/app/resurface/page.tsx:143`, and `f6f6c82ae` is an unrelated planner
 * commit.
 *
 * Three things are asserted about the comment a close rested on:
 *
 * 1. it names a commit, by sha;
 * 2. that commit is an ancestor of `origin/main` - fetched, not a local main that may be stale;
 * 3. that commit's message names the issue, as `(5548)` or `#5548`. Without this the gate passes a
 *    close that cites any commit that happens to be on main, which is #3344's shape and half of
 *    #2370's. Every landed subject in this repo already carries its number.
 *
 * Files a comment names are reported, not enforced: a real close that says it landed by
 * `scripts/land.mjs` is not lying about `scripts/land.mjs`, and a gate that fails the ordinary case
 * gets baselined away instead of read.
 *
 * ## Where it runs
 *
 * This is an audit, not a per-push CI step: it reads the GitHub API, and a check that needs a token
 * and a request per push is a rate-limit generator on an account that is already throttled. Run it
 * by hand or on a schedule over the closes you care about:
 *
 *   node scripts/check-close-proof.mjs --issue 5454 --issue 5964
 *   node scripts/check-close-proof.mjs --since 2026-12-06T00:00:00Z --limit 50
 *
 * The verdict itself is separable from the fetch, which is what makes it testable without a network:
 * `--from file.json` reads `[{ "number": 2370, "body": "<the closing comment>" }]` and audits those
 * claims with git alone. `scripts/check-close-proof.test.mjs` is that path, over the six closes that
 * motivated the gate.
 *
 * Exit codes, the repo's convention:
 *   0  every audited close's proof holds
 *   1  at least one close could not be proved
 *   2  could not run: no token, no network, no origin/main, or the API refused
 *
 * The token is read from --token-file or GITHUB_TOKEN and is never printed.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const issues = []
let since = null
let limit = 50
let tokenFile = null
let jsonPath = null
let fromPath = null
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
  else if (a === '--from') fromPath = args[++i]
  else if (a === '--repo') repo = args[++i]
  else if (a === '--base') base = args[++i]
  else if (a === '--any-state') anyState = true
  else if (a === '--help' || a === '-h') {
    console.log(
      'usage: node scripts/check-close-proof.mjs --issue N [--issue N ...] [--since ISO] [--limit N]\n' +
        '       [--from file.json] [--any-state] [--token-file P] [--json P] [--repo owner/name] [--base ref]',
    )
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

function git(argv) {
  return execFileSync('git', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

// The ancestry question is about main as it is now, so main is fetched first. A stale local ref
// would answer about yesterday and call a landed commit unlanded. Offline mode reads the local
// ref only, which is why it is the test path and not the audit path.
let mainSha
try {
  mainSha = git(['rev-parse', base]).trim()
} catch {
  cannotRun(`cannot resolve ${base}: fetch origin first`)
}

/** A commit id a comment names: seven to forty hex characters, not part of a longer word. */
const SHA = /(?<![0-9a-z])[0-9a-f]{7,40}(?![0-9a-z])/gi
/** A repository path a comment names, in backticks, with a directory, an extension and maybe a line. */
const PATH = /`([A-Za-z0-9_.@-]+(?:\/[A-Za-z0-9_.@-]+)+)(?::\d+(?:-\d+)?)?`/g

function shasIn(text) {
  const found = (text.match(SHA) ?? []).map((s) => s.toLowerCase())
  // Only keep ids git can resolve: a word of hex letters such as "added" is not a commit.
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

/**
 * Closes whose landing commit did not name the issue.
 *
 * The third assertion below is that the cited commit's message names the issue. A landing that
 * forgot it leaves an issue that is genuinely fixed with no honest way to close it: a hand close
 * reds this gate, and a commit whose only content is the number is a cosmetic commit that teaches
 * the wrong thing about what a close is worth. So the exception is data a reviewer can read - one
 * row per close, naming the commit on main and the reason - rather than a loosened rule. Keep the
 * file small: a row is deleted once the close it explains is old enough that nobody will re-audit
 * it, and a row naming a commit that is not the one this close rests on does not excuse anything.
 *
 * `CLOSE_PROOF_ALLOW` points the gate at another file, which is how its own cases test this path.
 */
const ALLOW_FILE =
  process.env.CLOSE_PROOF_ALLOW ??
  join(dirname(fileURLToPath(import.meta.url)), 'close-proof-allow.json')

function allowlistEntry(number, landed) {
  let rows
  try {
    rows = JSON.parse(readFileSync(ALLOW_FILE, 'utf8')).allow ?? []
  } catch {
    return null
  }
  const row = rows.find((r) => Number(r.issue) === number)
  if (!row || typeof row.reason !== 'string' || !row.reason.trim()) return null
  // The comment may cite a short sha and the row names the full one, so either being a prefix of the
  // other is the same commit; anything else is a different commit and excuses nothing.
  const named = String(row.commit ?? '').toLowerCase()
  const cited = landed.toLowerCase()
  return named && (cited.startsWith(named) || named.startsWith(cited)) ? row : null
}

/**
 * The verdict for one close, from the comment body alone plus the local git objects. No network, no
 * token: this is the half that a test can hold still.
 */
function verdictFor(number, body) {
  const shas = shasIn(body)
  if (shas.length === 0) {
    return {
      number,
      verdict: 'no-commit-named',
      detail: `the closing comment names no commit: "${body.slice(0, 120)}"`,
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

  let message = ''
  try {
    message = git(['log', '-1', '--format=%B', landed])
  } catch {
    message = ''
  }
  if (!new RegExp(`(?:#|\\()${number}(?!\\d)`).test(message)) {
    const allowed = allowlistEntry(number, landed)
    if (allowed) {
      return {
        number,
        verdict: 'ok-allowlisted',
        detail: `${landed.slice(0, 9)} is on main; its message does not name #${number} and ${ALLOW_FILE.split('/').pop()} accepts it: ${allowed.reason}`,
      }
    }
    return {
      number,
      verdict: 'commit-does-not-name-issue',
      detail: `${landed.slice(0, 9)} is on main but its message does not name #${number}`,
    }
  }

  const named = pathsIn(body)
  if (named.length === 0) {
    return {
      number,
      verdict: 'ok-no-files-named',
      detail: `${landed.slice(0, 9)} is on main; no files named`,
    }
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

  if (unchanged.length > 0) {
    return {
      number,
      verdict: 'ok-with-note',
      detail: `${landed.slice(0, 9)} is on main and names #${number}; not changed there: ${unchanged.join('; ')}`,
    }
  }
  return {
    number,
    verdict: 'ok',
    detail: `${landed.slice(0, 9)} is on main and touches ${named.length} named file(s)`,
  }
}

function report(results) {
  const bad = results.filter((r) => !r.verdict.startsWith('ok'))
  const width = Math.max(...results.map((r) => String(r.number).length), 6)
  for (const r of results) {
    console.log(`#${String(r.number).padEnd(width)}  ${r.verdict.padEnd(26)}  ${r.detail}`)
  }
  console.log(
    `\n${results.length} issue(s) audited against ${base} (${mainSha.slice(0, 9)}): ` +
      `${results.length - bad.length} proved, ${bad.length} not proved.`,
  )
  if (jsonPath) writeFileSync(jsonPath, `${JSON.stringify({ base: mainSha, results }, null, 2)}\n`)
  process.exit(bad.length > 0 ? 1 : 0)
}

if (fromPath) {
  let claims
  try {
    claims = JSON.parse(readFileSync(fromPath, 'utf8'))
  } catch (error) {
    cannotRun(`cannot read --from: ${error.message}`)
  }
  if (!Array.isArray(claims)) cannotRun('--from expects a JSON array of { number, body }')
  report(claims.map((c) => verdictFor(Number(c.number), String(c.body ?? ''))))
}

let token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN ?? null
if (tokenFile) {
  try {
    token = readFileSync(tokenFile, 'utf8').trim()
  } catch (error) {
    cannotRun(`cannot read --token-file: ${error.message}`)
  }
}
if (!token) cannotRun('no token: pass --token-file, set GITHUB_TOKEN, or audit a file with --from')

try {
  git(['fetch', '--quiet', 'origin', 'main'])
} catch (error) {
  cannotRun(`git fetch origin main failed: ${String(error.stderr ?? error.message).trim()}`)
}
mainSha = git(['rev-parse', base]).trim()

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

async function audit(number) {
  const issue = await api(`/issues/${number}`)
  if (!issue)
    return { number, verdict: 'could-not-read', detail: 'the API did not return the issue' }

  const comments = (await api(`/issues/${number}/comments?per_page=100`)) ?? []
  let closing = null
  if (issue.closed_at) {
    closing = comments.filter((c) => c.created_at <= issue.closed_at).at(-1) ?? null
  } else if (anyState) {
    // A close that was undone is not on the issue any more, so the moment it happened comes from the
    // timeline's last `closed` event, and the claim is the last comment at or before it.
    const timeline = (await api(`/issues/${number}/timeline?per_page=100`)) ?? []
    const closedAt = [...timeline].reverse().find((e) => e.event === 'closed')?.created_at ?? null
    if (!closedAt)
      return { number, verdict: 'no-close-event', detail: 'open, and no close in the timeline' }
    closing = comments.filter((c) => c.created_at <= closedAt).at(-1) ?? null
  } else {
    return { number, verdict: 'not-closed', detail: 'the issue is open' }
  }
  if (!closing) return { number, verdict: 'no-closing-comment', detail: 'closed with no comment' }
  return verdictFor(number, closing.body ?? '')
}

let targets = issues
if (targets.length === 0) {
  if (!since) cannotRun('no --issue, no --since and no --from: there is nothing to audit')
  const closed =
    (await api(
      `/issues?state=closed&since=${encodeURIComponent(since)}&per_page=${Math.min(limit, 100)}`,
    )) ?? []
  targets = closed
    .filter((i) => !i.pull_request)
    .map((i) => i.number)
    .slice(0, limit)
}

const results = []
for (const number of targets) results.push(await audit(number))
report(results)
