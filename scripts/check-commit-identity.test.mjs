/**
 * The commit-identity guard: the account it requires, the two address forms GitHub credits to it,
 * what it says when the address belongs to another account, and the override the owner uses to
 * commit as himself. The script itself is three lines of git plumbing around `identityProblem`, so
 * the test drives that function rather than a git config.
 *
 * The display name is not part of the rule and is not asserted here: a display name is not an
 * identity.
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
  REQUIRED_ACCOUNT,
  identityProblem,
  identitySource,
  noreplyAccount,
  parseIdent,
} from './check-commit-identity.mjs'

const script = fileURLToPath(new URL('./check-commit-identity.mjs', import.meta.url))
const PREFIXED = '100796146+Agono0@users.noreply.github.com'

/** A throwaway clone that already carries the repo account. */
function clone() {
  const dir = mkdtempSync(join(tmpdir(), 'commit-identity-'))
  execFileSync('git', ['init', '-q', '.'], { cwd: dir })
  execFileSync('git', ['config', 'user.name', 'Test Committer'], { cwd: dir })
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

test('reads the account out of both address forms and nothing else out of anything', () => {
  assert.equal(noreplyAccount(REQUIRED.email), REQUIRED_ACCOUNT)
  assert.equal(noreplyAccount(PREFIXED), REQUIRED_ACCOUNT)
  assert.equal(noreplyAccount('AGONO0@users.noreply.github.com'), REQUIRED_ACCOUNT)
  assert.equal(noreplyAccount('someone@users.noreply.github.com'), 'someone')
  assert.equal(noreplyAccount('Agono0@example.com'), null)
  assert.equal(noreplyAccount('Agono0@users.noreply.github.com.example'), null)
  assert.equal(noreplyAccount('xAgono0@users.noreply.github.com'), 'xagono0')
  assert.equal(noreplyAccount(''), null)
  assert.equal(noreplyAccount(undefined), null)
})

test('accepts the bare address', () => {
  assert.equal(identityProblem({ name: 'Test Committer', email: REQUIRED.email }), null)
})

test('accepts the id-prefixed address for the same account', () => {
  assert.equal(identityProblem({ name: 'Test Committer', email: PREFIXED }), null)
})

test('says nothing about the display name', () => {
  const problem = identityProblem({ name: 'Test Committer', email: 'agent@instinct.local' })
  assert.doesNotMatch(problem, /user\.name/)
  assert.doesNotMatch(problem, /git config user\.name/)
})

test('names the address that is wrong, what it is set to, and what is required', () => {
  const problem = identityProblem({ name: 'Test Committer', email: 'agent@instinct.local' })
  assert.match(problem, /user\.email is "agent@instinct\.local"/)
  assert.match(problem, new RegExp(`must be the noreply address`))
  assert.match(problem, new RegExp(REQUIRED.email.replace(/[.+]/g, '\\$&')))
  assert.match(problem, /git config user\.email/)
})

test('refuses another account, bare or prefixed', () => {
  assert.ok(identityProblem({ name: 'Test Committer', email: 'someone@users.noreply.github.com' }))
  assert.ok(
    identityProblem({ name: 'Test Committer', email: '100796146+someone@users.noreply.github.com' }),
  )
})

test('refuses a lookalike that only looks like the account', () => {
  assert.ok(identityProblem({ name: 'Test Committer', email: 'Agono0@example.com' }))
  assert.ok(
    identityProblem({ name: 'Test Committer', email: 'Agono0@users.noreply.github.com.example' }),
  )
  assert.ok(identityProblem({ name: 'Test Committer', email: '100796146Agono0@users.noreply.github.com' }))
})

test('treats an unset address as wrong rather than passing it', () => {
  const problem = identityProblem({ name: 'Test Committer', email: '' })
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

test('passes a clone that carries the bare address', () => {
  const result = check(clone())
  assert.equal(result.status, 0)
  assert.match(result.stdout, new RegExp(REQUIRED.email.replace(/[.+]/g, '\\$&')))
})

test('passes a clone that carries the id-prefixed address', () => {
  const dir = clone()
  execFileSync('git', ['config', 'user.email', PREFIXED], { cwd: dir })
  const result = check(dir)
  assert.equal(result.status, 0)
})

test('fails a clone whose config is another account, and says to run git config', () => {
  const dir = clone()
  execFileSync('git', ['config', 'user.email', 'agent@instinct.local'], { cwd: dir })
  const result = check(dir)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /source: this clone's git config/)
  assert.match(result.stderr, /git config user\.email/)
  assert.doesNotMatch(result.stderr, /git config user\.name/)
})

test('fails a GIT_AUTHOR_EMAIL override and names the variable, not the config', () => {
  const result = check(clone(), {
    GIT_AUTHOR_EMAIL: 'someone@users.noreply.github.com',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author would be "someone@users\.noreply\.github\.com"/)
  assert.match(result.stderr, /GIT_AUTHOR_EMAIL is set in this shell/)
  assert.doesNotMatch(result.stderr, /git config user\.email/)
})

test('passes a GIT_AUTHOR_EMAIL override that names the account the prefixed way', () => {
  const result = check(clone(), { GIT_AUTHOR_EMAIL: PREFIXED })
  assert.equal(result.status, 0)
})

test('fails a GIT_COMMITTER_EMAIL override on its own, which the config check could not see', () => {
  const result = check(clone(), {
    GIT_COMMITTER_EMAIL: 'agent@instinct.com',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /committer would be "agent@instinct\.com"/)
  assert.match(result.stderr, /GIT_COMMITTER_EMAIL is set in this shell/)
})

test('reports a commit already in the range, and passes a clean range', () => {
  const dir = clone()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'right'], { cwd: dir })
  const first = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  execFileSync(
    'git',
    ['-c', 'user.email=someone@users.noreply.github.com', 'commit', '-q', '--allow-empty', '-m', 'wrong'],
    { cwd: dir },
  )
  const clean = check(dir, {}, ['--range', `${first}..${first}`])
  assert.equal(clean.status, 0)
  const dirty = check(dir, {}, ['--range', `${first}..HEAD`])
  assert.equal(dirty.status, 1)
  assert.match(dirty.stderr, /1 commit\(s\) in .* carry an address that is not/)
  assert.match(dirty.stderr, /author "someone@users\.noreply\.github\.com"/)
})

test('passes a range whose commits carry the prefixed address', () => {
  const dir = clone()
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'base'], { cwd: dir })
  const first = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  execFileSync(
    'git',
    ['-c', `user.email=${PREFIXED}`, 'commit', '-q', '--allow-empty', '-m', 'prefixed'],
    { cwd: dir },
  )
  const result = check(dir, {}, ['--range', `${first}..HEAD`])
  assert.equal(result.status, 0)
})

test('refuses a wrong account with no environment variable able to turn it off', () => {
  // The first version advertised LH_ALLOW_ANY_IDENTITY=1 in its own failure message, which made the
  // guard advisory: a lane that hit it could pass it with one variable. A guard with an off switch
  // on a rule set after a real incident is worse than none, because it reports green and means
  // nothing.
  const result = check(clone(), {
    GIT_AUTHOR_EMAIL: 'someone@users.noreply.github.com',
    LH_ALLOW_ANY_IDENTITY: '1',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /author would be "someone@/)
  assert.doesNotMatch(result.stderr, /LH_ALLOW_ANY_IDENTITY/)
  assert.doesNotMatch(result.stdout, /skipped/)
})
