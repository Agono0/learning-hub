#!/usr/bin/env node
/**
 * Did the landing I just made actually become main's tip, and is it the shape the door produces?
 *
 * Why this exists. `landing-stamp.yml` is the real detector, and it runs on a push to main. It cannot
 * run while the workflows are off, and on 2026-12-08 they were off for a reason the owner set. So the
 * bypasses happen where nothing watches: 422 of the 435 first-parent commits on main since the newest
 * stamped commit are two-parent merges, i.e. landings that came through GitHub's merge button rather
 * than through `scripts/land.mjs`. A door that only checks its own work cannot see that, and a report
 * that only counts what the door did will call the day clean.
 *
 * This is the check the door runs itself, after every landing, with no workflow in the path:
 *
 *   node scripts/post-land-verify.mjs --expected <sha the door landed>
 *
 * Three questions, in the order that makes a failure readable:
 *   1. is main's tip the commit the door landed? If not, something landed on top of it (or on top of
 *      the attempt), and the door's own verdict no longer describes main.
 *   2. does the tip have exactly one parent? A two-parent tip is a merge, which the door never makes.
 *   3. does the tip carry the four landing trailers (`Landed-By`, `Landed-Side`, `Landed-PR`,
 *      `Landed-Head`)? The same four `landing-stamp.yml` reads, named the same way, so the two cannot
 *      drift into disagreeing about what a landing looks like.
 *
 * Exit 0 the landing is the tip and looks like the door's; 1 it does not; 2 could not run (no
 * expected commit, a fetch that failed, a ref that is not there). Exit 2 is this repo's "could not
 * run" and must never be read as a pass.
 *
 * What this cannot see, stated here so nobody trusts it further: a landing made by somebody else, on
 * top of a clean tip, minutes later, looks exactly like a tip the door never made. This check asks
 * about the moment it runs. `landing-stamp.yml`, once the workflows are back, is the check that asks
 * about every commit after the cutover.
 */
import { execFileSync } from 'node:child_process'

const argv = process.argv.slice(2)
const value = (name) => {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

const root = value('--root') || process.cwd()
const remote = value('--remote') || 'origin'
const branch = value('--branch') || 'main'
const expected = value('--expected') || process.env.LANDED_COMMIT
/**
 * The four trailers `landing-stamp.yml` reads, with the shape that file requires rather than the
 * name alone. The stamp takes `Landed-Head` only when it is a 40-character sha
 * (`[0-9a-f]\{40\}`) and `Landed-PR` only when a number follows it, so a name-only check here
 * would pass a trailer the stamp then rejects - and the two disagreeing about what a landing looks
 * like is the one thing this check exists to prevent.
 */
const TRAILERS = [
  ['Landed-By', /^Landed-By: *\S/m],
  ['Landed-Side', /^Landed-Side: *\S/m],
  ['Landed-PR', /^Landed-PR: *#?[0-9]+/m],
  ['Landed-Head', /^Landed-Head: *[0-9a-f]{40}\b/m],
]

if (!expected) {
  console.error('post-land-verify: could not run: no --expected <sha> (or LANDED_COMMIT) to check against')
  process.exit(2)
}

const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

let tip
try {
  git(['fetch', '--quiet', remote, branch])
  tip = git(['rev-parse', `${remote}/${branch}`])
} catch (error) {
  console.error(`post-land-verify: could not run: git fetch ${remote} ${branch} failed: ${error.message.split('\n')[0]}`)
  process.exit(2)
}

const full = git(['rev-parse', '--verify', `${expected}^{commit}`]).trim()
const subject = git(['log', '-1', '--format=%s', tip])
const parents = git(['rev-list', '--parents', '-n1', tip]).split(/\s+/).slice(1)
const body = git(['log', '-1', '--format=%B', tip])
const missing = TRAILERS.filter(([, shape]) => !shape.test(body)).map(([name]) => name)

const problems = []
if (tip !== full) {
  const isAncestor = (() => {
    try {
      git(['merge-base', '--is-ancestor', full, tip])
      return true
    } catch {
      return false
    }
  })()
  problems.push(
    isAncestor
      ? `main's tip is ${tip} (${subject}), not the commit landed (${full}). Something landed on top of it.`
      : `main's tip is ${tip} (${subject}) and the landed commit ${full} is not an ancestor of it. The landing did not reach main.`,
  )
}
if (parents.length !== 1) {
  problems.push(
    `main's tip has ${parents.length} parents, so it is a merge commit. The door pushes single-parent landings; a merge tip came from the merge button, and nothing in the door saw it.`,
  )
}
if (missing.length > 0) {
  problems.push(`main's tip is missing ${missing.join(', ')}. landing-stamp.yml requires all four.`)
}

if (problems.length === 0) {
  console.log(`post-land-verify: ${tip} is main's tip, one parent, ${TRAILERS.length} trailers`)
  process.exit(0)
}
for (const problem of problems) console.error(`post-land-verify: ${problem}`)
console.error(`post-land-verify: tip ${tip}  ${git(['log', '-1', '--format=%h %ci', tip])}`)
process.exit(1)
