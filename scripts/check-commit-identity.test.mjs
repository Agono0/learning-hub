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
  REQUIRED,
  identityProblem,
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

test('accepts the id-prefixed noreply form of the same account', () => {
  // What main's own history carries, and what GitHub credits to the same account.
  assert.equal(
    identityProblem({ name: REQUIRED.name, email: '100796146+Agono0@users.noreply.github.com' }),
    null,
  )
})

test('still refuses another account, prefixed or not', () => {
  assert.match(
    identityProblem({
      name: REQUIRED.name,
      email: '100796146+agono-tokenmaxxing@users.noreply.github.com',
    }),
    /user\.email is/,
  )
  assert.match(
    identityProblem({ name: REQUIRED.name, email: 'someone@users.noreply.github.com' }),
    /user\.email is/,
  )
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
  assert.match(result.stdout, new RegExp(`${REQUIRED.name} <${REQUIRED.email}>`))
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
  assert.match(dirty.stderr, /1 commit\(s\) in .* carry an identity that is not/)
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
