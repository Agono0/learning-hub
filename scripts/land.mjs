#!/usr/bin/env node
/**
 * Land a pull request as a squash commit whose message carries no `Co-authored-by` trailer.
 *
 * Why this exists. A squash merge inherits its body from the branch's commit messages, so a
 * placeholder co-author on any branch commit becomes a co-author on main, on a public repo. The
 * merge API only prevents that if the caller sends `commit_message` itself: passing `commit_title`
 * alone leaves the body to GitHub, and the body is where the trailer lives. This script composes
 * the message, strips every `Co-authored-by` line from it, refuses to merge if one survives, and
 * prints how many commits it stripped, so the removal is visible in the run instead of trusted.
 *
 * Usage:
 *   GITHUB_TOKEN=... node scripts/land.mjs 4530              # mark ready if draft, then land
 *   GITHUB_TOKEN=... node scripts/land.mjs 4530 --dry-run    # print the message, merge nothing
 *   node scripts/land.mjs 4530 --token-file ~/.gh-token      # token from a file instead of env
 *
 * It does not merge main into the branch, run gates, or check commit identity: those stay with the
 * lane, because they need a worktree. This is only the write at the end.
 */

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const API = 'https://api.github.com'
const REPO = process.env.LAND_REPO || 'Agono0/learning-hub'

/** A trailer line, at any indentation, in any case, in a subject or a body. */
export const CO_AUTHOR = /^[ \t]*co-authored-by[ \t]*:/i

/**
 * Remove every `Co-authored-by` line from one commit message, and keep the rest as written.
 * Blank-line runs left behind at the end are trimmed so a stripped trailer does not leave the
 * message ending in whitespace.
 */
export function stripCoAuthors(text) {
  if (!text) return ''
  return text
    .split('\n')
    .filter((line) => !CO_AUTHOR.test(line))
    .join('\n')
    .replace(/\s+$/, '')
}

/**
 * Compose the squash commit's title and body from a pull request's own commits.
 *
 * `stripped` counts the commits that carried at least one trailer, which is the number the run
 * prints: it says how much was removed, and a zero says nothing was there to remove.
 */
export function composeSquashMessage({ number, title, commits }) {
  const parts = []
  let stripped = 0
  for (const commit of commits) {
    const raw = commit?.commit?.message ?? commit?.message ?? ''
    const clean = stripCoAuthors(raw)
    if (clean !== raw.trim()) stripped += 1
    if (clean) parts.push(clean)
  }
  return { title: `${title} (${number})`, body: parts.join('\n\n'), stripped }
}

/** Throws rather than letting a trailer reach main. */
export function assertNoTrailer(text, where) {
  const offending = (text || '')
    .split('\n')
    .filter((line) => CO_AUTHOR.test(line))
  if (offending.length) {
    throw new Error(`${where} still carries a Co-authored-by line; refusing to merge`)
  }
}

function tokenFrom(argv) {
  const env = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (env) return env.trim()
  const i = argv.indexOf('--token-file')
  if (i >= 0 && argv[i + 1]) {
    return readFileSync(argv[i + 1], 'utf8').trim()
  }
  throw new Error('set GITHUB_TOKEN, GH_TOKEN, or pass --token-file')
}

async function call(token, path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `bearer ${token}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  const parsed = text ? JSON.parse(text) : {}
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`)
  return parsed
}

async function markReady(token, pr) {
  if (!pr.draft) return pr
  await call(token, '/graphql', {
    method: 'POST',
    body: {
      query:
        'mutation($id:ID!){markPullRequestReadyForReview(input:{pullRequestId:$id}){pullRequest{isDraft}}}',
      variables: { id: pr.node_id },
    },
  })
  return call(token, `/repos/${REPO}/pulls/${pr.number}`)
}

export async function land({ number, token, dryRun = false, log = console.log }) {
  const pr = await call(token, `/repos/${REPO}/pulls/${number}`)
  const commits = await call(token, `/repos/${REPO}/pulls/${number}/commits?per_page=100`)
  const message = composeSquashMessage({ number, title: pr.title, commits })
  assertNoTrailer(message.title, 'the title')
  assertNoTrailer(message.body, 'the body')

  if (dryRun) {
    log(`dry run ${number}: stripped_trailers=${message.stripped}`)
    log(`title: ${message.title}`)
    log(`body:\n${message.body}`)
    return { dryRun: true, ...message }
  }

  const ready = await markReady(token, pr)
  const merged = await call(token, `/repos/${REPO}/pulls/${number}/merge`, {
    method: 'PUT',
    body: {
      merge_method: 'squash',
      sha: ready.head.sha,
      commit_title: message.title,
      commit_message: message.body,
    },
  })
  log(
    `landed ${number} stripped_trailers=${message.stripped} merged=${merged.merged} sha=${merged.sha} ${merged.message || ''}`.trim(),
  )
  return { ...message, merged: merged.merged, sha: merged.sha }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const argv = process.argv.slice(2)
  const number = Number(argv.find((a) => /^\d+$/.test(a)))
  if (!number) {
    console.error('usage: node scripts/land.mjs <pr-number> [--dry-run] [--token-file PATH]')
    process.exit(2)
  }
  try {
    await land({ number, token: tokenFrom(argv), dryRun: argv.includes('--dry-run') })
  } catch (err) {
    console.error(String(err.message || err))
    process.exit(1)
  }
}
