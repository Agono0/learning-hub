#!/usr/bin/env node
/**
 * Land a pull request as a squash commit on `main`, built locally, with one author and no trailer.
 *
 * Why this is not the merge API. A squash merge through the API makes the landed commit's *author*
 * the pull request's author, and PRs opened through the integration are authored by an agent
 * mailbox, so main collects commits written by an agent on a public repo. GitHub also composes the
 * body from the branch's commit messages when the caller sends only a title, which is how a
 * `Co-authored-by:` trailer from a branch commit reaches main. Both come from the same place: the
 * commit is written by the server, out of sight.
 *
 * So this writes the commit here instead:
 *
 * 1. build the merge tree of `origin/main` and the PR head twice, once per git merge strategy, in
 *    two throwaway worktrees, and refuse unless the two trees are identical - a tree this script got
 *    wrong is the one failure nobody would notice later;
 * 2. write one commit on that tree with `origin/main` as its only parent, author and committer both
 *    the repository owner, and a message composed from the PR's own commits with every
 *    `Co-authored-by` line stripped - then read the commit back and refuse to push it if it credits
 *    anyone but the owner, because the squash message is assembled from other people's commits and
 *    carries whatever they carried;
 * 3. push it as a fast-forward to `main`, refusing if main moved while we worked;
 * 4. comment the landed sha on the pull request and close it.
 *
 * A landed pull request therefore reads **closed**, not merged, and that is the shape to expect:
 * `merged` is false on it for ever. Nothing in this repo keys on the difference - no workflow
 * triggers on `closed`, none reads `merged_at`, and `main` carries no branch-protection rule - so
 * the closed shape skips no check and hides no review. The proof that a landing happened is the
 * comment's sha being an ancestor of `main`.
 *
 * Usage:
 *   node scripts/land.mjs 4530 --token-file ~/.gh-token        # land
 *   node scripts/land.mjs 4530 --token-file ~/.gh-token --dry-run
 *
 * ## A base that is stale
 *
 * A squash cut from an older base carries the branch's copy of every file it touched, so anything
 * another lane landed on those files after the branch was cut is silently gone. That happened seven
 * times on 2026-12-07: a squash landed ten seconds after another pull request and deleted the 16
 * option keys that pull request had just restored, and every check the lander runs was happy -
 * main had not moved backwards, the tip was fine, and the tree merged cleanly. What was stale was
 * the branch's content, not the target.
 *
 * So before anything is pushed, every file in the branch's diff is asked what main did to it since
 * the merge base. Two deliberate choices in that guard:
 *
 * - It refuses; it does not auto-merge. An automatic merge would resolve most of these and would
 *   produce a result nobody read, and the whole failure is content changing without a decision.
 *   A lane merges main into its branch and resolves by hand, or it re-cuts.
 * - It prints the file's line count at the merge base, at the branch tip and on main. Those three
 *   numbers are what told the truth on 2026-12-07 (355 at the landing, 355 at the parent, 350 on
 *   main); a bare file list is arguable, three counts are not.
 *
 * `--reconciled "<what you did>"` is the override for a branch that has genuinely been reconciled
 * by hand. It prints what it overrides, the same three counts, and the lane's own words, so the
 * trace is in the output rather than in nobody's memory.
 *
 * ## The only diff that counts
 *
 * Do not decide a landing from `git diff origin/main...<head>`. Three dots is the branch's own
 * changes since it diverged, and a branch that is days behind and has merged main into itself shows
 * work main already got from another lane: on 2026-12-06 three pull requests landed whose three-dot
 * diff named source files that had been on main for hours, so each added one test file and one
 * added a generated tsconfig artifact. The diff that answers "what does this add" is the merge
 * result against main - exactly the tree this script builds and prints. Read that file list, and
 * compare it to what the pull request says it does before the merge goes in.
 *
 * ## A tree you read a moment ago
 *
 * Two refusals in this script exist for the same mistake: landing against a tree that was true when
 * it was read and is not true now. One is `main` - it moves under every lane, so a failed merge is
 * fetched once more and retried before the error stands (#4942). The other is the pull request's own
 * head - a push updates `refs/heads/<branch>` immediately and `refs/pull/<n>/head` a beat later, so
 * a landing started in the same second can merge a ref that is already one commit old; on
 * 2026-12-06 that dropped a regeneration from its own landing and the generated table landed stale.
 * Both are fixed by reading again rather than trusting the read, and neither is a loop: one
 * re-fetch, then the error says what it saw.
 *
 * ## A conflict that is semantic, not textual
 *
 * When the head no longer merges into main, do not hand it to `-X ours` or `-X theirs` and do not
 * reach for the API: both throw away one side of a change nobody looked at. Merge main into the
 * branch in the lane's worktree, resolve the conflicted file by hand keeping main's newer block and
 * adding what the branch actually adds - on 2026-12-06 that was main's four parallel reads in
 * `curriculum/route.ts` kept as they were, with the branch's `capability: 'content.read'` argument
 * added to the line above them - commit that merge, and push it to the branch. Then this script
 * merges the branch itself, as it always does, and the resolution is a commit anyone can read.
 *
 * ## What the body says when the box cannot prove the types
 *
 * A typecheck that dies of memory is not a typecheck. Say so in the pull request plainly: which
 * files came back with zero diagnostics, which were killed before they finished, and that the whole
 * program is unverified - for example, "six clean, three SIGKILLed, whole program unverified". A
 * body that says "types verified" on a run that was killed is the one claim nobody can catch from
 * the diff.
 *
 * The token is read from `GITHUB_TOKEN`, `GH_TOKEN`, or `--token-file`, and is also used as the git
 * credential for the fetch and the push, so one flag is enough in a clone with no credential
 * helper. It does not merge main into the branch, run gates, or check commit identity: those need
 * the lane's worktree, and they stay there.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { regenerateGeneratedFiles } from './lib/regenerate-generated.mjs'

const API = 'https://api.github.com'
const REPO = process.env.LAND_REPO || 'Agono0/learning-hub'
export const OWNER_NAME = 'Abdelrhman Mohamed'
export const OWNER_EMAIL = '100796146+Agono0@users.noreply.github.com'

/** A trailer line, at any indentation, in any case, in a subject or a body. */
export const CO_AUTHOR = /^[ \t]*co-authored-by[ \t]*:/i

/** Remove every `Co-authored-by` line from one commit message, and keep the rest as written. */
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
 * prints: it says how much was removed, and a zero says nothing was there to remove. `merges`
 * counts the commits left out because they merge: their message is bookkeeping, and the commits
 * they brought in are in the same list under their own messages.
 */
export function composeSquashMessage({ number, title, commits, trailingIssue = false }) {
  const parts = []
  let stripped = 0
  let merges = 0
  for (const commit of commits) {
    // A merge commit's message is bookkeeping: "Merge main into feat/x" plus a conflict list that
    // describes a state that no longer exists once the squash is written. The commits it merged
    // are in this same list under their own messages, so nothing is lost by leaving it out.
    if ((commit?.parents?.length ?? 0) > 1) {
      merges += 1
      continue
    }
    const raw = commit?.commit?.message ?? commit?.message ?? ''
    const clean = stripCoAuthors(raw)
    if (clean !== raw.trim()) stripped += 1
    if (clean) parts.push(clean)
  }
  // The parts are already stripped one by one; the join is stripped again because the check that
  // matters is on the finished message, not on the pieces it was built from.
  const body = stripCoAuthors(parts.join('\n\n'))
  // A landing names its own pull request in the subject: anything watching landings by number reads
  // this line, and the door composes it, so the door can guarantee it. A trailing number that names
  // a different pull request is refused rather than rewritten, because that is a record that would
  // otherwise be wrong in a way nobody re-reads.
  const trimmed = String(title ?? '').trim()
  // The branch's commits usually open with the same subject the pull request carries, and the squash
  // writes that title above the body already. Keeping the line repeats the subject in every landing
  // message, which is the first thing a reader sees and the second thing they skip. Drop it when it
  // is the same subject, and only then: a first line that says something else is content.
  const firstBreak = body.indexOf('\n')
  const firstLine = (firstBreak === -1 ? body : body.slice(0, firstBreak)).trim()
  const bodyWithoutSubject =
    firstLine === trimmed || firstLine === `${trimmed} (#${number})`
      ? (firstBreak === -1 ? '' : body.slice(firstBreak + 1).replace(/^\s*\n/, ''))
      : body
  const trailing = trimmed.match(/\(#?(\d+)\)$/)
  if (trailing && Number(trailing[1]) !== number) {
    // A trailing number is usually an issue reference - "renders the singular noun (#3838)" - and
    // issue numbers are not landings, so a subject carrying one is not claiming another pull request
    // landed. The pull request's own number is appended after it and the subject stays honest about
    // both. Only a number that really is a pull request is refused, and the caller settles which it
    // is, because that question needs the API.
    if (trailingIssue) {
      return { title: `${trimmed} (#${number})`, body: bodyWithoutSubject, stripped, merges }
    }
    throw new Error(
      `the title ends with (${trailing[1]}) but this is pull request #${number}: a landing subject names the pull request it lands, and this one names another. Fix the title and land again.`,
    )
  }
  return {
    title: trailing ? trimmed : `${trimmed} (#${number})`,
    body: bodyWithoutSubject,
    stripped,
    merges,
  }
}

/**
 * Whether the number a title ends with is an issue rather than a pull request. Both share one
 * numbering space on GitHub, so the only way to tell is to ask. An unreadable answer counts as a
 * pull request: the refusal is the safe direction, and the lane can fix a title in seconds.
 */
export async function trailingNumberIsIssue({ api, token, title, number }) {
  const trailing = String(title ?? '')
    .trim()
    .match(/\(#?(\d+)\)$/)
  if (!trailing || Number(trailing[1]) === number) return false
  try {
    const issue = await api(token, `/repos/${REPO}/issues/${trailing[1]}`)
    return Boolean(issue) && !issue.pull_request
  } catch {
    return false
  }
}

/**
 * The four trailers every landing carries, whichever mode writes the commit. The merge endpoint takes
 * them in `commit_title`/`commit_message`; the commit-tree mode has to write them itself, and it did
 * not, which is why main went red on `landing-stamp` for landings made by the shared script.
 */
export const DOOR_TRAILERS = ['Landed-By', 'Landed-Side', 'Landed-PR', 'Landed-Head']
export const SIDES = ['instinct', 'bro']

export function landingTrailers({ side, number, headSha }) {
  if (!SIDES.includes(side))
    throw new Error(`side must be one of ${SIDES.join(' or ')}, not ${JSON.stringify(side)}`)
  return `Landed-By: Agono0\nLanded-Side: ${side}\nLanded-PR: #${number}\nLanded-Head: ${headSha}`
}

/**
 * Only the four trailers this door writes may reach main from a branch. Anything else - a
 * Signed-off-by, a Co-authored-by, a Reviewed-by - is a claim the door cannot verify, and the four
 * are the only ones it can. The check reads the last paragraph of each commit message, which is
 * where trailers live; a colon in the middle of prose is not a trailer and is not treated as one.
 */
const FOREIGN_TRAILERS = [
  'signed-off-by',
  'co-authored-by',
  'reviewed-by',
  'acked-by',
  'tested-by',
  'reported-by',
  'suggested-by',
  'helped-by',
  'change-id',
]
export function assertOnlyDoorTrailers({ commits }) {
  // A named list rather than "anything that looks like a trailer": real commit messages end with
  // prose like "Note: ..." often enough that the general rule would refuse honest branches, and a
  // guard that cries wolf gets switched off.
  const trailer = /^([A-Za-z][A-Za-z-]{2,30}):\s/
  const found = []
  for (const commit of commits) {
    const raw = commit?.commit?.message ?? commit?.message ?? ''
    const paragraphs = String(raw)
      .trim()
      .split(/\n\s*\n/)
    const last = paragraphs[paragraphs.length - 1] ?? ''
    for (const line of last.split('\n')) {
      const match = line.match(trailer)
      const key = match ? match[1].toLowerCase() : ''
      const foreign =
        key &&
        (FOREIGN_TRAILERS.includes(key) ||
          (key.startsWith('landed-') && !DOOR_TRAILERS.map((t) => t.toLowerCase()).includes(key)))
      if (foreign)
        found.push(`${match[1]}: (${String(commit?.sha ?? '').slice(0, 10) || 'a commit'})`)
    }
  }
  if (found.length) {
    throw new Error(
      `this branch carries trailer(s) the door does not write: ${[...new Set(found)].join(', ')}. Only ${DOOR_TRAILERS.join(', ')} may reach main; remove the others and land again.`,
    )
  }
}

/** Throws rather than letting a trailer reach main. */
export function assertNoTrailer(text, where) {
  const offending = (text || '').split('\n').filter((line) => CO_AUTHOR.test(line))
  if (offending.length) {
    throw new Error(`${where} still carries a Co-authored-by line; refusing to push`)
  }
}

/**
 * Read a `git log -1 --format=...` record and refuse it if it credits anyone but the owner.
 *
 * The message is checked, not only the commits it was built from: a trailer that survived the
 * composer, or one the composer never saw, has to stop the landing here rather than reach main.
 * Identity is the address, so only the address is compared.
 *
 * Format expected: author name, author email, committer name, committer email, then the message.
 */
export function assertCommitIsOwner(raw, where = 'the landed commit') {
  const lines = String(raw ?? '').split('\n')
  const [authorName, authorEmail, committerName, committerEmail, ...message] = lines
  const problems = []
  if (authorEmail !== OWNER_EMAIL)
    problems.push(`author address ${JSON.stringify(authorEmail)} (${authorName})`)
  if (committerEmail !== OWNER_EMAIL)
    problems.push(`committer address ${JSON.stringify(committerEmail)} (${committerName})`)
  const body = message.join('\n')
  const trailer = body.split('\n').find((line) => CO_AUTHOR.test(line))
  if (trailer) problems.push(`a co-author trailer: ${JSON.stringify(trailer.trim())}`)
  if (problems.length > 0) {
    throw new Error(
      `${where} credits someone other than the owner - ${problems.join('; ')}; refusing to push`,
    )
  }
  return true
}

/** The two merges must agree before either is trusted. */
/**
 * Refuse a draft.
 *
 * A draft is the author saying "not yet": the body is still being written, or the lane has not
 * finished the work it means to add. Nothing in the commit makes that visible, so a landing that
 * skips this check squashes work nobody offered - on 2026-12-06 a pass landed #4773 and #4812
 * while both were still drafts. `--allow-draft` exists for the case where a draft is deliberate
 * and somebody has said so out loud.
 */
export function assertNotDraft(pr, { allowDraft = false } = {}) {
  if (!pr || pr.draft !== true || allowDraft) return
  throw new Error(
    `pull request #${pr.number} is a draft: the author has not marked it ready. Mark it ready, or pass --allow-draft when you mean to land it as it stands.`,
  )
}

/**
 * The head the lander fetched has to be the head the pull request now has.
 *
 * A push updates `refs/heads/<branch>` at once and `refs/pull/<n>/head` a beat later, so a landing
 * started in the same second can merge a ref that is already one commit old - on 2026-12-06 a
 * regeneration pushed to a branch was left out of its own landing that way, and the table it
 * regenerated landed stale. The API's `head.sha` is the answer to "what is the branch now"; the
 * fetched ref is what would actually be merged. When they differ, fetch again and look once more.
 */
/**
 * The sha this landing was asked to land has to be the pull request's head.
 *
 * A lane that pushes to a branch which is not its pull request's head gets a landing about a
 * different commit: the comment is true about the pull request and false about the lane's work,
 * which is a false record nobody re-reads. So the expected head is required, and the refusal names
 * both shas and the branch the pull request actually points at - the lane's next step is then to
 * open the pull request from the branch it pushed.
 */
export function assertExpectedHead({ expected, fetched, apiHead, branch, number }) {
  if (!expected) {
    throw new Error(
      `refusing to land #${number}: --expect-head <sha> is required. The door lands the pull request's head, and without the sha the lane pushed there is no way to tell that head from a different branch's. Nothing has been built, pushed or commented.`,
    )
  }
  const wanted = String(expected).trim()
  if (!/^[0-9a-f]{7,40}$/.test(wanted)) throw new Error(`--expect-head ${wanted} is not a sha`)
  const head = apiHead || fetched
  if (head && !head.startsWith(wanted)) {
    throw new Error(
      `refusing to land #${number}: the pull request head is ${String(head).slice(0, 10)} on ${branch || 'an unknown branch'}, not the ${wanted.slice(0, 10)} this landing was asked for. If ${wanted.slice(0, 10)} is on a different branch, open the pull request from that branch. Nothing has been built, pushed or commented.`,
    )
  }
}

export function assertHeadIsFetched(fetched, apiHead) {
  if (!apiHead || fetched === apiHead) return
  throw new Error(
    `the pull request head moved while landing: the fetched head is ${String(fetched).slice(0, 10)} and the pull request now says ${String(apiHead).slice(0, 10)}. Run the landing again.`,
  )
}

export function assertSameTree(first, second) {
  if (first !== second) {
    throw new Error(
      `the merge tree is not reproducible: the recursive merge gave ${first}, the resolve merge gave ${second}; refusing to push`,
    )
  }
}

/**
 * A squash whose tree is main's tree is a commit with no diff: its message describes a change the
 * commit does not contain, and main's log then carries one that describes nothing (#5115). Refuse
 * here, before the commit is written, rather than noticing afterwards.
 */
export function assertTreeChanges(tree, mainTree, number) {
  if (tree === mainTree) {
    throw new Error(
      `nothing to land: the merge of #${number} produces the tree main already has (${String(tree).slice(0, 10)}); a commit from it would describe a change it does not contain`,
    )
  }
}

/**
 * The landing changes the files the pull request changes, and nothing else.
 *
 * The commit is built from a merge of this branch onto this main, so a file the pull request never
 * touched can only be in its diff because the merge got something wrong: a strategy that preferred
 * the branch's older copy, or a rebase that resolved a file the branch never meant to carry. Two
 * rebases on 2026-12-07 would have reverted 26 handlers' access declarations and 71 lines of
 * `auth.ts` that way, and every gate was green on the tree it was handed - the tree was the problem,
 * and nothing was comparing it with what the pull request claimed.
 *
 * A deletion counts: a file the branch deletes is in its own diff, so a file this landing deletes
 * that the branch did not is the same finding.
 */
export function assertOnlyClaimedFiles({ repo, mainSha, headSha, commit, generated = [] }) {
  const mergeBase = git(['merge-base', mainSha, headSha], { cwd: repo })
  const claimed = new Set(
    git(['diff', '--name-only', mergeBase, headSha], { cwd: repo }).split('\n').filter(Boolean),
  )
  const landed = git(['diff', '--name-only', mainSha, commit], { cwd: repo })
    .split('\n')
    .filter(Boolean)
  // The door regenerates artefacts into this same tree a few steps before the commit is written, so a
  // file it wrote itself is in the landing's diff without being in the pull request's. Accepting those
  // is not a loosening: `generated` is the set the landing's own regeneration reported writing, so a
  // branch cannot put a path in it, and every other unclaimed path is still refused by name. The
  // refusal below used to fire on the door's own output, which cost one landing attempt every time a
  // generated file moved (#8373, #8364, #8380 all paid it).
  const regenerated = new Set(generated)
  const excused = landed.filter((file) => !claimed.has(file) && regenerated.has(file))
  const unclaimed = landed.filter((file) => !claimed.has(file) && !regenerated.has(file))
  // The files in the landing's diff that the pull request itself changes. A landing with none of them
  // carries none of the pull request, whatever its message says.
  const claimedLanded = landed.filter((file) => claimed.has(file))
  if (unclaimed.length > 0) {
    throw new Error(
      `the landing changes ${unclaimed.length} file(s) the pull request does not: ${unclaimed.slice(0, 10).join(', ')}${
        unclaimed.length > 10 ? ` (+${unclaimed.length - 10} more)` : ''
      }. A file the branch never touched is in the merge result because the merge resolved it, and pushing it overwrites what main has. Re-cut the branch from main, or merge main into it and resolve those files by hand, then land.`,
    )
  }
  return { claimed: claimed.size, landed: landed.length, unclaimed, excused, claimedLanded }
}

/**
 * The landing has to carry the change it says it lands.
 *
 * `assertTreeChanges` refuses a squash whose tree is main's tree, and the door's own regeneration is
 * enough to make the tree differ: on 2026-12-08 a landing committed one file, `scripts/gate-map.json`,
 * which the door had just written itself, and none of the pull request's. Its message described the
 * pull request and its diff contained none of it, which is the commit that guard exists to refuse,
 * arriving by the one route the guard cannot see. So it is refused here, by name.
 *
 * A pull request that only regenerates an artefact is not this case: those paths are the pull
 * request's own, so `claimedLanded` is not empty and the landing goes ahead.
 */
export function assertLandingCarriesThePullRequest({ claim, number }) {
  if (claim.claimedLanded.length > 0) return
  // An empty landing is `assertTreeChanges`' refusal, not this one, and it fires earlier.
  if (claim.excused.length === 0) return
  throw new Error(
    `refusing to land #${number}: the landing's whole diff is the door's own regeneration (${claim.excused
      .slice(0, 10)
      .join(', ')}${claim.excused.length > 10 ? ` (+${claim.excused.length - 10} more)` : ''}) and none of it is a file the pull request changes. A commit from it would describe #${number}'s change and contain none of it. Nothing has been pushed or commented. If the pull request's change is already on main, close it; if a generated artefact is stale, carry the regenerated file in the pull request's own commit.`,
  )
}

/**
 * Read the landing back off main by the object graph, not by the ref the push just advertised.
 *
 * The push and the `ls-remote` after it ask the same server the same question twice: a proxy, a
 * cache, or a push that raced another writer can agree with itself and still leave the commit off
 * main. This fetches main and asks git whether the commit is an ancestor of it, which is the fact a
 * reader will check by hand anyway.
 *
 * It also refuses a landed commit with more than one parent. A landing here is a squash, and a
 * two-parent commit on main is a landing that took the merge road and skipped every gate in this
 * file - the shape that let #7611 land as a draft with no check behind it.
 */
export function assertLandedOnMain({ repo, remote = 'origin', creds = [], commit }) {
  git([...creds, 'fetch', '--quiet', remote, '+refs/heads/main:refs/remotes/origin/main'], { cwd: repo })
  const onMain = spawnSync('git', ['merge-base', '--is-ancestor', commit, 'refs/remotes/origin/main'], {
    cwd: repo,
  })
  if (onMain.status !== 0) {
    throw new Error(
      `the push reported success but ${commit.slice(0, 10)} is not an ancestor of ${remote}/main after a fetch; the commit is not on main, whatever the ref advertisement said`,
    )
  }
  // A landing here is a squash, so it has one parent. What a two-parent commit on main means is
  // narrower than the sentence used to say: measured over 2026-12-08, 114 of the 125 two-parent
  // commits carrying a Landed-Side trailer were GitHub's own merge-commit strategy - a reviewed
  // branch merged by the owner, which skipped this door's squash and with it the door's gate, not
  // a bypass by a person. The check can only say what it observes.
  const parents = git(['rev-list', '--parents', '-n', '1', commit], { cwd: repo }).split(' ').length - 1
  if (parents !== 1) {
    throw new Error(
      `the landed commit ${commit.slice(0, 10)} has ${parents} parents. A landing here is a squash with one; a two-parent commit on main did not come from this door, so the door's gate did not run on it`,
    )
  }
  return { commit, parents }
}

/** A push is only a fast-forward if main is still where we built from. */
export function assertMainUnmoved(builtFrom, current, remote = 'origin') {
  if (builtFrom !== current) {
    throw new Error(
      `${remote}/main moved from ${builtFrom.slice(0, 10)} to ${current.slice(0, 10)} while the commit was built; refusing to push, re-run to rebuild on the new tip`,
    )
  }
}

/**
 * The landing lock.
 *
 * Two doors landing at once lose to each other: both build against a main that moves, both push, one
 * wins and the other reports a race it cannot win. The lock is a branch, because a branch is the one
 * ref a create-only push can make atomically: `--force-with-lease=refs/heads/landing-lock:` with an
 * empty expected value succeeds only when the ref does not exist, so two doors racing cannot both
 * believe they hold it. Its tip is the main sha the gates ran against, which is all freshness needs.
 *
 * It is held from just before the gate to just after the push - the eight minutes that would
 * otherwise be spent building a verdict about a main that has moved. Everything slow that does not
 * depend on main standing still (merge tree, regeneration) happens before it is taken.
 *
 * Release is the REST delete, not `git push --delete`: git refuses to delete a ref outside
 * refs/heads and refs/tags, and a lock that cannot be released is a lock that wedges main until it
 * expires. Both break rules are checked here rather than trusted to the other side: a lock older
 * than LOCK_MAX_AGE_MS, or one whose sha is no longer an ancestor of main, is broken and the break is
 * logged so the landing comment can say it happened.
 */
export const LOCK_BRANCH = 'landing-lock'
export const LOCK_MAX_AGE_MS = 45 * 60 * 1000

export function lockBreakReason({ date, now = Date.now(), maxAgeMs = LOCK_MAX_AGE_MS }) {
  const takenAt = Date.parse(date)
  if (!Number.isFinite(takenAt))
    return 'the lock carries no readable time, so its age cannot be trusted'
  if (now - takenAt > maxAgeMs) {
    return `it was taken ${Math.round((now - takenAt) / 60000)} minutes ago, past the ${maxAgeMs / 60000}-minute limit`
  }
  return ''
}

export async function readLandingLock({ api, token }) {
  try {
    const ref = await api(token, `/repos/${REPO}/git/ref/heads/${LOCK_BRANCH}`)
    const sha = ref?.object?.sha
    if (!sha) return null
    const commit = await api(token, `/repos/${REPO}/git/commits/${sha}`)
    // The payload is the lock's commit message: `<side> <utc> <head-sha>`. The commit's parent is
    // the main sha the lock was taken against, which is what freshness is judged on - a lock's own
    // sha is by construction never an ancestor of main.
    return {
      sha,
      date: commit?.committer?.date ?? commit?.author?.date ?? '',
      message: String(commit?.message ?? '').trim(),
      parent: commit?.parents?.[0]?.sha ?? '',
    }
  } catch (err) {
    // No lock is the common answer, and it arrives as a 404.
    if (/-> 404|not found/i.test(String(err.message))) return null
    throw err
  }
}

export async function releaseLandingLock({ api, token, log = () => {} }) {
  const path = `/repos/${REPO}/git/refs/heads/${LOCK_BRANCH}`
  try {
    // The one write that is safe to repeat: deleting a ref twice either deletes nothing the second
    // time or answers that it is already gone. Retried the same way the reads are, because a release
    // lost to a dead socket leaves the lock behind and refuses every later run inside the window.
    await retryTransport(() => api(token, path, { method: 'DELETE' }), {
      method: 'DELETE',
      url: path,
    })
    log(`landing lock: released ${LOCK_BRANCH}`)
  } catch (err) {
    // Already gone is the state we wanted; anything else is worth a line but must not mask the
    // landing that just happened.
    if (/-> 404|-> 422/.test(String(err.message))) return
    log(`landing lock: could not release ${LOCK_BRANCH} - ${String(err.message).slice(0, 200)}`)
  }
}

export async function acquireLandingLock({
  api,
  token,
  repo,
  remote = 'origin',
  creds = [],
  mainSha,
  headSha = '',
  number,
  side = 'instinct',
  log = () => {},
}) {
  const held = await readLandingLock({ api, token })
  if (held) {
    const stale = lockBreakReason({ date: held.date })
    const onMain =
      Boolean(held.parent) &&
      spawnSync('git', ['merge-base', '--is-ancestor', held.parent, 'refs/remotes/origin/main'], {
        cwd: repo,
      }).status === 0
    if (stale || !onMain) {
      log(
        `landing lock: breaking the one held at ${held.sha.slice(0, 10)} (${held.message || 'no payload'}) - ${
          stale ||
          `the main sha it was taken against (${held.parent.slice(0, 10)}) is no longer on main`
        }`,
      )
      await releaseLandingLock({ api, token, log })
    } else {
      throw new Error(
        `another door holds the landing lock at ${held.sha.slice(0, 10)} (taken ${held.date || 'at an unreadable time'}). Nothing was gated or pushed; land again when it releases.`,
      )
    }
  }
  // The lock's tip is a commit whose parent is the main sha the gates ran against and whose message
  // is the payload both doors read: `<side> <utc> <head-sha>`. A ref cannot carry content, and a
  // commit is the smallest thing a create-only push can make that can.
  const lockCommit = git(
    [
      'commit-tree',
      git(['rev-parse', `${mainSha}^{tree}`], { cwd: repo }),
      '-p',
      mainSha,
      '-m',
      `${side} ${new Date().toISOString()} ${headSha}`,
    ],
    {
      cwd: repo,
      env: {
        GIT_AUTHOR_NAME: OWNER_NAME,
        GIT_AUTHOR_EMAIL: OWNER_EMAIL,
        GIT_COMMITTER_NAME: OWNER_NAME,
        GIT_COMMITTER_EMAIL: OWNER_EMAIL,
      },
    },
  )
  try {
    // Empty expected value: this succeeds only if the ref does not exist, which is the whole point.
    git(
      [
        ...creds,
        'push',
        '--quiet',
        `--force-with-lease=refs/heads/${LOCK_BRANCH}:`,
        remote,
        `${lockCommit}:refs/heads/${LOCK_BRANCH}`,
      ],
      { cwd: repo },
    )
  } catch (err) {
    throw new Error(
      `the landing lock was taken between the read and the push (${String(err.message).slice(0, 160)}); nothing was gated or pushed`,
    )
  }
  log(
    `landing lock: taken for #${number} at main ${mainSha.slice(0, 10)} (payload "${side} ${new Date().toISOString()} ${headSha}")`,
  )
}

/**
 * The files a branch touches, and what main did to them since the branch was cut.
 *
 * One row per file that main moved after the merge base, with the commits that moved it and the
 * file's line count at the merge base, at the branch tip and on main. `null` is a file that does
 * not exist at that revision, which is what an added file looks like at the base.
 */
export function staleBaseCollisions({ repo, mainSha, headSha }) {
  const mergeBase = git(['merge-base', mainSha, headSha], { cwd: repo })
  const files = git(['diff', '--name-only', mergeBase, headSha], { cwd: repo })
    .split('\n')
    .filter(Boolean)
  const lineCount = (rev, file) => {
    const shown = git(['show', `${rev}:${file}`], { cwd: repo, allowFail: true })
    if (shown && shown.failed) return null
    if (shown === '') return 0
    const rows = shown.split('\n')
    if (rows[rows.length - 1] === '') rows.pop()
    return rows.length
  }
  const collisions = []
  for (const file of files) {
    const moved = git(['log', '--format=%h %s', `${mergeBase}..${mainSha}`, '--', file], {
      cwd: repo,
      allowFail: true,
    })
    const commits = (moved && moved.failed ? '' : moved).split('\n').filter(Boolean)
    if (commits.length === 0) continue
    // A file main moved is only a collision if the branch would push a different copy of it. After a
    // rebase onto main the branch already carries main's version, and main moves every thirty seconds
    // (2026-12-07: 417192b93 -> 176f6fc523 -> 30be5d06cc in three minutes), so refusing on the move
    // alone refuses every rebased branch. Compare content, not the fact that main touched the file.
    const differs = git(['diff', '--quiet', mainSha, headSha, '--', file], {
      cwd: repo,
      allowFail: true,
    })
    if (!differs || !differs.failed) continue
    collisions.push({
      file,
      commits,
      lines: {
        base: lineCount(mergeBase, file),
        head: lineCount(headSha, file),
        main: lineCount(mainSha, file),
      },
    })
  }
  return { mergeBase, files, collisions }
}

/**
 * Refuse a branch whose base is stale, and name every file that collided.
 *
 * See the header: refuse rather than auto-merge, and print the three line counts. A refusal that
 * names the collision lets the lane fix it in one pass instead of guessing at a merge conflict.
 */
export function assertBaseIsCurrent({ repo, mainSha, headSha, reconciled = '', log = () => {} }) {
  const { mergeBase, files, collisions } = staleBaseCollisions({ repo, mainSha, headSha })
  if (collisions.length === 0) return { mergeBase, files: files.length, collisions }
  const at = (count) => (count === null ? 'absent' : String(count))
  const detail = collisions
    .map(
      (collision) =>
        `  ${collision.file}  base ${at(collision.lines.base)}  branch ${at(collision.lines.head)}  main ${at(collision.lines.main)}\n    moved on main by: ${collision.commits.join('; ')}`,
    )
    .join('\n')
  if (!reconciled) {
    throw new Error(
      `${collisions.length} of ${files.length} file(s) in this branch moved on main since it was cut at ${mergeBase.slice(0, 10)}:\n${detail}\nLanding would push the branch's older copy of each file over main's newer one, which is how content has disappeared from main before. Merge main into the branch and resolve those files by hand, or re-cut the branch, then land. If that reconciliation is done and you mean to land anyway, pass --reconciled "<what you did>".`,
    )
  }
  log(
    `OVERRIDING the stale-base guard: ${collisions.length} of ${files.length} file(s) moved on main since this branch was cut at ${mergeBase.slice(0, 10)}. The lane says: ${reconciled}`,
  )
  log(detail)
  return { mergeBase, files: files.length, collisions }
}

function git(args, { cwd, env, allowFail = false } = {}) {
  try {
    return execFileSync('git', args, {
      cwd,
      env: { ...process.env, ...env },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 1 << 28,
    }).trim()
  } catch (err) {
    if (allowFail)
      return { failed: true, stdout: String(err.stdout || ''), stderr: String(err.stderr || '') }
    throw new Error(
      `git ${args.join(' ')} failed: ${String(err.stderr || err.message).slice(0, 400)}`,
    )
  }
}

/**
 * The gate this landing runs on the tree it is about to push.
 *
 * `scripts/check-land-ready.mjs` reads files from a checkout, so the landing commit is checked out
 * into a throwaway worktree first: what it reads is then the tree that goes to main, not the
 * branch's working copy, which is a different thing the moment the merge resolved anything. It runs
 * before the push, so a red stops the landing instead of reporting on one that already happened.
 *
 * Its exit 2 is "could not run" - a base git cannot resolve, a missing binary - and it is refused
 * the same way as a failure. An unverified scan reading as clean is the defect this file exists to
 * stop, so the landing does not get to decide that an absent answer is a good one.
 */
function assertLandReady(commit, base, log, repo) {
  const worktree = mkdtempSync(join(tmpdir(), 'land-ready-'))
  git(['worktree', 'add', '--detach', '--quiet', worktree, commit], { cwd: repo })
  try {
    // The gate is reads-only: the generators, the esbuild bundle and eslint live behind
    // `--with-toolchain` because running them here made the door itself a run, and a lane is not
    // allowed to run a build. The worktree is a checkout of the same repository, so the dependency
    // tree is borrowed rather than installed twice.
    symlinkSync(join(repo, 'node_modules'), join(worktree, 'node_modules'), 'dir')
    const gate = join(worktree, 'scripts', 'check-land-ready.mjs')
    const result = spawnSync(process.execPath, [gate, '--root', worktree, '--base', base], {
      cwd: worktree,
      encoding: 'utf8',
      maxBuffer: 1 << 28,
    })
    const output = `${result.stdout || ''}${result.stderr || ''}`.trim()
    if (result.error) {
      throw new Error(
        `land-ready could not run (${result.error.message}); refusing to push a tree nothing checked`,
      )
    }
    if (result.status === 0) {
      const ok = output.split('\n').filter((line) => line.includes('land-ready: ok'))[0]
      log(`land-ready: ${(ok || 'ok').replace(/^land-ready: /, '')}`)
      // The gates that could not run, so the caller can put them on the pull request instead of
      // leaving them in one lane's scrollback. A named skip is a decision; a silent one is not.
      const skipped = output.split('\n').find((line) => line.includes('land-ready: skipped'))
      if (skipped) log(skipped.trim())
      return skipped ? skipped.trim() : null
    }
    const lines = output
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const failures = lines.filter((line) => line.includes('land-ready: FAIL')).slice(0, 8)
    const detail = failures.length ? failures.join('; ') : lines.slice(-3).join('; ')
    if (result.status === 2) {
      throw new Error(
        `land-ready could not run (exit 2): ${detail}; refusing to push a tree nothing checked`,
      )
    }
    throw new Error(`land-ready refused this tree (exit ${result.status}): ${detail}`)
  } finally {
    rmSync(join(worktree, 'node_modules'), { force: true, recursive: false })
    git(['worktree', 'remove', '--force', worktree], { cwd: repo, allowFail: true })
  }
}

function credentialArgs(tokenFile) {
  if (!tokenFile) return []
  const helper = `!f() { echo username=x-access-token; echo "password=$(cat ${tokenFile})"; }; f`
  return ['-c', `credential.helper=${helper}`]
}

/**
 * A fetch that survives a socket the server has already closed, and that says what went wrong.
 *
 * The door regenerates artefacts for a minute and a half before it touches the API again. A
 * keep-alive socket that sat idle through that window can be dead when it is reused, and undici
 * reports it as `TypeError: fetch failed` with no URL, no status and no cause - which reads exactly
 * like a refusal and killed five consecutive runs on 8 Dec. So a transport failure is retried with
 * a short backoff, and when it still fails the error carries the method, the URL and the cause.
 *
 * Only GET and HEAD are retried. A POST or a PATCH may have created a comment, a ref or a lock
 * before the socket died, and repeating it could create a second one.
 */
async function apiFetch(url, init) {
  const method = String(init.method || 'GET').toUpperCase()
  const retryable = method === 'GET' || method === 'HEAD'
  const attempts = retryable ? 3 : 1
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(url, init)
    } catch (err) {
      lastError = err
      if (attempt === attempts) break
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt))
    }
  }
  const cause = lastError && lastError.cause
  const detail = cause ? ` (${cause.code || cause.message || String(cause)})` : ''
  const tries = retryable ? ` after ${attempts} attempts` : ''
  throw new Error(
    `${method} ${url} failed: ${(lastError && lastError.message) || lastError}${detail}${tries}`,
  )
}

/** Whether an error is a dead socket rather than an answer from the API. */
function isTransportError(err) {
  if (!err) return false
  if (typeof err.status === 'number') return false
  return (
    err instanceof TypeError ||
    /fetch failed|socket hang up|ECONNRESET|EPIPE|ETIMEDOUT|other side closed/i.test(
      String(err.message),
    )
  )
}

/**
 * Run a call up to `attempts` times, but only when the failure was the socket rather than the API,
 * and name the method, the URL, the cause and the attempt count when it finally fails.
 *
 * This exists for the one write that is safe to repeat: deleting the lock ref. A release lost to a
 * closed socket keeps the lock, and a kept lock refuses every later run for the rest of the window
 * and forces a stale-lock break.
 */
export async function retryTransport(fn, { method, url, attempts = 3, backoffMs = 250 }) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn()
    } catch (err) {
      if (!isTransportError(err)) throw err
      lastError = err
      if (attempt === attempts) break
      await new Promise((resolve) => setTimeout(resolve, backoffMs * attempt))
    }
  }
  const prefix = `${method} ${url} failed: `
  const raw = String((lastError && lastError.message) || lastError)
  // A call that already named itself keeps its own wording; wrapping it again would read as two
  // failures and lose the cause the inner message carries.
  const inner = raw.startsWith(prefix) ? raw.slice(prefix.length) : raw
  const cause = lastError && lastError.cause
  const detail = cause ? ` (${cause.code || cause.message || String(cause)})` : ''
  throw new Error(`${prefix}${inner}${detail} after ${attempts} attempts`)
}

async function call(token, path, { method = 'GET', body } = {}) {
  const res = await apiFetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `bearer ${token}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`)
  return text ? JSON.parse(text) : {}
}

/**
 * The merge tree of `mainSha` and `headSha`, computed twice: once by a real merge in a throwaway
 * worktree, once by `merge-recursive` into a temporary index. Returns the tree they agree on.
 */
export function buildMergeTree({ repo, mainSha, headSha, log = () => {} }) {
  const scratch = mkdtempSync(join(tmpdir(), 'land-tree-'))
  const mergeOnce = (name, strategy) => {
    const worktree = join(scratch, name)
    git(['worktree', 'add', '--detach', '--quiet', worktree, mainSha], { cwd: repo })
    try {
      const merged = git(['merge', '--no-commit', '--no-ff', '-s', strategy, headSha], {
        cwd: worktree,
        allowFail: true,
      })
      if (merged && merged.failed) {
        const conflicts = git(['diff', '--name-only', '--diff-filter=U'], {
          cwd: worktree,
          allowFail: true,
        })
        git(['merge', '--abort'], { cwd: worktree, allowFail: true })
        const list = (conflicts.stdout || '').split('\n').filter(Boolean)
        throw new Error(
          `main and the pull request head do not merge cleanly${list.length ? `: ${list.slice(0, 10).join(', ')}${list.length > 10 ? ` (+${list.length - 10} more)` : ''}` : ''}`,
        )
      }
      const tree = git(['write-tree'], { cwd: worktree })
      git(['merge', '--abort'], { cwd: worktree, allowFail: true })
      return tree
    } finally {
      git(['worktree', 'remove', '--force', worktree], { cwd: repo, allowFail: true })
    }
  }
  try {
    // Two merges, two strategies, two fresh worktrees: the tree has to be the same either way
    // before a commit is built on it.
    const fromRecursive = mergeOnce('recursive', 'recursive')
    const fromResolve = mergeOnce('resolve', 'resolve')
    log(`tree recursive=${fromRecursive.slice(0, 10)} resolve=${fromResolve.slice(0, 10)}`)
    assertSameTree(fromRecursive, fromResolve)
    return fromRecursive
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

/**
 * The lander runs from the working tree, so a modified copy can carry a weaker gate than the one
 * on main - and a landing that passed a weaker gate is a green gate over a red main. Refuse unless
 * the copy being run is byte-identical to main's copy, or the caller says in the record why it is
 * not. The override exists for the one honest case: the lander itself is the fix being landed.
 */
function assertLanderIsMain(repo, { override = '' } = {}) {
  const running = git(['hash-object', join(repo, 'scripts', 'land.mjs')], { cwd: repo })
  const onMain = git(['rev-parse', 'refs/remotes/origin/main:scripts/land.mjs'], { cwd: repo })
  if (running === onMain) return { running, onMain, overridden: false }
  if (!override) {
    throw new Error(
      `this is not main's lander: the copy being run is ${running.slice(0, 10)} and origin/main has ` +
        `${onMain.slice(0, 10)}. A modified lander can carry a weaker gate, so it refuses to land. ` +
        `Run main's copy, or pass --lander-override "<why this copy differs>" and the reason goes ` +
        'into the landing comment.',
    )
  }
  return { running, onMain, overridden: true, override }
}

/**
 * What the landing comment says about regenerated files. A landing that quietly regenerated a surface
 * manifest would hide whose change caused the drift, which is the one property the old refusal had
 * that is worth keeping: the comment names the file and, for a lane list, the lanes that moved.
 */
export function regeneratedNote(lines) {
  if (!lines.length) return []
  return [
    'Generated files did not match their inputs at land time, so this landing commit regenerated them:',
    ...lines.map((line) => `- ${line}`),
    '',
  ]
}

/**
 * What the landing comment says about the gate. When the landing reuses a verdict taken on an
 * earlier attempt, the skips belong to that verdict and are still the record for this landing: the
 * sentence "every template gate ran" was printed on a landing whose gate had skipped five, because
 * the state was reset at the top of the second attempt and the gate was not run again.
 */
export function gateSkipNote(gateSkips) {
  return gateSkips
    ? `The landing door could not run ${gateSkips.replace(/^land-ready: skipped - /, '')}. Each one is named rather than assumed, and each returns to the refusing set the moment the toolchain that runs it is installed - this line is the record that they did not answer for this landing.`
    : 'Every template gate in the landing door ran on this tree.'
}

/**
 * What the landing comment says about the generators that could not run. A skip that only reached the
 * lane's console would be a skip nobody reading the pull request can see, and the difference between
 * "the artefacts were current" and "the artefacts were never checked" is the whole point of the line.
 */
export function regenerationSkipNote(lines) {
  if (!lines.length) return []
  return [
    `The landing door regenerates ten class A artefacts before it commits, and ${lines.length} of them could not run on the checkout that landed this:`,
    ...lines.map((line) => `- ${line}`),
    '',
    'A generator that could not run is named rather than assumed. A generator that ran and still disagreed with its own output, or whose output would have deleted a line this branch wrote, refuses the landing instead - that distinction is the whole of this paragraph.',
    '',
  ]
}

/**
 * A `land-ready` verdict is a statement about one tree: the merge of this branch onto one base. When
 * main moves under a landing, the next attempt builds a different tree, so the verdict only carries
 * over if nothing main gained could change what the check would say about this branch.
 *
 * The list of things that can is the whole safety argument, and it is read out of the repository
 * rather than written here: a hand-written list goes stale the moment someone adds a generator. The
 * four prefixes the first version of this used were wrong in both directions - they named
 * `apps/web/` as an input, because the surface subset is generated from the templates written into
 * `t()` calls in product source, and they did not name `scripts/`, so a gate script moving on main
 * left a stale verdict reusable. Both sets are derived below:
 *
 *   generated artefacts and the generators that write them   `scripts/generated-paths.json`
 *   ratchet baselines and the check that measures each       `scripts/baseline-quantities.json`
 *   gate sources                                             `scripts/gate-map.json` `gateSources`
 *   manifests and build inputs                               `VERDICT_INPUTS`
 *
 * and, on top of those, every path this pull request itself touches: a moved file the branch also
 * edits is a conflict or a new diff, either way not the tree the verdict measured.
 */
export const VERDICT_INPUTS = {
  manifests: ['package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'],
  buildInputs: [
    /^tsconfig[^/]*\.json$/,
    /^next\.config\.[a-z]+$/,
    /^\.github\/workflows\//,
    // A lint, format or test config decides what those checks say, and it can sit anywhere: the root,
    // a package, an app. Left out, a change to eslint.config.mjs or apps/web/vitest.config.ts landing
    // inside a reuse window changed the verdict without moving a gate source, so the reused verdict
    // described a tree that no longer existed. The set is matched by name at any depth for the same
    // reason the gate sources are read out of the repository rather than listed: a new app brings its
    // own config and nobody remembers this list.
    /(^|\/)(eslint\.config\.[a-z]+|\.eslintrc(\.[a-z]+)?|eslintignore)$/,
    /(^|\/)(\.prettierrc(\.[a-z]+)?|prettier\.config\.[a-z]+|\.prettierignore)$/,
    /(^|\/)(vitest(\.[a-z0-9]+)?\.config\.[a-z]+|playwright\.config\.[a-z]+|jest\.config\.[a-z]+|knip\.json)$/,
  ],
}

/** A listed generated path is a directory (trailing `/`), a glob (`*`), or one file. */
export function generatedPathMatches(path, pattern) {
  if (pattern.endsWith('/')) return path.startsWith(pattern)
  if (pattern.includes('*')) {
    const re = new RegExp(
      `^${pattern
        .split('*')
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*')}$`,
    )
    return re.test(path)
  }
  return path === pattern
}

/**
 * Which of the files main gained since the verdict was taken can change that verdict. An empty
 * answer is the licence to push the tree that was already certified instead of rebuilding and
 * re-gating; anything else forces the full rebuild, which is the safe default and the #6600 lesson.
 */
export function verdictReuseBlockers({
  moved = [],
  prFiles = [],
  generatedPaths = [],
  baselines = [],
  gateSources = [],
  generatorScripts = [],
  manifests = VERDICT_INPUTS.manifests,
  buildInputs = VERDICT_INPUTS.buildInputs,
}) {
  const pr = new Set(prFiles)
  const base = new Set(baselines)
  const gates = new Set(gateSources)
  const generators = new Set(generatorScripts)
  const blockers = []
  for (const path of moved) {
    let reason = ''
    if (pr.has(path)) reason = 'this pull request touches it too'
    else if (generatedPaths.some((pattern) => generatedPathMatches(path, pattern)))
      reason = 'generated artefact'
    else if (base.has(path)) reason = 'ratchet baseline'
    else if (gates.has(path)) reason = 'gate source'
    else if (generators.has(path)) reason = 'generator script'
    else if (manifests.includes(path)) reason = 'manifest'
    else if (buildInputs.some((re) => re.test(path))) reason = 'build input'
    if (reason) blockers.push({ path, reason })
  }
  return blockers
}

/**
 * The sets a verdict is judged against, derived from the three files that list them, and refused when
 * they come back empty. An empty set is not a quiet no-op: `verdictReuseBlockers` would find nothing
 * to block, so every verdict would become reusable and the landing door would stop gating without
 * saying so. Throwing is the safe direction, because the caller's catch already rebuilds and re-gates.
 */
export function verdictInputsFrom({ generated = {}, quantities = {}, gateMap = {} } = {}) {
  const generatedPaths = (generated.files || []).map((entry) => entry.path).filter(Boolean)
  const generatorScripts = [
    ...new Set((generated.files || []).map((entry) => entry.generator).filter(Boolean)),
  ]
  const baselines = Object.keys(quantities.baselines || {})
  const measuredBy = Object.values(quantities.baselines || {})
    .map((entry) => entry && entry.measuredBy)
    .filter(Boolean)
  const gateSources = [
    ...new Set([
      ...(gateMap.gateSources || []).map((entry) => entry.path).filter(Boolean),
      ...measuredBy,
    ]),
  ]
  if (generatedPaths.length === 0 || gateSources.length === 0) {
    throw new Error(
      'the verdict inputs came back empty (no generated paths or no gate sources), which would make every verdict reusable - rebuilding instead',
    )
  }
  return { generatedPaths, generatorScripts, baselines, gateSources }
}

/** The verdict inputs as the tree that is about to be pushed states them, not as this copy of the
 * script remembers them. A file that cannot be read there is a full rebuild, not an empty set. */
export function readVerdictInputs(repo, sha) {
  const read = (path) => JSON.parse(git(['show', `${sha}:${path}`], { cwd: repo }))
  return verdictInputsFrom({
    generated: read('scripts/generated-paths.json'),
    quantities: read('scripts/baseline-quantities.json'),
    gateMap: read('scripts/gate-map.json'),
  })
}

export async function land({
  number,
  expectHead = '',
  token,
  tokenFile,
  repo,
  dryRun = false,
  gateOnly = false,
  verdictOut = '',
  attempts = 3,
  allowDraft = false,
  side = 'instinct',
  reconciled = '',
  landerOverride = '',
  remote = 'origin',
  log = console.log,
  // Injected so the success path can be driven without network, credentials or the real gate; the
  // defaults are the real functions, so nothing about a production landing changes.
  api = call,
  gate = assertLandReady,
  regenerate = regenerateGeneratedFiles,
}) {
  const pr = await api(token, `/repos/${REPO}/pulls/${number}`)
  assertNotDraft(pr, { allowDraft })
  const commits = await api(token, `/repos/${REPO}/pulls/${number}/commits?per_page=100`)
  assertOnlyDoorTrailers({ commits })
  const trailingIssue = await trailingNumberIsIssue({ api, token, title: pr.title, number })
  const message = composeSquashMessage({ number, title: pr.title, commits, trailingIssue })
  assertNoTrailer(message.title, 'the title')
  assertNoTrailer(message.body, 'the body')

  // A gate that runs for a hundred seconds in silence is indistinguishable from a hang, so every
  // phase says where it is and how long it has taken so far. The output is a pipe, not a terminal;
  // these lines are the only evidence a killed run leaves behind.
  const startedAt = Date.now()
  const phase = (what) => log(`land: ${what} (+${((Date.now() - startedAt) / 1000).toFixed(1)}s)`)
  const creds = credentialArgs(tokenFile)
  const fetchRefs = () =>
    git(
      [
        ...creds,
        'fetch',
        '--quiet',
        remote,
        `+refs/pull/${number}/head:refs/land/pr-${number}`,
        '+refs/heads/main:refs/remotes/origin/main',
      ],
      { cwd: repo },
    )
  const readShas = () => ({
    mainSha: git(['rev-parse', 'refs/remotes/origin/main'], { cwd: repo }),
    headSha: git(['rev-parse', `refs/land/pr-${number}`], { cwd: repo }),
  })

  phase('fetching refs')
  fetchRefs()
  phase('refs fetched')
  const lander = assertLanderIsMain(repo, { override: landerOverride })
  let { mainSha, headSha } = readShas()
  assertExpectedHead({
    expected: expectHead,
    fetched: headSha,
    apiHead: pr.head?.sha,
    branch: pr.head?.ref,
    number,
  })
  // The branch can move between the API read above and this fetch. One re-fetch, then the refusal.
  if (pr.head?.sha && headSha !== pr.head.sha) {
    log(
      `fetched head ${headSha.slice(0, 10)} is not the pull request head ${pr.head.sha.slice(0, 10)}; fetching again`,
    )
    fetchRefs()
    ;({ mainSha, headSha } = readShas())
    const now = await api(token, `/repos/${REPO}/pulls/${number}`)
    assertHeadIsFetched(headSha, now.head?.sha)
  }
  // Before any tree is built and before anything is pushed: what did main do to the files this
  // branch touches, since the branch was cut? A refusal here costs a lane one merge; a landing
  // over it costs whatever the other lane landed.
  // A landing is 85-110 seconds of work - merge tree, regeneration, the gate, the build - and main
  // moves every 30-60 seconds, so the fast-forward check at the end loses a race it cannot win by
  // being careful. On 2026-12-07 #6597 lost it four times in a row with `land-ready: ok` printed
  // every time: a green tree refused for traffic. So rebuild onto the tip and try again, inside one
  // invocation, because a bash call caps at 120 seconds and cannot retry around this.
  //
  // The regeneration runs inside the retry, not before it: each attempt rebuilds the tree from the
  // branch onto the tip it is about to push onto, so the artefacts are current for that base.
  let tree = ''
  let commit = ''
  let pushed = ''
  let regenerated = []
  let regeneratedDetail = []
  let regenerationSkipped = []
  // The verdict the gate returns, and the skip line it prints. Declared here rather than inside the
  // attempt loop: the landing comment reads it after the loop, and a `let` scoped to the loop body
  // made every successful landing throw `gateSkips is not defined` at the comment - after the push,
  // so the commit was on main and the pull request never got its record (#8230's shape, one level
  // down). `scripts/land.test.mjs` caught it as one red on main.
  let gateSkips = null
  const attemptLog = []
  let landedOnAttempt = 0
  let lockHeld = false
  let cheapNext = false
  // Read inside the loop before the push and again after it, on what the remote now holds. The
  // post-landing check used to name a `record` that only existed inside the loop, so every landing
  // that did reach main threw there, logged "bookkeeping did not complete" and returned `closed:
  // false` with the pull request still open (#86fbf595).
  const record = ['%an', '%ae', '%cn', '%ce', '%B'].join('\n')
  let reusedVerdict = null
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    if (attempt > 1) {
      fetchRefs()
      ;({ mainSha, headSha } = readShas())
      log(`attempt ${attempt} of ${attempts}: rebuilding onto main ${mainSha.slice(0, 10)}`)
    }
    try {
      assertBaseIsCurrent({ repo, mainSha, headSha, reconciled, log })

      try {
        tree = buildMergeTree({ repo, mainSha, headSha, log })
      } catch (err) {
        // A stale view of main is indistinguishable from a real conflict until it is fetched again,
        // and main moves under every lane while it works. One retry after a fetch, then the error
        // stands and says it retried.
        log(`merge did not apply: ${err.message.slice(0, 160)}`)
        log('fetching main once and retrying')
        fetchRefs()
        ;({ mainSha, headSha } = readShas())
        try {
          tree = buildMergeTree({ repo, mainSha, headSha, log })
        } catch (retryErr) {
          throw new Error(`${retryErr.message} (retried once after re-fetching main)`)
        }
      }
      phase('merge tree built')

      // A stale generated artifact used to be a refusal and nothing more: the gate could only say no, and
      // a branch whose catalogs were one input behind cost the lane a run (#6283). Regenerate it here,
      // re-verify with the generator's own --check, and commit the regenerated tree - unless regenerating
      // would delete a line the branch itself added, in which case the landing stops rather than commit
      // the generator's answer over a person's work.
      //
      // The order is the fix: regenerate, then check, then land. `assertLandReady` below runs the gate in
      // a worktree of the commit this function is about to push, so the verdict is taken on the merged
      // tree including this regeneration. Take the verdict before this line and it measures a tree that
      // is not the one that lands - which is what happened on #6552, whose landing comment says the gates
      // ran at `b807ef37` (the branch head) while `417192b93` is what landed; that landing left
      // `gen-surface-catalogs --check` failing on a subset nothing regenerated, and every landing after
      // it refused on that inconsistency instead of on its own diff. Do not move this call below the
      // commit or below `assertLandReady` because it looks tidier there.
      regenerated = []
      if (!cheapNext) {
        ;({ tree, regenerated: regeneratedDetail = [], skipped: regenerationSkipped = [] } = regenerate({
          repo,
          tree,
          mainSha,
          headSha,
          log: (line) => {
            log(line)
            regenerated.push(line)
          },
        }))
      } else {
        log(
          'traffic:rebase-only - the commits main gained touch nothing a generator reads, so the artefacts are still current',
        )
      }
      if (regenerationSkipped.length) {
        log(`artefacts: ${regenerationSkipped.length} generator(s) could not run: ${regenerationSkipped.join('; ')}`)
      }
      phase('artefacts regenerated')

      // Before the commit is written: a squash of a branch whose content is already on main has no diff.
      assertTreeChanges(tree, git(['rev-parse', `${mainSha}^{tree}`], { cwd: repo }), number)

      const messageFile = join(mkdtempSync(join(tmpdir(), 'land-msg-')), 'message')
      const landedTrailers = landingTrailers({ side, number, headSha })
      writeFileSync(messageFile, `${message.title}\n\n${message.body}\n\n${landedTrailers}\n`)
      const identity = {
        GIT_AUTHOR_NAME: OWNER_NAME,
        GIT_AUTHOR_EMAIL: OWNER_EMAIL,
        GIT_COMMITTER_NAME: OWNER_NAME,
        GIT_COMMITTER_EMAIL: OWNER_EMAIL,
      }
      commit = git(['commit-tree', tree, '-p', mainSha, '-F', messageFile], {
        cwd: repo,
        env: identity,
      })

      // The commit exists and is not pushed yet: this is the last place a wrong identity can be caught
      // without touching main.
      assertCommitIsOwner(
        git(['log', '-1', `--format=${record}`, commit], { cwd: repo }),
        'the commit about to be pushed',
      )

      // The tree is the merge of this branch onto this main, so a file the pull request never touched
      // can only be in it because the merge got something wrong. Last cheap look before the lock.
      const claim = assertOnlyClaimedFiles({
        repo,
        mainSha,
        headSha,
        commit,
        generated: regeneratedDetail.map((entry) => entry.file),
      })
      log(
        `claim: ${claim.landed} file(s) change, ${claim.claimedLanded.length} the pull request's own${
          claim.excused.length
            ? `, ${claim.excused.length} the door's own regeneration (${claim.excused.join(', ')})`
            : ''
        }`,
      )
      // And a landing whose diff is only that regeneration carries nothing of the pull request: the
      // door cannot manufacture a diff, pass the no-diff guard with it, and report success.
      assertLandingCarriesThePullRequest({ claim, number })

      // And the last content gate before main moves: the tree that is about to be pushed, checked out
      // and checked, so a red stops the landing rather than reporting on one that already happened.
      // A gate-only run has to tell a refusal apart from a run that never finished: a refusal writes a
      // verdict that says refused and exits 2, while a run that is killed leaves no verdict at all.
      // The lock goes on here: everything above (merge tree, regeneration) is independent of main
      // standing still, everything below is not. Held through the push.
      await acquireLandingLock({
        api,
        token,
        repo,
        remote,
        creds,
        mainSha,
        headSha,
        number,
        side,
        log,
      })
      lockHeld = true
      // Every attempt is gated, including one that reuses an earlier verdict. A verdict taken at an
      // earlier main is a verdict about a different tree, and the thing this gate exists to catch -
      // the interaction between this branch and whatever landed in between - is exactly what changed.
      // Skipping the regeneration when nothing generator-related moved is a speed decision; skipping
      // the gate is not, so `cheapNext` no longer reaches this block.
      {
        phase('gate starting')
        try {
          gateSkips = gate(commit, mainSha, log, repo)
          phase('gate passed')
        } catch (err) {
          if (!gateOnly) throw err
          const refusalPath = verdictOut || join(tmpdir(), `land-verdict-${number}.json`)
          writeFileSync(
            refusalPath,
            `${JSON.stringify({ schemaVersion: 1, number, headSha, mainSha, tree, commit, verdict: 'refused', reason: String(err.message || err), gatedAt: new Date().toISOString() }, null, 2)}\n`,
          )
          await releaseLandingLock({ api, token, log })
          lockHeld = false
          log(
            `gate-only: REFUSED #${number} head=${headSha.slice(0, 10)} main=${mainSha.slice(0, 10)}: ${String(err.message || err).slice(0, 300)}`,
          )
          log(`verdict written to ${refusalPath}`)
          process.exit(2)
        }
      }

      if (gateOnly) {
        const verdictPath = verdictOut || join(tmpdir(), `land-verdict-${number}.json`)
        const verdict = {
          schemaVersion: 1,
          number,
          headSha,
          mainSha,
          tree,
          commit,
          verdict: 'pass',
          gatedAt: new Date().toISOString(),
        }
        writeFileSync(verdictPath, `${JSON.stringify(verdict, null, 2)}\n`)
        await releaseLandingLock({ api, token, log })
        lockHeld = false
        log(
          `gate-only: PASS #${number} head=${headSha.slice(0, 10)} main=${mainSha.slice(0, 10)} tree=${tree.slice(0, 10)} commit=${commit.slice(0, 10)}`,
        )
        log(`verdict written to ${verdictPath}`)
        return { ...message, commit, tree, mainSha, headSha, verdict: 'pass', verdictPath }
      }

      if (dryRun) {
        await releaseLandingLock({ api, token, log })
        lockHeld = false
        log(
          `dry run ${number}: stripped_trailers=${message.stripped} main=${mainSha.slice(0, 10)} tree=${tree.slice(0, 10)} commit=${commit.slice(0, 10)}`,
        )
        log(`title: ${message.title}`)
        log(`body:\n${message.body}`)
        return { dryRun: true, commit, tree, mainSha, ...message }
      }

      git([...creds, 'fetch', '--quiet', remote, '+refs/heads/main:refs/remotes/origin/main'], {
        cwd: repo,
      })
      assertMainUnmoved(
        mainSha,
        git(['rev-parse', 'refs/remotes/origin/main'], { cwd: repo }),
        remote,
      )

      git([...creds, 'push', '--quiet', remote, `${commit}:refs/heads/main`], { cwd: repo })
      pushed = git(['ls-remote', remote, 'refs/heads/main'], { cwd: repo }).split('\t')[0]
      if (pushed !== commit) throw new Error(`main is at ${pushed}, expected ${commit}`)
      // The ref advertisement is not the answer: fetch main and ask the graph.
      assertLandedOnMain({ repo, remote, creds, commit })
      log(`read back: ${commit.slice(0, 10)} is on ${remote}/main, one parent`)
      await releaseLandingLock({ api, token, log })
      lockHeld = false
      // The push is verified: this is the attempt that landed, and the loop is done. Without this the
      // loop went on to rebuild onto the commit it had just pushed, the base check refused because
      // main had moved to it, and every successful landing ended in "landing did not complete an
      // attempt" - a door reporting failure after it had already landed (#86fbf595).
      landedOnAttempt = attempt
      break
    } catch (err) {
      // Only a race is worth another attempt. A refusal about the tree - a stale artefact that would
      // not regenerate, a lost line, a red gate - is a finding about the branch and is thrown as is.
      if (lockHeld) {
        await releaseLandingLock({ api, token, log })
        lockHeld = false
      }
      const raced =
        /main moved|main is at .*expected|expected .*main is at|cannot lock ref|is at [0-9a-f]+ but expected/i.test(
          err.message,
        )
      attemptLog.push({ attempt, main: mainSha.slice(0, 10), refused: err.message.slice(0, 200) })
      if (!raced || attempt === attempts) {
        if (attemptLog.length > 1) {
          log(`landing stopped after ${attemptLog.length} attempt(s):`)
          for (const a of attemptLog) log(`  attempt ${a.attempt} on main ${a.main}: ${a.refused}`)
        }
        throw err
      }
      // Paying for a full rebuild to win a race is the wrong trade when the commits main gained cannot
      // have changed a generated artefact: six lanes land every minute, a rebuild is ~85 seconds, and a
      // single attempt loses by default. The classification is deliberately conservative - anything that
      // could be a generator input forces the full rebuild, which is the #6600 lesson.
      cheapNext = false
      try {
        fetchRefs()
        const tip = git(['rev-parse', 'refs/remotes/origin/main'], { cwd: repo })
        const moved = git(['diff', '--name-only', mainSha, tip], { cwd: repo })
          .split('\n')
          .filter(Boolean)
        const cut = git(['merge-base', mainSha, headSha], { cwd: repo })
        const prFiles = git(['diff', '--name-only', cut, headSha], { cwd: repo })
          .split('\n')
          .filter(Boolean)
        const blockers = verdictReuseBlockers({ moved, prFiles, ...readVerdictInputs(repo, tip) })
        cheapNext = blockers.length === 0
        if (cheapNext) {
          reusedVerdict = { from: mainSha, attempt, moved: moved.length }
          log(
            `traffic:verdict-reused - the ${moved.length} file(s) main gained since the verdict at ${mainSha.slice(0, 10)} touch nothing the check reads, no generated artefact, no baseline, no gate script and nothing this branch edits`,
          )
        } else {
          log(
            `traffic:verdict-stale - ${blockers.length} of ${moved.length} file(s) main gained can change the verdict: ${blockers
              .slice(0, 3)
              .map((b) => `${b.path} (${b.reason})`)
              .join(', ')}`,
          )
        }
      } catch (classifyErr) {
        log(
          `could not classify the traffic refusal (${classifyErr.message.slice(0, 80)}); rebuilding to be safe`,
        )
      }
      log(`attempt ${attempt} of ${attempts} refused for traffic: ${err.message.slice(0, 160)}`)
    }
  }
  if (!landedOnAttempt) throw new Error('landing did not complete an attempt')
  if (landedOnAttempt > 1) {
    log(
      `landed on attempt ${landedOnAttempt} of ${attempts}; main moved between attempts: ${attemptLog.map((a) => a.main).join(' -> ')}`,
    )
  }

  // Post-landing, on what the remote now holds rather than on what was written here. Everything
  // from the push down is bookkeeping: the commit is on main whether or not any of it succeeds, and
  // a lane that reads a bookkeeping error as a failed landing re-lands work that is already there.
  const landerLine = lander.overridden
    ? `Gate: the lander that ran this was \`${lander.running}\`, not main's \`${lander.onMain}\` - overridden: ${lander.override}. land-ready checked base \`${mainSha}\`.`
    : `Gate: lander \`${lander.running}\` (main's copy), land-ready checked base \`${mainSha}\`.`
  const note = [
    `Landed as \`${commit}\` on main, squashed from this pull request by \`scripts/land.mjs\`: one commit, one parent (\`${mainSha}\`), author and committer \`${OWNER_NAME} <${OWNER_EMAIL}>\`, no co-author trailer.`,
    '',
    landerLine,
    // Six landing lanes and main moving every 30-60 seconds make a multi-attempt landing ordinary,
    // and "this took two tries because main moved" is traffic a reader of the pull request should
    // see rather than something only the lane's console has (#6622). The attempts array already
    // holds the main each attempt was built on.
    ...(landedOnAttempt > 1
      ? [
          `Landed on attempt ${landedOnAttempt} of ${attempts}: main moved between attempts (${attemptLog.map((a) => a.main).join(' -> ')}).`,
        ]
      : []),
    ...(reusedVerdict
      ? [
          `The \`land-ready\` verdict was taken on base \`${reusedVerdict.from.slice(0, 10)}\` and reused for this base: the ${reusedVerdict.moved} file(s) main gained since then touch nothing the check reads - no generated artefact, no ratchet baseline, no gate source, no manifest, and nothing this pull request edits. That is the licence for reusing it rather than re-gating; anything else would have forced a rebuild.`,
        ]
      : []),
    '',
    ...regeneratedNote(regenerated),
    ...regenerationSkipNote(regenerationSkipped),
    gateSkipNote(gateSkips),
    message.stripped
      ? `${message.stripped} commit${message.stripped === 1 ? '' : 's'} in this pull request carried a \`Co-authored-by\` line; it was removed from the landed message.`
      : 'No commit in this pull request carried a `Co-authored-by` line.',
  ].join('\n')

  const retrying = async (label, fn, attempts = 3) => {
    let lastError
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await fn()
      } catch (err) {
        lastError = err
        log(`${label} failed (attempt ${attempt}/${attempts}): ${err.message}`)
        if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
      }
    }
    throw lastError
  }

  try {
    await retrying('post-landing fetch', async () => {
      git([...creds, 'fetch', '--quiet', remote, '+refs/heads/main:refs/remotes/origin/main'], {
        cwd: repo,
      })
    })
    assertCommitIsOwner(
      git(['log', '-1', `--format=${record}`, 'refs/remotes/origin/main'], { cwd: repo }),
      'the commit now on main',
    )
    await retrying('landed comment', () =>
      api(token, `/repos/${REPO}/issues/${number}/comments`, {
        method: 'POST',
        body: { body: note },
      }),
    )
    await retrying('pull request close', () =>
      api(token, `/repos/${REPO}/pulls/${number}`, { method: 'PATCH', body: { state: 'closed' } }),
    )
  } catch (err) {
    log(
      `LANDING SUCCEEDED: ${commit} is on main. The bookkeeping after it did not complete: ${err.message}`,
    )
    log(`Verify with: git fetch origin && git merge-base --is-ancestor ${commit} origin/main`)
    log(
      `Then post "ahmed: landed ${commit}" on #${number} and close it yourself. Do not re-land: the content is already on main.`,
    )
    return { ...message, commit, tree, mainSha, closed: false, bookkeepingFailed: true }
  }

  log(
    `landed ${number} sha=${commit} stripped_trailers=${message.stripped} tree=${tree.slice(0, 10)}`,
  )
  return { ...message, commit, tree, mainSha, closed: true }
}

/**
 * Push a commit that a `--gate-only` run already built and gated, without rebuilding or re-gating.
 *
 * The verdict is only worth anything tied to both shas it names: the branch head it measured and the
 * main it measured against. So this refuses unless main is still exactly there, the commit's single
 * parent is that same main, and its tree is the tree the verdict recorded. A verdict for a different
 * main is not a verdict, and reusing one is how a rebase quietly overwrites newer content.
 */
async function landFromVerdict({
  path,
  token,
  tokenFile,
  repo,
  remote = 'origin',
  side = 'instinct',
  log = console.log,
}) {
  const verdict = JSON.parse(readFileSync(path, 'utf8'))
  for (const key of ['number', 'headSha', 'mainSha', 'tree', 'commit', 'verdict']) {
    if (!verdict[key]) throw new Error(`the verdict at ${path} has no ${key}`)
  }
  if (verdict.verdict !== 'pass') {
    throw new Error(
      `the verdict at ${path} is "${verdict.verdict}", not a pass: ${verdict.reason || 'no reason recorded'}`,
    )
  }
  const creds = credentialArgs(tokenFile)
  git([...creds, 'fetch', '--quiet', remote, '+refs/heads/main:refs/remotes/origin/main'], {
    cwd: repo,
  })
  const now = git(['rev-parse', 'refs/remotes/origin/main'], { cwd: repo })
  if (now !== verdict.mainSha) {
    throw new Error(
      `main moved: the verdict was gated against ${verdict.mainSha} and main is now ${now}. Refusing to reuse a verdict taken against a different main; re-run --gate-only.`,
    )
  }
  const parents = git(['rev-list', '--parents', '-n1', verdict.commit], { cwd: repo })
    .split(' ')
    .slice(1)
  if (parents.length !== 1 || parents[0] !== verdict.mainSha) {
    throw new Error(
      `the gated commit ${verdict.commit} has parents ${parents.join(', ')}; a landing has exactly one, and it is the main the verdict names (${verdict.mainSha})`,
    )
  }
  const tree = git(['rev-parse', `${verdict.commit}^{tree}`], { cwd: repo })
  if (tree !== verdict.tree) {
    throw new Error(
      `the gated commit's tree is ${tree}, not the ${verdict.tree} the verdict recorded`,
    )
  }
  assertCommitIsOwner(
    git(['log', '-1', '--format=%an\n%ae\n%cn\n%ce\n%B', verdict.commit], { cwd: repo }),
    'the commit about to be pushed',
  )
  // The verdict commit is the branch's own commit and carries no trailers. Pushing it as it stands
  // puts an unstamped commit on main - which is what happened to #7155, and what `landing-stamp`
  // then reports for ever. So the landing commit is rewritten here with the same tree and parent,
  // the verdict's message, and the four trailers; nothing about the gated content changes.
  const landedMessage = `${git(['log', '-1', '--format=%B', verdict.commit], { cwd: repo }).trim()}\n\n${landingTrailers({ side, number: verdict.number, headSha: verdict.headSha })}\n`
  const landedFile = join(mkdtempSync(join(tmpdir(), 'land-verdict-msg-')), 'message')
  writeFileSync(landedFile, landedMessage)
  const landedCommit = git(['commit-tree', verdict.tree, '-p', verdict.mainSha, '-F', landedFile], {
    cwd: repo,
    env: {
      GIT_AUTHOR_NAME: OWNER_NAME,
      GIT_AUTHOR_EMAIL: OWNER_EMAIL,
      GIT_COMMITTER_NAME: OWNER_NAME,
      GIT_COMMITTER_EMAIL: OWNER_EMAIL,
    },
  })
  assertNoTrailer(
    git(['log', '-1', '--format=%B', landedCommit], { cwd: repo }),
    'the commit about to be pushed',
  )
  log(
    `verdict pass for #${verdict.number}, head ${verdict.headSha.slice(0, 10)} gated on main ${verdict.mainSha.slice(0, 10)}; pushing ${landedCommit.slice(0, 10)} (stamped)`,
  )
  await acquireLandingLock({
    api: call,
    token,
    repo,
    remote,
    creds,
    mainSha: verdict.mainSha,
    headSha: verdict.headSha,
    number: verdict.number,
    side,
    log,
  })
  try {
    git([...creds, 'push', '--quiet', remote, `${landedCommit}:refs/heads/main`], { cwd: repo })
    const pushed = git(['ls-remote', remote, 'refs/heads/main'], { cwd: repo }).split('\t')[0]
    if (pushed !== landedCommit) throw new Error(`main is at ${pushed}, expected ${landedCommit}`)
  } finally {
    await releaseLandingLock({ api: call, token, log })
  }
  log(
    `landed from verdict: ${verdict.number} sha=${landedCommit} tree=${tree.slice(0, 10)} gated_against=${verdict.mainSha.slice(0, 10)}`,
  )
  return { ...verdict, commit: landedCommit, closed: false }
}

function tokenFrom(argv) {
  const env = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (env) return env.trim()
  const i = argv.indexOf('--token-file')
  if (i >= 0 && argv[i + 1]) return readFileSync(argv[i + 1], 'utf8').trim()
  throw new Error('set GITHUB_TOKEN, GH_TOKEN, or pass --token-file')
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const argv = process.argv.slice(2)
  const number = Number(argv.find((a) => /^\d+$/.test(a)))
  const tokenIndex = argv.indexOf('--token-file')
  const tokenFile = tokenIndex >= 0 ? argv[tokenIndex + 1] : null
  const repoIndex = argv.indexOf('--repo-dir')
  const repo =
    repoIndex >= 0
      ? argv[repoIndex + 1]
      : git(['rev-parse', '--show-toplevel'], { cwd: process.cwd() })
  const reconciledIndex = argv.indexOf('--reconciled')
  const reconciled = reconciledIndex >= 0 ? (argv[reconciledIndex + 1] ?? '') : ''
  const attemptsIndex = argv.indexOf('--attempts')
  const attempts = attemptsIndex >= 0 ? Number(argv[attemptsIndex + 1]) || 3 : 3
  const landerIndex = argv.indexOf('--lander-override')
  const landerOverride = landerIndex >= 0 ? (argv[landerIndex + 1] ?? '') : ''
  const verdictIndex = argv.indexOf('--from-verdict')
  const fromVerdict = verdictIndex >= 0 ? (argv[verdictIndex + 1] ?? '') : ''
  const verdictOutIndex = argv.indexOf('--verdict-out')
  const verdictOut = verdictOutIndex >= 0 ? (argv[verdictOutIndex + 1] ?? '') : ''
  const gateOnly = argv.includes('--gate-only')
  const sideIndex = argv.indexOf('--side')
  const side = sideIndex >= 0 ? (argv[sideIndex + 1] ?? '') : ''
  if (!side) {
    console.error(
      'land: --side is required (instinct or bro). It is not defaulted: a landing that omits it stamps the wrong side on main, and nobody notices for a week.',
    )
    process.exit(2)
  }
  const expectIndex = argv.indexOf('--expect-head')
  const expectHead = expectIndex >= 0 ? (argv[expectIndex + 1] ?? '') : ''
  if (!number && !fromVerdict) {
    console.error(
      'usage: node scripts/land.mjs <pr-number> [--dry-run] [--gate-only [--verdict-out PATH]] [--from-verdict PATH] [--allow-draft] [--attempts N] [--token-file PATH] [--repo-dir PATH] [--reconciled "<what you did>"] [--lander-override "<why this copy differs>"]',
    )
    process.exit(2)
  }
  try {
    if (fromVerdict) {
      await landFromVerdict({ path: fromVerdict, token: tokenFrom(argv), tokenFile, repo, side })
    } else {
      await land({
        number,
        token: tokenFrom(argv),
        tokenFile,
        repo,
        dryRun: argv.includes('--dry-run'),
        gateOnly,
        verdictOut,
        expectHead,
        attempts,
        allowDraft: argv.includes('--allow-draft'),
        side,
        reconciled,
        landerOverride,
      })
    }
  } catch (err) {
    console.error(String(err.message || err))
    process.exit(1)
  }
}
