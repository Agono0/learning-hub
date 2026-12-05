/**
 * The commit-identity guard: the two fields it requires, what it says when one is wrong, and the
 * override the owner uses to commit as himself. The script itself is three lines of git plumbing
 * around `identityProblem`, so the test drives that function rather than a git config.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ENV_VARS,
  GITHUB_COMMITTER,
  REQUIRED,
  commitProblems,
  identityProblem,
  isPlaceholderEmail,
  identitySource,
  parseIdent,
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

test('names the field that is wrong, what it is set to, and what is required', () => {
  const problem = identityProblem({ name: 'Instinct Agent', email: REQUIRED.email })
  assert.match(problem, /user\.name is "Instinct Agent"/)
  assert.match(problem, new RegExp(`must be "${REQUIRED.name}"`))
  assert.match(problem, /git config user\.name/)
})

test('catches the address on its own, which is how the two phantom shapes differ', () => {
  const local = identityProblem({ name: REQUIRED.name, email: 'agent@instinct.local' })
  assert.match(local, /user\.email is "agent@instinct\.local"/)
  assert.doesNotMatch(local, /user\.name is/)
})

test('treats an unset field as wrong rather than passing it', () => {
  const problem = identityProblem({ name: '', email: '' })
  assert.match(problem, /user\.name is ""/)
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
  execFileSync('git', ['config', 'user.name', 'Instinct Agent'], { cwd: dir })
  const result = check(dir)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /source: this clone's git config/)
  assert.match(result.stderr, /git config user\.name/)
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

test('reports a commit already in the range, and passes a clean range', () => {
  const dir = clone()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'right'], { cwd: dir })
  const first = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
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
  const clean = check(dir, {}, ['--range', `${first}..${first}`])
  assert.equal(clean.status, 0)
  const dirty = check(dir, {}, ['--range', `${first}..HEAD`])
  assert.equal(dirty.status, 1)
  assert.match(dirty.stderr, /1 of 1 commit\(s\) in .* fail/)
  assert.match(dirty.stderr, /author "Ahmed <ahmed@users\.noreply\.github\.com>"/)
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

test('fails the owner noreply email under a sandbox name, so the address alone proves nothing', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, 'Instinct Agent', REQUIRED.email, 'right email, sandbox name')
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(
    result.stderr,
    /author "Instinct Agent <100796146\+Agono0@users\.noreply\.github\.com>"/,
  )
  assert.match(result.stderr, /Expected: author/)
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

test('fails the old Agono-TOKENMAXXING placeholder even though it shares the noreply handle', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  commitAs(dir, 'Agono-TOKENMAXXING', 'Agono0@users.noreply.github.com', 'old placeholder')
  assert.equal(check(dir, {}, ['--range', `${base}..HEAD`]).status, 1)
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

test('an empty range says it checked nothing and claims nothing about identities', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const result = check(dir, {}, ['--range', 'HEAD..HEAD'])
  assert.equal(result.status, 0)
  assert.match(result.stdout, /0 commits checked in HEAD\.\.HEAD/)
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
  // GitHub writes the owner's account two ways; both credit the same account, and the name still
  // has to be the owner's.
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
  assert.notDeepEqual(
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

/** Point origin/main at a commit, which is what makes a merge a forward merge of main. */
function setOriginMain(dir, sha) {
  execFileSync('git', ['update-ref', 'refs/remotes/origin/main', sha], { cwd: dir })
}

/**
 * A branch that has fallen behind main and merges it back in, which is how a conflict gets
 * resolved without rewriting a pushed head.
 */
function forwardMergeFixture(identity) {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  const trunk = execFileSync('git', ['branch', '--show-current'], { cwd: dir, encoding: 'utf8' }).trim()
  execFileSync('git', ['checkout', '-q', '-b', 'feature'], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'feature work')
  execFileSync('git', ['checkout', '-q', trunk], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'main moves on')
  setOriginMain(dir, head(dir))
  execFileSync('git', ['checkout', '-q', 'feature'], { cwd: dir })
  execFileSync('git', ['merge', '-q', '--no-ff', '-m', 'merge main into the branch', trunk], {
    cwd: dir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: identity.name,
      GIT_AUTHOR_EMAIL: identity.email,
      GIT_COMMITTER_NAME: identity.name,
      GIT_COMMITTER_EMAIL: identity.email,
    },
  })
  return { dir, base }
}

test('allows a forward merge of main, and says so in the passing line', () => {
  const { dir, base } = forwardMergeFixture({ name: REQUIRED.name, email: REQUIRED.email })
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 0)
  assert.match(result.stdout, /1 forward merge\(s\) of main into the branch allowed/)
  assert.match(result.stdout, /no merge commit into main/)
})

test('checks the identity on a forward merge instead of exempting it', () => {
  const { dir, base } = forwardMergeFixture({
    name: 'Instinct Agent',
    email: 'agent@instinct.local',
  })
  const result = check(dir, {}, ['--range', `${base}..HEAD`])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author email "agent@instinct\.local" is a placeholder/)
  assert.match(result.stderr, /1 of 3 commit\(s\) in/)
  assert.doesNotMatch(result.stderr, /merge commit\(s\) among/)
})

test('a merge whose second parent is not on main is still refused', () => {
  const dir = clone()
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'base')
  const base = head(dir)
  const trunk = execFileSync('git', ['branch', '--show-current'], { cwd: dir, encoding: 'utf8' }).trim()
  setOriginMain(dir, base)
  execFileSync('git', ['checkout', '-q', '-b', 'side'], { cwd: dir })
  commitAs(dir, REQUIRED.name, REQUIRED.email, 'side work')
  execFileSync('git', ['checkout', '-q', trunk], { cwd: dir })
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
  assert.match(result.stderr, /1 merge commit\(s\) among/)
  assert.doesNotMatch(result.stdout, /forward merge/)
})
