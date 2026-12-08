/**
 * The commit-identity guard: the two fields it requires, what it says when one is wrong, and the
 * override the owner uses to commit as himself. The script itself is three lines of git plumbing
 * around `identityProblem`, so the test drives that function rather than a git config.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ALLOWED_CO_AUTHORS_FILE,
  DEPENDABOT,
  ENV_VARS,
  GITHUB_COMMITTER,
  REQUIRED,
  coAuthorDebt,
  coAuthorKey,
  commitProblems,
  identityProblem,
  isPlaceholderEmail,
  looksLikePlaceholderAddress,
  identitySource,
  parseCoAuthor,
  parseIdent,
  readAllowedCoAuthors,
  readAuditWatermark,
} from './check-commit-identity.mjs'

const script = fileURLToPath(new URL('./check-commit-identity.mjs', import.meta.url))

/** A throwaway clone that already carries the repo identity. */
function clone() {
  const dir = mkdtempSync(join(tmpdir(), 'commit-identity-'))
  execFileSync('git', ['init', '-q', '.'], { cwd: dir })
  execFileSync('git', ['config', 'user.name', REQUIRED.name], { cwd: dir })
  execFileSync('git', ['config', 'user.email', REQUIRED.email], { cwd: dir })
  return dir
}

/** Run the check with a clean GIT_* environment plus whatever this case sets. */
function check(dir, env = {}, args = []) {
  const clean = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
  )
  return spawnSync(process.execPath, [script, ...args], {
    cwd: dir,
    env: { ...clean, ...env },
    encoding: 'utf8',
  })
}

test('accepts the repo identity', () => {
  assert.equal(identityProblem({ name: REQUIRED.name, email: REQUIRED.email }), null)
})

test('the display name is free, and the address is what is checked', () => {
  // The address is the identity: GitHub maps it to the account, so a local display name on the
  // owner's address is the owner's commit. His name does not rescue a wrong address either.
  assert.equal(identityProblem({ name: 'Instinct Agent', email: REQUIRED.email }), null)
  assert.equal(
    identityProblem({ name: 'Agono-TOKENMAXXING', email: 'Agono0@users.noreply.github.com' }),
    null,
  )
  const problem = identityProblem({ name: REQUIRED.name, email: 'agent@instinct.com' })
  assert.match(problem, /user\.email is "agent@instinct\.com"/)
  assert.ok(problem.includes(`must be "${REQUIRED.email}"`))
  assert.match(problem, /git config user\.email/)
})

test('catches the address on its own, which is how the two phantom shapes differ', () => {
  const local = identityProblem({ name: REQUIRED.name, email: 'agent@instinct.local' })
  assert.match(local, /user\.email is "agent@instinct\.local"/)
  assert.doesNotMatch(local, /user\.name is/)
})

test('treats an unset address as wrong rather than passing it', () => {
  const problem = identityProblem({ name: '', email: '' })
  assert.match(problem, /user\.email is ""/)
})

test('offers no off switch', () => {
  const problem = identityProblem({ name: 'x', email: 'y' })
  assert.doesNotMatch(problem, /LH_ALLOW_ANY_IDENTITY/)
  assert.doesNotMatch(problem, /skip|bypass/i)
})

test('parseIdent reads what git var prints and refuses anything else', () => {
  assert.deepEqual(parseIdent('Ahmed <ahmed@users.noreply.github.com> 1796280677 +0200'), {
    name: 'Ahmed',
    email: 'ahmed@users.noreply.github.com',
  })
  assert.equal(parseIdent('Ahmed <ahmed@users.noreply.github.com>'), null)
  assert.equal(parseIdent(''), null)
})

test('identitySource names only the variables that are set', () => {
  assert.deepEqual(identitySource('author', {}), [])
  assert.deepEqual(identitySource('author', { GIT_AUTHOR_EMAIL: 'x@y' }), ['GIT_AUTHOR_EMAIL'])
  assert.deepEqual(ENV_VARS.committer, ['GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'])
})

test('passes a clone that carries the repo identity', () => {
  const result = check(clone())
  assert.equal(result.status, 0)
  // The email holds a `+`, which a RegExp would read as a quantifier, so compare as text.
  assert.ok(result.stdout.includes(`${REQUIRED.name} <${REQUIRED.email}>`))
})

test('fails a clone whose config is the phantom, and says to run git config', () => {
  const dir = clone()
  execFileSync('git', ['config', 'user.email', 'agent@instinct.com'], { cwd: dir })
  const result = check(dir)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /source: this clone's git config/)
  assert.match(result.stderr, /git config user\.email/)
})

test('passes a clone with the owner address under a local display name', () => {
  const dir = clone()
  execFileSync('git', ['config', 'user.name', 'Agono-TOKENMAXXING'], { cwd: dir })
  assert.equal(check(dir).status, 0)
})

test('fails a GIT_AUTHOR_NAME override and names the variable, not the config', () => {
  const result = check(clone(), {
    GIT_AUTHOR_NAME: 'Ahmed',
    GIT_AUTHOR_EMAIL: 'ahmed@users.noreply.github.com',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author would be "Ahmed <ahmed@users\.noreply\.github\.com>"/)
  assert.match(result.stderr, /GIT_AUTHOR_NAME and GIT_AUTHOR_EMAIL are set in this shell/)
  assert.doesNotMatch(result.stderr, /git config user\.name/)
})

test('fails a GIT_COMMITTER_NAME override on its own, which the config check could not see', () => {
  const result = check(clone(), {
    GIT_COMMITTER_NAME: 'Instinct Agent',
    GIT_COMMITTER_EMAIL: 'agent@instinct.com',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /committer would be "Instinct Agent <agent@instinct\.com>"/)
  assert.match(result.stderr, /GIT_COMMITTER_NAME and GIT_COMMITTER_EMAIL are set in this shell/)
})

test('passes a clean range and reports a wrong commit in the same range', () => {
  const dir = clone()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'right'], { cwd: dir })
  const first = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'right again'], { cwd: dir })
  const second = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  const clean = check(dir, {}, ['--range', `${first}..${second}`])
  assert.equal(clean.status, 0)
  assert.match(clean.stdout, /1 commit\(s\) checked/)
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Ahmed',
      '-c',
      'user.email=ahmed@users.noreply.github.com',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'wrong',
    ],
    { cwd: dir },
  )
  const dirty = check(dir, {}, ['--range', `${first}..HEAD`])
  assert.equal(dirty.status, 1)
  assert.match(dirty.stderr, /1 of 2 commit\(s\) in .* fail/)
  assert.match(dirty.stderr, /author "Ahmed <ahmed@users\.noreply\.github\.com>"/)
})

test('--no-merge-check skips the merge rule, and the default still refuses the merge', () => {
  // The pull request path passes this flag: main is squash-only, so a branch's merge commit cannot
  // reach main, and refusing it there failed 85 of the 93 newest open branches for merging main in.
  // The pre-push hook does not pass it, because a push to main is not squashed.
  const dir = clone()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'base'], { cwd: dir })
  const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()
  execFileSync('git', ['checkout', '-q', '-b', 'side'], { cwd: dir })
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'side'], { cwd: dir })
  execFileSync('git', ['checkout', '-q', branch], { cwd: dir })
  execFileSync('git', ['merge', '-q', '--no-ff', 'side', '-m', 'merge side'], { cwd: dir })

  const refused = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /merge commit/)
  const skipped = check(dir, {}, ['--range', `${base}..HEAD`, '--no-merge-check'])
  assert.equal(skipped.status, 0)
  assert.match(skipped.stdout, /merge commits not checked/)
})

test('refuses a wrong identity with no environment variable able to turn it off', () => {
  // The first version advertised LH_ALLOW_ANY_IDENTITY=1 in its own failure message, which made the
  // guard advisory: a lane that hit it could pass it with one variable. A guard with an off switch
  // on a rule set after a real incident is worse than none, because it reports green and means
  // nothing.
  const result = check(clone(), {
    GIT_AUTHOR_NAME: 'Ahmed',
    GIT_AUTHOR_EMAIL: 'ahmed@users.noreply.github.com',
    LH_ALLOW_ANY_IDENTITY: '1',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author would be "Ahmed </)
  assert.doesNotMatch(result.stderr, /LH_ALLOW_ANY_IDENTITY/)
  assert.doesNotMatch(result.stdout, /skipped/)
})

/** Commit an empty change under exactly this author and committer pair. */
function commitAs(dir, name, email, message) {
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', message], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: name,
      GIT_AUTHOR_EMAIL: email,
      GIT_COMMITTER_NAME: name,
      GIT_COMMITTER_EMAIL: email,
    },
  })
}

const head = (dir) =>
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()

test('accepts the owner address under any display name, in either form', () => {
  // The address is the identity and the name is free, so a lane that commits as
  // Agono-TOKENMAXXING on the owner's noreply is committing as the owner. Both forms GitHub writes
  // for the account pass, in any letter case.
  for (const [name, email] of [
    ['Instinct Agent', REQUIRED.email],
    ['Agono-TOKENMAXXING', 'Agono0@users.noreply.github.com'],
    ['Agono0', 'agono0@users.noreply.github.com'],
  ]) {
    const dir = clone()
    commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
    const base = head(dir)
    commitAs(dir, name, email, 'owner address, local name')
    const result = check(dir, {}, ['--range', `${base}..HEAD`])
    assert.equal(result.status, 0, `${name} <${email}>`)
  }
})

test('fails a placeholder email under the owner name', () => {
  for (const email of [
    'agent@instinct.com',
    'agent@instinct.local',
    'agent@local',
    'noreply@instinct.invalid',
  ]) {
    const dir = clone()
    commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
    const base = head(dir)
    commitAs(dir, REQUIRED.name, email, 'owner name, placeholder email')
    const result = check(dir, {}, ['--range', `${base}..HEAD`])
    assert.equal(result.status, 1, email)
    assert.match(result.stderr, new RegExp(`${REQUIRED.name} <${email.replace(/\./g, '\\.')}>`))
  }
})

test('accepts Agono-TOKENMAXXING on the owner noreply, which is his commit under a local name', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, 'Agono-TOKENMAXXING', 'Agono0@users.noreply.github.com', 'local display name')
  assert.equal(check(dir, {}, ['--range', `${base}..HEAD`]).status, 0)
})

test('fails a merge commit even when every identity on it and its parents is the owner', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  const trunk = execFileSync('git', ['branch', '--show-current'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()
  execFileSync('git', ['checkout', '-q', '-b', 'side'], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'side work')
  execFileSync('git', ['checkout', '-q', trunk], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'trunk work')
  execFileSync('git', ['merge', '-q', '--no-ff', '-m', 'merge side', 'side'], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: REQUIRED.name,
      GIT_AUTHOR_EMAIL: REQUIRED.email,
      GIT_COMMITTER_NAME: REQUIRED.name,
      GIT_COMMITTER_EMAIL: REQUIRED.email,
    },
  })
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /1 merge commit\(s\)/)
  assert.match(result.stderr, /squash-only/)
  assert.doesNotMatch(result.stderr, /commit\(s\) in .* fail/)
})

test('passes a linear range of owner commits and says no merge commit is in it', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'one')
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'two')
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 0)
  assert.match(result.stdout, /no merge commit/)
})

test('an empty range fails, because a measurement of zero is not a clean branch', () => {
  // This test used to assert the opposite: exit 0 with "0 commits checked", which made a base equal
  // to the head - a failed fetch, a mis-specified range - a green for a check that verified nothing.
  // The intent is unchanged and so is this test's name: an empty range fails the branch. It exits 2,
  // the repo's could-not-run code, because that is what it is - nothing was measured - and
  // run-checks.mjs:567 reports 2 as COULD-NOT-RUN rather than FAIL (#7560, #7998, and the rule in
  // docs/checks-without-install.md).
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const result = check(dir, {}, ['--range', 'HEAD..HEAD'])
  assert.equal(result.status, 2)
  assert.match(result.stderr, /0 commits checked in HEAD\.\.HEAD/)
  assert.match(result.stderr, /empty range is a broken range/)
  assert.doesNotMatch(result.stdout, /author is|carries/)
})

test('the placeholder list holds the audited emails and the agent@local family', () => {
  for (const email of [
    'agent@instinct.com',
    'agent@instinct.local',
    'agent@instinct.invalid',
    'noreply@instinct.invalid',
    'anyone@instinct.invalid',
    'agent@local',
    'Agent@Local',
  ]) {
    assert.equal(isPlaceholderEmail(email), true, email)
  }
  assert.equal(isPlaceholderEmail(REQUIRED.email), false)
  assert.equal(isPlaceholderEmail(GITHUB_COMMITTER.email), false)
})

test('a placeholder email is its own reason, separate from the exact-pair mismatch', () => {
  const owner = { name: REQUIRED.name, email: REQUIRED.email }
  const reasons = commitProblems({
    author: owner,
    committer: { name: REQUIRED.name, email: 'agent@instinct.local' },
  })
  assert.ok(
    reasons.some((reason) =>
      /committer email "agent@instinct\.local" is a placeholder/.test(reason),
    ),
  )
  assert.deepEqual(commitProblems({ author: owner, committer: owner }), [])
})

test('accepts GitHub as committer on an owner-authored commit, and nowhere else', () => {
  const owner = { name: REQUIRED.name, email: REQUIRED.email }
  assert.deepEqual(commitProblems({ author: owner, committer: GITHUB_COMMITTER }), [])
  // GitHub writes the owner's account two ways; both credit the same account, and the name is free.
  assert.deepEqual(
    commitProblems({
      author: { name: REQUIRED.name, email: 'Agono0@users.noreply.github.com' },
      committer: owner,
    }),
    [],
  )
  assert.notDeepEqual(
    commitProblems({
      author: { name: REQUIRED.name, email: 'someone@users.noreply.github.com' },
      committer: owner,
    }),
    [],
  )
  // The name is free: the same address under any name is the owner's commit.
  assert.deepEqual(
    commitProblems({
      author: { name: 'someone', email: 'Agono0@users.noreply.github.com' },
      committer: owner,
    }),
    [],
  )
  assert.notDeepEqual(commitProblems({ author: GITHUB_COMMITTER, committer: owner }), [])
})

test('passes a range that includes a squashed main commit with GitHub as committer', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'squashed (#1)'], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: REQUIRED.name,
      GIT_AUTHOR_EMAIL: REQUIRED.email,
      GIT_COMMITTER_NAME: GITHUB_COMMITTER.name,
      GIT_COMMITTER_EMAIL: GITHUB_COMMITTER.email,
    },
  })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'own work')
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 0)
  assert.match(result.stdout, /2 commit\(s\) checked/)
})

test('fails an owner-authored commit whose committer is a placeholder', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'x'], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: REQUIRED.name,
      GIT_AUTHOR_EMAIL: REQUIRED.email,
      GIT_COMMITTER_NAME: 'Instinct Agent',
      GIT_COMMITTER_EMAIL: 'agent@instinct.com',
    },
  })
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /committer email "agent@instinct\.com" is a placeholder/)
})

test('names a placeholder committer by its shape, and keeps the generic reason for anyone else', () => {
  // "committer is neither the owner nor GitHub" is true of x@a.b.c and of a real colleague alike,
  // and the two need different fixes: one is a tool with no identity configured, the other is a
  // person. The shaped address is named as a placeholder; a real one keeps the generic sentence.
  const owner = { name: REQUIRED.name, email: REQUIRED.email }
  const shaped = commitProblems({ author: owner, committer: { name: 'x', email: 'x@a.b.c' } })
  assert.ok(shaped.some((reason) => /committer email "x@a\.b\.c" is a placeholder/.test(reason)))
  assert.ok(shaped.some((reason) => /committer is neither the owner/.test(reason)))

  const colleague = commitProblems({
    author: owner,
    committer: { name: 'Ahmed', email: 'ahmed@users.noreply.github.com' },
  })
  assert.ok(!colleague.some((reason) => /is a placeholder/.test(reason)))
  assert.ok(colleague.some((reason) => /committer is neither the owner/.test(reason)))

  // The shape is narrow on purpose: a one-character local part at a real domain is a person.
  assert.equal(looksLikePlaceholderAddress('a@gmail.com'), false)
  assert.equal(looksLikePlaceholderAddress('x@example.com'), false)
  assert.equal(looksLikePlaceholderAddress('x@a.b.c'), true)
  assert.equal(looksLikePlaceholderAddress('a@b.c'), true)
  assert.equal(looksLikePlaceholderAddress('x@a.b.c.'), false)
})

test('admits dependabot as an author only with GitHub as the committer', () => {
  // A dependency bump is not a claim about who wrote the code, and its commit cannot be rewritten by
  // anyone, so it is the one bot identity the gate admits. The exception is the exact pair and the
  // GitHub committer: a second bot, this bot under another address, or this bot with any other
  // committer still fails, so it cannot widen into "bots are allowed".
  assert.deepEqual(commitProblems({ author: DEPENDABOT, committer: GITHUB_COMMITTER }), [])
  for (const committer of [
    { name: REQUIRED.name, email: REQUIRED.email },
    { name: DEPENDABOT.name, email: DEPENDABOT.email },
    { name: 'renovate[bot]', email: 'bot@renovateapp.com' },
  ]) {
    assert.notDeepEqual(commitProblems({ author: DEPENDABOT, committer }), [])
  }
  assert.notDeepEqual(
    commitProblems({
      author: { name: DEPENDABOT.name, email: '49699333+dependabot[bot]@users.noreply.example' },
      committer: GITHUB_COMMITTER,
    }),
    [],
  )
  assert.notDeepEqual(
    commitProblems({
      author: { name: 'dependabot', email: DEPENDABOT.email },
      committer: GITHUB_COMMITTER,
    }),
    [],
  )
  // The owner stays the rule: a normal commit is still judged exactly as before.
  assert.deepEqual(
    commitProblems({
      author: { name: REQUIRED.name, email: REQUIRED.email },
      committer: GITHUB_COMMITTER,
    }),
    [],
  )
})

// ---------------------------------------------------------------------------------------------
// Co-author trailers. A `Co-authored-by` line puts a second name on the owner's commit, so it is
// held to the same rule as the author: the owner, or a person someone added to the allowlist.
// ---------------------------------------------------------------------------------------------

const owner = { name: REQUIRED.name, email: REQUIRED.email }

test('parseCoAuthor reads "Name <email>" and refuses anything that is not that shape', () => {
  assert.deepEqual(parseCoAuthor('Ahmed <ahmed@example.com>'), {
    name: 'Ahmed',
    email: 'ahmed@example.com',
  })
  assert.deepEqual(parseCoAuthor('  Ada  Lovelace <ada@example.com>  '), {
    name: 'Ada  Lovelace',
    email: 'ada@example.com',
  })
  assert.equal(parseCoAuthor('<nobody@example.com>'), null)
  assert.equal(parseCoAuthor('Ada'), null)
  assert.equal(parseCoAuthor(''), null)
  assert.equal(parseCoAuthor(undefined), null)
})

test('coAuthorKey ignores case and surrounding space, so the allowlist and the trailer agree', () => {
  assert.equal(
    coAuthorKey({ name: ' Ada Lovelace ', email: 'Ada@Example.com' }),
    coAuthorKey({ name: 'ada lovelace', email: 'ada@example.com' }),
  )
})

test('a co-author who is neither the owner nor listed is refused, and the reason names the file', () => {
  const reasons = commitProblems(
    { author: owner, committer: owner, coAuthors: ['Instinct <instinct@localhost>'] },
    [],
  )
  assert.equal(reasons.length, 1)
  assert.match(reasons[0], /co-author "Instinct <instinct@localhost>"/)
  assert.match(reasons[0], new RegExp(ALLOWED_CO_AUTHORS_FILE.replace(/\./g, '\\.')))
})

test('the owner is allowed as a co-author in both addresses GitHub writes for the account', () => {
  for (const email of [REQUIRED.email, 'Agono0@users.noreply.github.com']) {
    assert.deepEqual(
      commitProblems(
        {
          author: owner,
          committer: owner,
          coAuthors: [`${REQUIRED.name} <${email}>`],
        },
        [],
      ),
      [],
    )
  }
})

test('the owner address as a co-author is allowed under any display name', () => {
  // Same rule as the author: the address decides whose name is on the commit, so a local display
  // name on his noreply is his line, not a second person.
  for (const line of [
    'Agono-TOKENMAXXING <Agono0@users.noreply.github.com>',
    'Agono0 <agono0@users.noreply.github.com>',
    `Agono-TOKENMAXXING <${REQUIRED.email}>`,
  ]) {
    assert.deepEqual(
      commitProblems({ author: owner, committer: owner, coAuthors: [line] }, []),
      [],
      line,
    )
  }
})

test('a listed co-author is allowed, and only when the line matches', () => {
  const listed = coAuthorKey({ name: 'Ahmed Mohamed', email: 'ahmed@example.com' })
  assert.deepEqual(
    commitProblems(
      {
        author: owner,
        committer: owner,
        coAuthors: ['Ahmed Mohamed <ahmed@example.com>'],
      },
      [listed],
    ),
    [],
  )
  assert.notDeepEqual(
    commitProblems({ author: owner, committer: owner, coAuthors: ['Ahmed <ahmed@example.com>'] }, [
      listed,
    ]),
    [],
  )
})

test('a placeholder co-author is refused even when the allowlist names it', () => {
  // The allowlist admits people. An address nobody owns is not a person, so listing it must not
  // work, for the same reason `isPlaceholderEmail` is checked before the owner match on the author.
  for (const line of [
    'Instinct Agent <agent@instinct.com>',
    'Instinct <agent@instinct.local>',
    'x <x@a.b.c>',
  ]) {
    const reasons = commitProblems({ author: owner, committer: owner, coAuthors: [line] }, [
      coAuthorKey(parseCoAuthor(line)),
    ])
    assert.equal(reasons.length, 1, line)
    assert.match(reasons[0], /is a placeholder/, line)
  }
})

test('a trailer value that is not "Name <email>" is refused rather than ignored', () => {
  const reasons = commitProblems(
    { author: owner, committer: owner, coAuthors: ['just-a-name'] },
    [],
  )
  assert.equal(reasons.length, 1)
  assert.match(reasons[0], /is not a "Name <email>" trailer value/)
})

test('readAllowedCoAuthors skips comments and blanks, and a missing file admits nobody', () => {
  const dir = mkdtempSync(join(tmpdir(), 'co-authors-'))
  const path = join(dir, 'allowed.txt')
  writeFileSync(
    path,
    [
      '# a comment',
      '',
      '  Ahmed Mohamed <ahmed@example.com>  ',
      '# another',
      'Ada <ada@example.com>',
    ].join('\n'),
  )
  assert.deepEqual(readAllowedCoAuthors(path), [
    coAuthorKey({ name: 'Ahmed Mohamed', email: 'ahmed@example.com' }),
    coAuthorKey({ name: 'Ada', email: 'ada@example.com' }),
  ])
  assert.deepEqual(readAllowedCoAuthors(join(dir, 'not-there.txt')), [])
})

test('the shipped allowlist ships empty, which is the rule', () => {
  assert.deepEqual(readAllowedCoAuthors(), [])
})

test('a commit whose trailer names a stranger fails the range check and is named', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'the work',
      '-m',
      'Co-authored-by: Instinct Agent <agent@instinct.com>',
    ],
    { cwd: dir },
  )
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /co-author email "agent@instinct\.com" is a placeholder/)
})

test('a commit with the owner as its co-author passes, and so does a listed stranger', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'one',
      '-m',
      `Co-authored-by: ${REQUIRED.name} <${REQUIRED.email}>`,
    ],
    { cwd: dir },
  )
  assert.equal(check(dir, {}, ['--range', `${base}..HEAD`]).status, 0)

  const allowed = join(dir, 'allowed.txt')
  writeFileSync(allowed, 'Ahmed Mohamed <ahmed@example.com>\n')
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'two',
      '-m',
      'Co-authored-by: Ahmed Mohamed <ahmed@example.com>',
    ],
    { cwd: dir },
  )
  assert.equal(
    check(dir, {}, ['--range', `${base}..HEAD`, '--allowed-co-authors', allowed]).status,
    0,
  )
  // The same commit without the file is refused: the file is what admits him, not the name.
  assert.equal(check(dir, {}, ['--range', `${base}..HEAD`]).status, 1)
})

test('coAuthorDebt counts the commits that name someone other than the owner', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'clean',
      '-m',
      `Co-authored-by: ${REQUIRED.name} <${REQUIRED.email}>`,
    ],
    { cwd: dir },
  )
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'debt',
      '-m',
      'Co-authored-by: Instinct <instinct@localhost>',
    ],
    { cwd: dir },
  )
  const debt = coAuthorDebt('HEAD', dir)
  assert.equal(debt.length, 1)
  assert.deepEqual(debt[0].coAuthors, [{ name: 'Instinct', email: 'instinct@localhost' }])
})

// The three negatives the rule exists for, after the name was freed: an agent address as the
// author, an agent address in a trailer, and an address that is not his under a name that looks
// like his. A rule that stops catching these has stopped being a rule.

test('still fails an author whose address is an agent address, whatever the name', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, REQUIRED.name, 'agent@instinct.local', 'agent address under the owner name')
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author email "agent@instinct\.local" is a placeholder/)
  assert.match(result.stderr, /author is not the owner/)
})

test('still fails a trailer that names an agent address', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'owner author, agent trailer',
      '-m',
      'Co-authored-by: Instinct Agent <agent@instinct.com>',
    ],
    { cwd: dir },
  )
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /co-author email "agent@instinct\.com" is a placeholder/)
})

test('still fails an address that is not his, under a name that looks like his', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, 'Ag Lok', 'agonoo0@users.noreply.github.com', 'one letter off his handle')
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author "Ag Lok <agonoo0@users\.noreply\.github\.com>"/)
  assert.match(result.stderr, /author is not the owner/)
})

// ---------------------------------------------------------------------------------------------
// --audit: the history half. One watermark line excuses what is already pushed and is reported as
// debt; everything after it has to be clean. These drive a throwaway repo, so both files are passed
// explicitly rather than read from this checkout.
// ---------------------------------------------------------------------------------------------

/** Run the audit against `dir` with a watermark file and (optionally) an allowlist. */
function audit(dir, { rev = 'HEAD', watermark, allowed } = {}) {
  const args = ['--audit', '--rev', rev, '--watermark', watermark]
  if (allowed) args.push('--allowed-co-authors', allowed)
  return check(dir, {}, args)
}

test('readAuditWatermark reads one sha, skips comments, and refuses anything else', () => {
  const dir = mkdtempSync(join(tmpdir(), 'watermark-'))
  const path = join(dir, 'watermark.txt')
  writeFileSync(path, `# the newest commit with debt\n${'a'.repeat(40)}\n`)
  assert.equal(readAuditWatermark(path), 'a'.repeat(40))
  writeFileSync(path, '# only a comment\n')
  assert.equal(readAuditWatermark(path), null)
  writeFileSync(path, 'not-a-sha\n')
  assert.equal(readAuditWatermark(path), null)
  assert.equal(readAuditWatermark(join(dir, 'missing.txt')), null)
})

test('the shipped watermark is one sha, and it is the line the audit excuses', () => {
  assert.match(readAuditWatermark() ?? '', /^[0-9a-f]{40}$/)
})

test('the audit excuses what is at or before the watermark and reports the debt as a number', () => {
  const dir = clone()
  commitAs(dir, 'Instinct Agent', 'agent@instinct.com', 'old debt')
  const watermark = head(dir)
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'clean since')
  const path = join(dir, 'watermark.txt')
  writeFileSync(path, `${watermark}\n`)

  const result = audit(dir, { watermark: path })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /2 commit\(s\) in HEAD/)
  assert.match(
    result.stdout,
    /1 commit\(s\) at or before the watermark fail the rules and are excused/,
  )
  assert.match(result.stdout, /0 commit\(s\) after the watermark fail/)
})

test('the audit fails a wrong identity after the watermark and names the commit', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const watermark = head(dir)
  commitAs(dir, 'Instinct Agent', 'agent@instinct.com', 'new debt')
  const path = join(dir, 'watermark.txt')
  writeFileSync(path, `${watermark}\n`)

  const result = audit(dir, { watermark: path })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /1 commit\(s\) after the watermark/)
  assert.match(result.stderr, /author "Instinct Agent <agent@instinct\.com>"/)
})

test('the audit fails a co-author after the watermark, which the author rule alone would pass', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const watermark = head(dir)
  execFileSync(
    'git',
    [
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'owner author, stranger co-author',
      '-m',
      'Co-authored-by: Instinct <instinct@localhost>',
    ],
    { cwd: dir },
  )
  const path = join(dir, 'watermark.txt')
  writeFileSync(path, `${watermark}\n`)

  const result = audit(dir, { watermark: path })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /co-author "Instinct <instinct@localhost>"/)
})

test('the audit fails rather than reporting zero when there is no watermark', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const result = audit(dir, { watermark: join(dir, 'missing.txt') })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /needs one watermark sha/)
  assert.doesNotMatch(result.stdout, /0 commit\(s\)/)
})

test('the audit refuses a watermark that is not in the history it is auditing', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const path = join(dir, 'watermark.txt')
  writeFileSync(path, `${'0'.repeat(40)}\n`)
  const unknown = audit(dir, { watermark: path })
  assert.equal(unknown.status, 1)
  assert.match(unknown.stderr, /is not a commit in this clone/)

  // A real commit that is not an ancestor of the audited revision excuses nothing either.
  const trunk = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()
  execFileSync('git', ['checkout', '-q', '--orphan', 'elsewhere'], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'on its own')
  const orphan = head(dir)
  execFileSync('git', ['checkout', '-q', trunk], { cwd: dir })
  writeFileSync(path, `${orphan}\n`)
  const notAncestor = audit(dir, { watermark: path })
  assert.equal(notAncestor.status, 1)
  assert.match(notAncestor.stderr, /is not an ancestor of HEAD/)
})
