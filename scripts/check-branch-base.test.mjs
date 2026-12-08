/**
 * The base check has to refuse the two states that make a PR's diff a lie, and has to refuse to pass
 * when it cannot see the base at all. The second is the one that matters: a check that treats a
 * missing ref as "nothing to compare" is the check that lets the 267-file diff through.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'check-branch-base.mjs')

const git = (root, ...args) =>
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()

/** A repo with `main` and a branch `feature` that has `commits` commits of its own. */
function repo({ commits = 1, behind = 0 } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'branch-base-'))
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.email', 'test@example.invalid')
  git(root, 'config', 'user.name', 'test')
  writeFileSync(join(root, 'a.txt'), 'one\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'base')
  git(root, 'checkout', '-q', '-b', 'feature')
  for (let i = 0; i < commits; i += 1) {
    writeFileSync(join(root, `f${i}.txt`), `${i}\n`)
    git(root, 'add', '.')
    git(root, 'commit', '-q', '-m', `feature ${i}`)
  }
  for (let i = 0; i < behind; i += 1) {
    git(root, 'checkout', '-q', 'main')
    writeFileSync(join(root, `m${i}.txt`), `${i}\n`)
    git(root, 'add', '.')
    git(root, 'commit', '-q', '-m', `main ${i}`)
    git(root, 'checkout', '-q', 'feature')
  }
  return root
}

const run = (root, ...args) => {
  // The caller's --base replaces the default rather than being shadowed by it.
  const base = args.includes('--base') ? [] : ['--base', 'main']
  return spawnSync('node', [script, ...base, '--root', root, ...args], { encoding: 'utf8' })
}

test('a branch one commit ahead of main is a fair base', () => {
  const result = run(repo({ commits: 1 }), '--branch', 'feature')
  assert.equal(result.status, 0)
  assert.match(result.stdout, /1 ahead, 0 behind/)
})

test('a branch behind main is refused, and the count is the reason', () => {
  const result = run(repo({ commits: 1, behind: 2 }), '--branch', 'feature')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /2 commits behind main/)
})

test('a branch carrying more commits than allowed is refused', () => {
  const result = run(repo({ commits: 3 }), '--branch', 'feature', '--allow-ahead', '1')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /3 commits ahead of main/)
})

test('the allowed count is the one that passes, not the one that happens', () => {
  assert.equal(run(repo({ commits: 3 }), '--branch', 'feature', '--allow-ahead', '3').status, 0)
})

test('a base that does not resolve is a refusal, not a pass', () => {
  const result = run(repo({ commits: 1 }), '--branch', 'feature', '--base', 'origin/nope')
  assert.equal(result.status, 2)
  assert.match(result.stderr, /does not resolve/)
})

test('--json carries both counts and the commits', () => {
  const result = run(repo({ commits: 2 }), '--branch', 'feature', '--allow-ahead', '5', '--json')
  const parsed = JSON.parse(result.stdout)
  assert.equal(parsed.ahead, 2)
  assert.equal(parsed.behind, 0)
  assert.equal(parsed.commits.length, 2)
})
