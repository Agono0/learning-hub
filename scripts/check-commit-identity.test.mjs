/**
 * The commit-identity guard: the two fields it requires, what it says when one is wrong, and the
 * override the owner uses to commit as himself. The script itself is three lines of git plumbing
 * around `identityProblem`, so the test drives that function rather than a git config.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { REQUIRED, identityProblem } from './check-commit-identity.mjs'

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

test('offers the owner his bypass', () => {
  assert.match(identityProblem({ name: 'x', email: 'y' }), /LH_ALLOW_ANY_IDENTITY=1/)
})
