#!/usr/bin/env node
/**
 * The commit identity a clone must carry before it commits.
 *
 * Every lane commits as `Agono-TOKENMAXXING <Agono0@users.noreply.github.com>`. A clone that never
 * ran `git config` picks up the box's system identity instead, and this repo has commits authored
 * "Instinct Agent" at two different addresses because of it. That name does not exist, and it
 * becomes permanent in main's history whenever a PR is merged with a merge commit rather than
 * squashed - main contains both shapes, so the identity is not cosmetic.
 *
 * Asking every lane to run two commands once is what produced those commits, so the check runs on
 * every commit through `.husky/pre-commit`: an unconfigured clone fails here instead of writing a
 * commit nobody can attribute.
 *
 * Exit 0 when both fields match. Exit 1 otherwise, printing what is set, what is required, and the
 * two commands that fix it. `LH_ALLOW_ANY_IDENTITY=1` skips the check, for the owner committing as
 * himself.
 */
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const REQUIRED = {
  name: 'Agono-TOKENMAXXING',
  email: 'Agono0@users.noreply.github.com',
}

/**
 * The problem with one identity, or null when it is the one this repo commits as.
 * Pure, so the test drives it with values instead of a git config.
 */
export function identityProblem(identity) {
  const wrong = []
  if (identity.name !== REQUIRED.name) wrong.push({ field: 'user.name', set: identity.name })
  if (identity.email !== REQUIRED.email) wrong.push({ field: 'user.email', set: identity.email })
  if (wrong.length === 0) return null
  const lines = wrong.map(
    (w) => `  ${w.field} is ${JSON.stringify(w.set ?? '')}, must be ${JSON.stringify(REQUIRED[w.field === 'user.name' ? 'name' : 'email'])}`,
  )
  return [
    'This clone does not carry the repo commit identity, so a commit here would be authored by a name that does not exist.',
    ...lines,
    'Fix it once in this clone:',
    `  git config user.name "${REQUIRED.name}"`,
    `  git config user.email "${REQUIRED.email}"`,
    'The owner committing as himself can bypass this once with LH_ALLOW_ANY_IDENTITY=1.',
  ].join('\n')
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.LH_ALLOW_ANY_IDENTITY === '1') {
    console.log('commit identity: skipped (LH_ALLOW_ANY_IDENTITY=1)')
    process.exit(0)
  }
  const problem = identityProblem(configuredIdentity())
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
  console.log(`commit identity: ${REQUIRED.name} <${REQUIRED.email}>`)
}
