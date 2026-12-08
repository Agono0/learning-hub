#!/usr/bin/env node
/**
 * The commit identity a clone must carry before it commits, and the one every commit in a range
 * must already carry.
 *
 * Every lane commits as the repository owner, `Abdelrhman Mohamed
 * <100796146+Agono0@users.noreply.github.com>`, whose commits carry one of the two addresses GitHub
 * writes for his account: `100796146+Agono0@users.noreply.github.com` (the numeric form) and
 * `Agono0@users.noreply.github.com` (the legacy form). The address is the identity, so acceptance
 * does not depend on the display name: any name on an owner address passes, and the canonical one
 * above is the one a lane writes.
 * Any other address, including the sandbox ones such as `agent@instinct.local`, is refused. The one exception is a dependabot commit: {@link DEPENDABOT} may
 * be the author when GitHub is the committer, because a dependency bump is not a claim about who
 * wrote the code and nobody can rewrite it. Two different things
 * get that wrong, and they need different answers:
 *
 * - a clone that never ran `git config` picks up the box's system identity, so `user.name` and
 *   `user.email` are wrong;
 * - a shell that exports `GIT_AUTHOR_NAME`/`GIT_AUTHOR_EMAIL` (or the GIT_COMMITTER_ pair) commits
 *   under that identity even though the clone's config is right, because git reads the environment
 *   before the config.
 *
 * Reading `git config` catches only the first. The identity git will actually write comes from
 * `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT`, which apply git's real precedence -
 * GIT_AUTHOR_NAME/GIT_AUTHOR_EMAIL, then EMAIL, then user.name/user.email - so this check asks git
 * instead of asking
 * the config. It then names which source won, because the fix differs: `git config` when the clone
 * is unset, unsetting the exported variable when the environment is.
 *
 * `.husky/pre-commit` runs it before a commit, and `.husky/pre-push` runs it with `--range
 * origin/main..HEAD`. **The hooks are advisory and they are not coverage**: a pre-commit hook is
 * bypassed by `git commit --no-verify`, by a tool that commits without hooks, and by a clone where
 * husky was never installed, so a rule that runs only in a hook is a convention with a script
 * attached. `.github/workflows/pr-checks.yml` runs the range check on every non-draft pull request,
 * and that is the coverage.
 *
 * In range mode it also refuses a merge commit: a push to main is not squashed, so a merge commit
 * pushed there carries its branch's identities into main unsquashed. That rule belongs to the
 * caller that can see a push, which is the pre-push hook. The pull request path passes
 * `--no-merge-check` instead: main is squash-only, so a branch's merge commit cannot reach main,
 * and refusing it there failed 85 of the 100 newest open branches for the ordinary act of merging
 * main in (measured 2026-12-06 04:20 EET at origin/main 2255fdba; 94 of those 100 are drafts).
 *
 * A `Co-authored-by` trailer is a second name on the commit, so it is held to the same rule: the
 * owner, or a line that exists in `scripts/commit-identity.allowed-co-authors.txt`. That file ships
 * empty, and a placeholder address in a trailer is refused outright whatever it says.
 *
 * `--audit` is the history half. Main already carries commits this rule would refuse, and
 * correcting them means rewriting pushed history, which needs the owner's word and has not been
 * given. One watermark sha in `scripts/commit-identity.audit-watermark.txt` excuses everything at
 * or before it, reported as a number; everything after it has to be clean. It is run by
 * `.github/workflows/commit-identity.yml` on every push to main.
 *
 * The audit checks exactly `watermark..HEAD`. The watermark moves forward only in a commit that
 * states the reason for the move, and never to turn a red run green: a gate that is red on every
 * push is a gate nobody reads.
 *
 * Exit 0 when every identity matches. Exit 1 otherwise, printing what git would write, what is
 * required, which source set it, and the command that fixes that source. There is no off switch:
 * an identity this repo does not use is refused whatever the environment says.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REQUIRED = {
  name: 'Abdelrhman Mohamed',
  email: '100796146+Agono0@users.noreply.github.com',
}

/**
 * The addresses GitHub writes for the owner's account. GitHub credits both the bare
 * `Agono0@users.noreply.github.com` and the numeric-id form in REQUIRED to the same account, so a
 * commit carrying either is the owner's commit.
 *
 * The address is the identity, and the display name is free. A name does not decide which account a
 * commit credits - GitHub maps the address to the account - so a different display name on the
 * owner's address is the owner's commit, not a second person. What is refused is any other address,
 * under any name.
 */
export const OWNER_EMAILS = [REQUIRED.email, 'Agono0@users.noreply.github.com']

/** The owner's addresses, lowercased: an address is compared the way mail servers compare it. */
const OWNER_ADDRESSES = OWNER_EMAILS.map((email) => email.toLowerCase())

/** True for either address GitHub writes for the owner's account, in any letter case. */
export function isOwnerAddress(email) {
  return OWNER_ADDRESSES.includes(
    String(email ?? '')
      .trim()
      .toLowerCase(),
  )
}

/**
 * What GitHub records as the committer when it squash-merges a pull request. A squashed commit on
 * main has the owner as author and this as committer, so a range that holds one must not fail on it.
 */
export const GITHUB_COMMITTER = { name: 'GitHub', email: 'noreply@github.com' }

/**
 * The one bot identity this repo admits, as an author only, and only when GitHub is the committer.
 *
 * A dependency bump is not a claim about who wrote the code, and dependabot's commit cannot be
 * rewritten by anyone, so refusing it leaves the gate red on a commit nobody can fix. It is one
 * exact name-and-address pair rather than a `[bot]` pattern: a second bot, or this one carrying any
 * other committer, is refused, so the exception cannot widen by accident.
 */
export const DEPENDABOT = {
  name: 'dependabot[bot]',
  email: '49699333+dependabot[bot]@users.noreply.github.com',
}

/**
 * Emails that belong to a sandbox or a placeholder, never to a person. Listed on purpose: the exact
 * match against REQUIRED already refuses them today, but the day a second identity is accepted that
 * match would stop catching them, and this list must not.
 */
export const PLACEHOLDER_EMAILS = [
  'agent@instinct.com',
  'agent@instinct.local',
  'agent@instinct.invalid',
  'noreply@instinct.invalid',
]

/** True for a listed placeholder, anything at instinct.invalid, and the agent@local family. */
export function isPlaceholderEmail(email) {
  const value = String(email ?? '')
    .trim()
    .toLowerCase()
  return (
    PLACEHOLDER_EMAILS.includes(value) ||
    value.endsWith('@instinct.invalid') ||
    /^agent@local(\.[a-z0-9.-]+)?$/.test(value)
  )
}

/**
 * True for an address shaped like the classic git placeholder, `x@a.b.c` or `a@b.c`: one character
 * before the @ and one-character labels after it. Nobody's real address looks like that, and it is
 * what a tool writes when it has no identity to write, so a commit carrying one is named a
 * placeholder rather than reported only as "neither the owner nor GitHub".
 */
export function looksLikePlaceholderAddress(email) {
  return /^[a-z0-9]@([a-z0-9]\.)+[a-z0-9]$/i.test(
    String(email ?? '')
      .trim()
      .toLowerCase(),
  )
}

/** The repo root, from this file's own location, so every path below works from any cwd. */
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * The co-authors this repo admits besides the owner, one `Name <email>` line each.
 *
 * It ships empty, and empty is the rule: a `Co-authored-by` trailer names a second person on the
 * owner's commit, and that person's name is on the commit whether or not they wrote a line of it.
 * An entry here is a decision someone makes deliberately, with the line spelled as the trailer
 * spells it; nothing adds itself.
 */
export const ALLOWED_CO_AUTHORS_FILE = 'scripts/commit-identity.allowed-co-authors.txt'

/**
 * The one line that excuses the identity debt already in main's history: the newest commit known to
 * carry it. Everything at or before it is counted and excused, because correcting it means
 * rewriting pushed history; everything after it has to be clean.
 *
 * One sha, not a list of exempt commits: a list of 177 shas grows every time the audit finds one
 * more, and nobody can tell from the list which ones were reviewed. A watermark moves forward when
 * the debt is deliberately accepted again, and that move is a reviewable diff of one line.
 *
 * The audit checks exactly `watermark..HEAD`, and the watermark moves forward only in a commit that
 * states the reason for the move. Moving it to turn a red run green is how the gate stops meaning
 * anything.
 */
export const AUDIT_WATERMARK_FILE = 'scripts/commit-identity.audit-watermark.txt'

/** `Name <email>` -> `{name, email}`, or null when the line is not that shape. */
export function parseCoAuthor(line) {
  if (typeof line !== 'string') return null
  const match = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(line)
  if (!match || match[1] === '') return null
  return { name: match[1].trim(), email: match[2].trim() }
}

/** One spelling per co-author, so the allowlist and the trailer compare equal. */
export function coAuthorKey(who) {
  return `${who.name.trim().toLowerCase()} <${who.email.trim().toLowerCase()}>`
}

/**
 * The allowed co-author lines, read from `path`. Comments (`#`) and blank lines are not entries. A
 * missing file returns an empty list: the file shipping empty and the file not existing yet mean the
 * same thing, which is that nobody is admitted.
 */
export function readAllowedCoAuthors(path = join(REPO_ROOT, ALLOWED_CO_AUTHORS_FILE)) {
  let text = ''
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return []
  }
  const allowed = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const who = parseCoAuthor(trimmed)
    if (who) allowed.push(coAuthorKey(who))
  }
  return allowed
}

/**
 * The watermark sha, or null when the file is missing or does not hold one. Null is not "no debt":
 * it is an audit that cannot say what it excused, and the caller fails rather than reporting zero.
 */
export function readAuditWatermark(path = join(REPO_ROOT, AUDIT_WATERMARK_FILE)) {
  let text = ''
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return null
  }
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    return /^[0-9a-f]{40}$/.test(trimmed) ? trimmed : null
  }
  return null
}

/** The variables git reads before the config, per identity. */
export const ENV_VARS = {
  author: ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL'],
  committer: ['GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'],
}

/** The `git var` name that reports what git would actually write, per identity. */
const IDENT_VAR = { author: 'GIT_AUTHOR_IDENT', committer: 'GIT_COMMITTER_IDENT' }

/**
 * The problem with one identity, or null when it is the one this repo commits as.
 * Pure, so the test drives it with values instead of a git config.
 */
export function identityProblem(identity) {
  const email = identity.email ?? ''
  const wrong = []
  if (!isOwnerAddress(email)) wrong.push({ field: 'user.email', set: email })
  if (isPlaceholderEmail(email)) {
    wrong.push({ field: 'placeholder', set: email })
  }
  if (wrong.length === 0) return null
  const lines = wrong.map((w) =>
    w.field === 'placeholder'
      ? `  ${JSON.stringify(w.set)} is a placeholder address, never accepted on a commit`
      : `  user.email is ${JSON.stringify(w.set ?? '')}, must be ${OWNER_EMAILS.map((owner) => JSON.stringify(owner)).join(' or ')}`,
  )
  return [
    "This clone would commit under an address that is not the owner's, so the commit would credit nobody.",
    ...lines,
    `The display name is not checked: any name is fine on ${OWNER_EMAILS[0]}, because the address is what decides whose commit it is.`,
    'Fix it once in this clone:',
    `  git config user.email "${REQUIRED.email}"`,
  ].join('\n')
}

/**
 * `Name <email> 1796280677 +0200` -> `{name, email}`, or null when the line is not that shape.
 * This is the format `git var` prints and the format a commit records.
 */
export function parseIdent(line) {
  if (typeof line !== 'string') return null
  const match = /^(.*?) <([^<>]*)> \d+ [+-]\d{4}$/.exec(line.trim())
  if (!match) return null
  return { name: match[1], email: match[2] }
}

/** Which of this identity's variables are set in `env`. Empty means the config is what decides. */
export function identitySource(kind, env = process.env) {
  return ENV_VARS[kind].filter((key) => (env[key] ?? '') !== '')
}

/**
 * The message for one identity: what git would write, what is required, which source won, and the
 * command that fixes that source. Null when the identity is right.
 */
export function identityReport(kind, ident, source, configured) {
  if (!identityProblem(ident ?? { name: '', email: '' })) return null
  const required = OWNER_EMAILS.map((email) => `"${email}"`).join(' or ')
  const written = ident ? `"${ident.name} <${ident.email}>"` : 'nothing - git cannot work one out'
  const lines = [
    `This commit would be recorded with ${kind === 'author' ? 'an' : 'a'} ${kind} address that is not the repo owner's, so it would credit nobody.`,
    `  ${kind} would be ${written}, must carry ${required}.`,
    '  the display name is free: the address alone decides whose commit it is, so any name on it is fine.',
  ]
  if (source.length > 0) {
    lines.push(
      `  source: ${source.join(' and ')} ${source.length === 1 ? 'is' : 'are'} set in this shell, and git reads ${source.length === 1 ? 'it' : 'them'} before the clone's config, which already has ${required}.`,
      `  fix: unset ${source.length === 1 ? 'it' : 'them'} for the command, e.g.  ${source.map((key) => `${key}=`).join(' ')} git commit ...`,
    )
  } else {
    lines.push(
      `  source: this clone's git config, which is ${configured && (configured.name || configured.email) ? `"${configured.name} <${configured.email}>"` : 'unset'}.`,
      '  fix: run this once in this clone:',
      `    git config user.email "${REQUIRED.email}"`,
    )
  }
  return lines.join('\n')
}

/** The clone's configured identity, read from git. Empty strings when a field is unset. */
export function configuredIdentity(cwd = process.cwd()) {
  const read = (key) => {
    try {
      return execFileSync('git', ['config', '--get', key], { cwd, encoding: 'utf8' }).trim()
    } catch {
      return ''
    }
  }
  return { name: read('user.name'), email: read('user.email') }
}

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  } catch {
    return null
  }
}

/** The identity git will actually write for `kind`, or null when git cannot work one out. */
export function effectiveIdent(kind, cwd = process.cwd()) {
  const out = git(['var', IDENT_VAR[kind]], cwd)
  return out === null ? null : parseIdent(out)
}

/**
 * What is wrong with one commit already in a range, as a list of reasons (empty when it is fine).
 * The author must be the owner's exact name and one of the two addresses GitHub writes for the
 * owner's account, or {@link DEPENDABOT}. The committer must be that same pair or GitHub's own
 * squash-merge committer; a dependabot author must carry GitHub as the committer and nothing else, so
 * the bot exception cannot cover a commit somebody else put through. A placeholder email on either
 * side is its own reason, checked on its own so it keeps failing if the accepted set grows, and a
 * placeholder is named as one whether it is on the list or only shaped like `x@a.b.c`.
 */
export function commitProblems(commit, allowedCoAuthors = readAllowedCoAuthors()) {
  const reasons = []
  const same = (a, b) => a.name === b.name && a.email === b.email
  const isOwner = (who) => isOwnerAddress(who.email)
  for (const kind of ['author', 'committer']) {
    const email = commit[kind].email
    if (isPlaceholderEmail(email) || looksLikePlaceholderAddress(email)) {
      reasons.push(`${kind} email ${JSON.stringify(email)} is a placeholder`)
    }
  }
  if (!isOwner(commit.author) && !same(commit.author, DEPENDABOT)) {
    reasons.push('author is not the owner')
  }
  if (same(commit.author, DEPENDABOT)) {
    if (!same(commit.committer, GITHUB_COMMITTER)) {
      reasons.push(
        `a ${DEPENDABOT.name} commit must be committed by "${GITHUB_COMMITTER.name} <${GITHUB_COMMITTER.email}>"`,
      )
    }
  } else if (!isOwner(commit.committer) && !same(commit.committer, GITHUB_COMMITTER)) {
    reasons.push(
      `committer is neither the owner nor "${GITHUB_COMMITTER.name} <${GITHUB_COMMITTER.email}>"`,
    )
  }
  for (const line of commit.coAuthors ?? []) {
    const who = parseCoAuthor(line)
    if (!who) {
      reasons.push(`co-author ${JSON.stringify(line)} is not a "Name <email>" trailer value`)
      continue
    }
    // A placeholder is refused whatever the allowlist says, for the same reason it is refused on the
    // author: the list is a set of people, and an address nobody owns is not one.
    if (isPlaceholderEmail(who.email) || looksLikePlaceholderAddress(who.email)) {
      reasons.push(`co-author email ${JSON.stringify(who.email)} is a placeholder`)
      continue
    }
    if (isOwner(who)) continue
    if (allowedCoAuthors.includes(coAuthorKey(who))) continue
    reasons.push(
      `co-author "${who.name} <${who.email}>" is neither the owner nor listed in ${ALLOWED_CO_AUTHORS_FILE}`,
    )
  }
  return reasons
}

/** How many commits `range` holds, or null when the range cannot be read. */
export function commitsInRange(range, cwd = process.cwd()) {
  const out = git(['rev-list', '--count', range, '--'], cwd)
  return out === null ? null : Number(out)
}

/**
 * Every commit in `range` that fails `commitProblems`, with its reasons, or null when the range
 * cannot be read.
 */
/**
 * One `git log` record per commit: the five identity fields, then the `Co-authored-by` trailer values
 * separated by the unit separator, then the record separator. Trailers can hold commas and newlines,
 * so the separators are characters a trailer cannot contain rather than `\n` or `,`.
 */
const CO_AUTHOR_SEPARATOR = '\x1f'
const RECORD_SEPARATOR = '\x1e'

/**
 * `git log` records for `range`, or null when the range cannot be read. Each record is the sha, the
 * author and committer, and the co-author trailer values.
 */
function readCommitRecords(range, cwd) {
  const format = `%H%x09%an%x09%ae%x09%cn%x09%ce%x09%(trailers:key=Co-authored-by,valueonly,separator=%x1f)%x1e`
  const out = git(['log', `--format=${format}`, range, '--'], cwd)
  if (out === null) return null
  return out
    .split(RECORD_SEPARATOR)
    .map((record) => record.replace(/^\n/, ''))
    .filter((record) => record !== '')
    .map((record) => {
      const [sha, an, ae, cn, ce, trailers = ''] = record.split('\t')
      return {
        sha,
        author: { name: an, email: ae },
        committer: { name: cn, email: ce },
        coAuthors: trailers
          .split(CO_AUTHOR_SEPARATOR)
          .map((value) => value.trim())
          .filter(Boolean),
      }
    })
}

/**
 * Every commit in `range` that fails `commitProblems`, with its reasons, or null when the range
 * cannot be read.
 */
export function commitsWithWrongIdentity(
  range,
  cwd = process.cwd(),
  allowed = readAllowedCoAuthors(),
) {
  const records = readCommitRecords(range, cwd)
  if (records === null) return null
  return records
    .map((commit) => ({ ...commit, reasons: commitProblems(commit, allowed) }))
    .filter((commit) => commit.reasons.length > 0)
}

/**
 * The commits in `range` whose trailers name a co-author other than the owner, or null when the
 * range cannot be read. This is counted apart from `commitProblems` because it is the debt the owner
 * asked for by name: a co-author line does not change who wrote a commit, it adds a second name to
 * it, and that is the one he said must never happen again.
 */
export function coAuthorDebt(range, cwd = process.cwd()) {
  const records = readCommitRecords(range, cwd)
  if (records === null) return null
  const rows = []
  for (const commit of records) {
    const others = commit.coAuthors
      .map(parseCoAuthor)
      .filter(Boolean)
      .filter((who) => !isOwnerAddress(who.email))
    if (others.length > 0) rows.push({ sha: commit.sha, coAuthors: others })
  }
  return rows
}

/**
 * Every merge commit in `range` (a commit with two or more parents), or null when the range cannot
 * be read. A merge commit is how a branch's own commit identities reach main without being
 * squashed, so a range that holds one is refused whatever identity the merge itself carries.
 */
export function mergeCommitsIn(range, cwd = process.cwd()) {
  const out = git(['log', '--merges', '--format=%H%x09%an%x09%ae', range, '--'], cwd)
  if (out === null) return null
  return out
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [sha, name, email] = line.split('\t')
      return { sha, name, email }
    })
}

/**
 * The merge commits in `range` that merge something INTO the branch's own line, i.e. a forward
 * merge of main into the branch (its second parent is reachable from origin/main). Resolving a
 * conflict without rewriting published history produces exactly this commit, and it carries
 * nothing new into main: main is squash-only, so the merge never lands and GitHub writes the
 * squash with the pull request's author. Only a merge whose second parent is NOT on main can
 * carry unsquashed identities toward main, so only that kind is refused.
 */
export function forwardMergesIn(range, cwd = process.cwd()) {
  const merges = mergeCommitsIn(range, cwd)
  if (merges === null) return null
  return merges.filter((merge) => {
    const parents = git(['rev-list', '--parents', '-n', '1', merge.sha, '--'], cwd)
    if (parents === null) return false
    const second = parents.split(' ')[2]
    if (!second) return false
    const probe = spawnSync('git', ['merge-base', '--is-ancestor', second, 'origin/main'], {
      cwd,
      encoding: 'utf8',
    })
    return probe.status === 0
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Both files can be pointed elsewhere for a test or a clone that keeps them outside the tree. The
  // defaults are the repo's own, and the workflow passes neither.
  const pathFlag = (name, fallback) => {
    const index = process.argv.indexOf(name)
    return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback
  }
  const watermarkPath = pathFlag('--watermark', join(REPO_ROOT, AUDIT_WATERMARK_FILE))
  const allowedPath = pathFlag('--allowed-co-authors', join(REPO_ROOT, ALLOWED_CO_AUTHORS_FILE))
  if (process.argv.includes('--audit')) {
    const revFlag = process.argv.indexOf('--rev')
    const rev = revFlag >= 0 ? process.argv[revFlag + 1] : 'origin/main'
    const tip = rev ? git(['rev-parse', '--verify', `${rev}^{commit}`]) : null
    if (!tip) {
      console.error(
        `commit identity: --audit cannot resolve ${JSON.stringify(rev ?? '')}. Fetch first (git fetch origin main), then retry. Nothing was measured, so this is exit 2, not a finding.`,
      )
      process.exit(2)
    }
    const watermark = readAuditWatermark(watermarkPath)
    if (!watermark) {
      console.error(
        `commit identity: --audit needs one watermark sha in ${watermarkPath}, and that file holds none. ` +
          'A watermark that cannot be read excuses nothing: this is a could-not-run (exit 2), never a pass that reports zero debt.',
      )
      process.exit(2)
    }
    if (git(['rev-parse', '--verify', `${watermark}^{commit}`]) === null) {
      console.error(
        `commit identity: the watermark ${watermark.slice(0, 8)} in ${watermarkPath} is not a commit in this clone, so nothing was measured (exit 2, not a finding).`,
      )
      process.exit(2)
    }
    if (git(['merge-base', '--is-ancestor', watermark, tip]) === null) {
      console.error(
        `commit identity: the watermark ${watermark.slice(0, 8)} is not an ancestor of ${rev}, so it excuses nothing in that history and nothing was measured (exit 2, not a finding).`,
      )
      process.exit(2)
    }
    const total = commitsInRange(tip)
    const allowed = readAllowedCoAuthors(allowedPath)
    const excused = commitsWithWrongIdentity(watermark, process.cwd(), allowed)
    const debt = coAuthorDebt(watermark)
    const after = commitsWithWrongIdentity(`${watermark}..${tip}`, process.cwd(), allowed)
    const mergesAfter = mergeCommitsIn(`${watermark}..${tip}`)
    if (
      total === null ||
      excused === null ||
      debt === null ||
      after === null ||
      mergesAfter === null
    ) {
      console.error(
        `commit identity: cannot read the history of ${rev}. Fetch first, then retry. Nothing was measured (exit 2, not a finding).`,
      )
      process.exit(2)
    }
    console.log(
      `commit identity audit: ${total} commit(s) in ${rev}; watermark ${watermark.slice(0, 8)} (${watermarkPath}).`,
    )
    console.log(
      `commit identity audit: this gate checks the commits after ${watermark.slice(0, 8)} up to ${tip.slice(0, 8)}; the watermark moves forward only in a commit that states the reason for the move.`,
    )
    console.log(
      `commit identity audit: ${excused.length} commit(s) at or before the watermark fail the rules and are excused - correcting them means rewriting pushed history, which is the owner's decision and has not been given.`,
    )
    console.log(
      `commit identity audit: ${debt.length} of those carry a co-author trailer naming someone other than the owner.`,
    )
    if (after.length === 0 && mergesAfter.length === 0) {
      console.log(
        'commit identity audit: 0 commit(s) after the watermark fail. That is the rule from here.',
      )
      process.exit(0)
    }
    const report = [
      `commit identity audit: ${after.length} commit(s) after the watermark ${watermark.slice(0, 8)} fail, and ${mergesAfter.length} merge commit(s) among them:`,
      ...after.map(
        (commit) =>
          `  ${commit.sha.slice(0, 8)} author "${commit.author.name} <${commit.author.email}>", committer "${commit.committer.name} <${commit.committer.email}>": ${commit.reasons.join('; ')}`,
      ),
      ...mergesAfter.map(
        (commit) =>
          `  ${commit.sha.slice(0, 8)} merge commit by "${commit.name} <${commit.email}>"`,
      ),
      'These are already pushed. Correcting them rewrites history, so this check reports them and does not decide for you.',
    ]
    console.error(report.join('\n'))
    process.exit(1)
  }

  const rangeFlag = process.argv.indexOf('--range')
  if (rangeFlag >= 0) {
    const range = process.argv[rangeFlag + 1]
    if (!range) {
      console.error('commit identity: --range needs a rev-list range, e.g. origin/main..HEAD')
      process.exit(1)
    }
    const noMergeCheck = process.argv.includes('--no-merge-check')
    const checked = commitsInRange(range)
    const wrong = commitsWithWrongIdentity(range, process.cwd(), readAllowedCoAuthors(allowedPath))
    const allMerges = mergeCommitsIn(range)
    const forward = forwardMergesIn(range)
    const merges = noMergeCheck
      ? []
      : allMerges === null || forward === null
        ? null
        : allMerges.filter((merge) => !forward.some((f) => f.sha === merge.sha))
    if (checked === null || wrong === null || merges === null) {
      console.error(
        `commit identity: cannot read the commits in ${range}. Fetch first (git fetch origin main), then retry. Nothing was measured (exit 2, not a finding).`,
      )
      process.exit(2)
    }
    if (checked === 0) {
      // A range with no commits verified nothing. It passed here until 2026-12-06, which made an
      // empty range - a broken range, a base equal to the head - a green for a check that measured
      // nothing. That is the same shape as every silent pass this repo has found this month.
      console.error(
        `commit identity: 0 commits checked in ${range}. A range that holds no commits verified ` +
          'nothing, so this is a could-not-run (exit 2) rather than a pass: an empty range is a broken range, not a clean branch.',
      )
      process.exit(2)
    }
    if (wrong.length === 0 && merges.length === 0) {
      const forwardNote =
        forward.length > 0
          ? `; ${forward.length} forward merge(s) of main into the branch allowed (they never reach main: merges into main are squash-only)`
          : ''
      console.log(
        `commit identity: ${checked} commit(s) checked in ${range}: author is on ${OWNER_EMAILS.join(' or ')} (any display name), committer is that or ${GITHUB_COMMITTER.name} <${GITHUB_COMMITTER.email}>, no placeholder email, no merge commit into main${forwardNote}` +
          (noMergeCheck
            ? ', merge commits not checked (--no-merge-check: main is squash-only)'
            : ''),
      )
      process.exit(0)
    }
    const report = []
    if (wrong.length > 0) {
      report.push(
        `commit identity: ${wrong.length} of ${checked} commit(s) in ${range} fail. Expected: author on ${OWNER_EMAILS.map((email) => `"${email}"`).join(' or ')} under any display name, committer that or "${GITHUB_COMMITTER.name} <${GITHUB_COMMITTER.email}>", no placeholder email:`,
        ...wrong.map(
          (commit) =>
            `  ${commit.sha.slice(0, 8)} author "${commit.author.name} <${commit.author.email}>", committer "${commit.committer.name} <${commit.committer.email}>": ${commit.reasons.join('; ')}`,
        ),
        'These are already in the branch. Correcting them rewrites pushed history, so this check reports them and does not decide for you; the rule from here is one identity.',
      )
    }
    if (merges.length > 0) {
      report.push(
        `commit identity: ${merges.length} merge commit(s) among the ${checked} checked in ${range} merge a non-main line into the branch. Merges into main are squash-only, and a merge commit carries its branch's identities into main unsquashed:`,
        ...merges.map(
          (commit) =>
            `  ${commit.sha.slice(0, 8)} merge commit by "${commit.name} <${commit.email}>"`,
        ),
        'Squash the branch instead of merging it. A merge of origin/main into the branch (conflict resolution without a force-push) is allowed and is not listed here. This check does not rewrite anything.',
      )
    }
    console.error(report.join('\n'))
    process.exit(1)
  }

  const configured = configuredIdentity()
  const problems = ['author', 'committer']
    .map((kind) => identityReport(kind, effectiveIdent(kind), identitySource(kind), configured))
    .filter(Boolean)
  if (problems.length > 0) {
    console.error(problems.join('\n\n'))
    process.exit(1)
  }
  console.log(`commit identity: ${REQUIRED.name} <${REQUIRED.email}>`)
}
