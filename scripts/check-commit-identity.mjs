#!/usr/bin/env node
/**
 * The commit account a clone must carry before it commits, and the one every commit in a range
 * must already carry.
 *
 * The account is `Agono0@users.noreply.github.com`. GitHub writes that same account two ways: the
 * bare address, and the address with the numeric account id and a plus sign in front of the login
 * (`1234567+Agono0@users.noreply.github.com`). Both are credited to the account, so this check asks
 * which account an address belongs to rather than which string it is (#2302). The display name is
 * not checked: a display name is not an identity.
 *
 * Two different things get the address wrong, and they need different answers:
 *
 * - a clone that never ran `git config` picks up the box's system identity, so `user.email` is
 *   wrong;
 * - a shell that exports `GIT_AUTHOR_EMAIL` (or the GIT_COMMITTER_ pair) commits under that address
 *   even though the clone's config is right, because git reads the environment before the config.
 *
 * Reading `git config` catches only the first. The identity git will actually write comes from
 * `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT`, which apply git's real precedence -
 * GIT_AUTHOR_EMAIL, then EMAIL, then user.email - so this check asks git instead of asking
 * the config. It then names which source won, because the fix differs: `git config` when the clone
 * is unset, unsetting the exported variable when the environment is.
 *
 * `.husky/pre-commit` runs it before a commit, and `.husky/pre-push` runs it with `--range
 * origin/main..HEAD`, because a pre-commit hook is bypassed by `git commit --no-verify`, by a tool
 * that commits without hooks, and by a clone where husky was never installed - and this repo has no
 * CI to catch what the hook misses.
 *
 * Exit 0 when every address belongs to the account. Exit 1 otherwise, printing what git would
 * write, what is required, which source set it, and the command that fixes that source. There is no
 * off switch: an address for another account is refused whatever the environment says.
 */
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const REQUIRED = {
  email: 'Agono0@users.noreply.github.com',
}

/** The variables git reads before the config, per identity. */
export const ENV_VARS = {
  author: ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL'],
  committer: ['GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'],
}

/** The `git var` name that reports what git would actually write, per identity. */
const IDENT_VAR = { author: 'GIT_AUTHOR_IDENT', committer: 'GIT_COMMITTER_IDENT' }

/**
 * The account a GitHub noreply address belongs to, lowercased, or null when the address is not one.
 * The id-prefixed form is the account id, a plus sign, then the login; the bare form is the login
 * alone. Both name the same account (#2302).
 */
export function noreplyAccount(email) {
  const match = /^(?:\d+\+)?([A-Za-z0-9][A-Za-z0-9-]*)@users\.noreply\.github\.com$/.exec(
    String(email ?? '').trim(),
  )
  return match ? match[1].toLowerCase() : null
}

/** The account this repo commits as. */
export const REQUIRED_ACCOUNT = noreplyAccount(REQUIRED.email)

/**
 * The problem with one identity, or null when its address belongs to the repo account.
 * Pure, so the test drives it with values instead of a git config.
 */
export function identityProblem(identity) {
  if (noreplyAccount(identity.email) === REQUIRED_ACCOUNT) return null
  return [
    'This clone does not carry the repo commit account, so a commit here would not be credited to it.',
    `  user.email is ${JSON.stringify(identity.email ?? '')}, must be the noreply address for that account: ${JSON.stringify(REQUIRED.email)}, or the same address with the account id and a plus sign in front of the login.`,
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
 * command that fixes that source. Null when the address belongs to the account.
 */
export function identityReport(kind, ident, source, configured) {
  if (!identityProblem(ident ?? { name: '', email: '' })) return null
  const required = `"${REQUIRED.email}" (or the same address with the account id and a plus sign in front)`
  const written = ident ? `"${ident.email}"` : 'nothing - git cannot work one out'
  const lines = [
    `This commit would be recorded with ${kind === 'author' ? 'an' : 'a'} ${kind} address that is not the repo account's, so it would credit nobody.`,
    `  ${kind} would be ${written}, must be ${required}.`,
  ]
  if (source.length > 0) {
    lines.push(
      `  source: ${source.join(' and ')} ${source.length === 1 ? 'is' : 'are'} set in this shell, and git reads ${source.length === 1 ? 'it' : 'them'} before the clone's config, which already has ${required}.`,
      `  fix: unset ${source.length === 1 ? 'it' : 'them'} for the command, e.g.  ${source.map((key) => `${key}=`).join(' ')} git commit ...`,
    )
  } else {
    lines.push(
      `  source: this clone's git config, which is ${configured && configured.email ? `"${configured.email}"` : 'unset'}.`,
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
 * Every commit in `range` whose author or committer address is not the repo account, or null when
 * the range cannot be read. An empty array means the range is clean, including an empty range.
 */
export function commitsWithWrongIdentity(range, cwd = process.cwd()) {
  const out = git(['log', '--format=%H%x09%an%x09%ae%x09%cn%x09%ce', range, '--'], cwd)
  if (out === null) return null
  return out
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [sha, an, ae, cn, ce] = line.split('\t')
      return { sha, author: { name: an, email: ae }, committer: { name: cn, email: ce } }
    })
    .filter((commit) => identityProblem(commit.author) || identityProblem(commit.committer))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rangeFlag = process.argv.indexOf('--range')
  if (rangeFlag >= 0) {
    const range = process.argv[rangeFlag + 1]
    if (!range) {
      console.error('commit identity: --range needs a rev-list range, e.g. origin/main..HEAD')
      process.exit(1)
    }
    const wrong = commitsWithWrongIdentity(range)
    if (wrong === null) {
      console.error(
        `commit identity: cannot read the commits in ${range}. Fetch first (git fetch origin main), then retry.`,
      )
      process.exit(1)
    }
    if (wrong.length === 0) {
      console.log(`commit identity: every commit in ${range} carries ${REQUIRED.email}`)
      process.exit(0)
    }
    console.error(
      [
        `commit identity: ${wrong.length} commit(s) in ${range} carry an address that is not ${REQUIRED.email}:`,
        ...wrong.map(
          (commit) =>
            `  ${commit.sha.slice(0, 8)} author "${commit.author.email}", committer "${commit.committer.email}"`,
        ),
        'These are already in the branch. Correcting them rewrites pushed history, so this check reports them and does not decide for you; the rule from here is one account.',
      ].join('\n'),
    )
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
  console.log(`commit identity: ${REQUIRED.email}`)
}
