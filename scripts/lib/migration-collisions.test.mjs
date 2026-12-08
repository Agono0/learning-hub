import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collisionVerdict, localCollisions } from './migration-collisions.mjs'

const scripts = dirname(dirname(fileURLToPath(import.meta.url)))

const claim = (pr, draft) => ({ pr, draft, file: `${pr}.ts` })

test('the whole queue does not fail for a number two drafts claim', () => {
  // A draft cannot merge, so nothing can land from it. It is printed, not failed: making main red
  // for another lane's draft is the inherited-red problem the base verdict exists to avoid.
  const claims = new Map([
    [721, [claim(3728, true), claim(3716, true)]],
    [718, [claim(4000, false)]],
  ])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [], draftOnly: [721] })
})

test('the whole queue fails once one claimant could merge', () => {
  const claims = new Map([[721, [claim(3728, true), claim(3716, false)]]])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [721], draftOnly: [] })
})

test('one pull request fails for its own number whatever its draft state', () => {
  // The lane asks before review, so the draft rule must not hide it from the PR that would collide.
  const claims = new Map([
    [721, [claim(3728, true), claim(3716, true)]],
    [725, [claim(3959, true), claim(3750, true)]],
  ])
  assert.deepEqual(collisionVerdict(claims, '3959'), { failing: [725], draftOnly: [] })
})

test('one pull request with no collision fails nothing', () => {
  const claims = new Map([[721, [claim(3728, true), claim(3716, true)]]])
  assert.deepEqual(collisionVerdict(claims, '4107'), { failing: [], draftOnly: [] })
})

test('a number one pull request claims alone is not a collision', () => {
  // The map holds every claim, including the numbers only one PR has; those are the normal case.
  const claims = new Map([
    [719, [claim(4001, false)]],
    [720, [claim(4002, true)]],
  ])
  assert.deepEqual(collisionVerdict(claims, null), { failing: [], draftOnly: [] })
  assert.deepEqual(collisionVerdict(claims, '4001'), { failing: [], draftOnly: [] })
})

test('without a token the run says which half it compared', () => {
  // Off CI nobody has a token, and the queue cannot be read without one. This used to print
  // "skipped" and exit 0, the code a compared-and-clean queue exits, so a local run reported no
  // collisions about a queue it never read (#5213). It now compares the one thing a checkout can
  // answer - this tree against origin/main - and prints that the queue was left out.
  const env = { ...process.env }
  delete env.GITHUB_TOKEN
  delete env.CI
  const run = spawnSync(process.execPath, [join(scripts, 'check-migration-collisions.mjs')], {
    env,
    encoding: 'utf8',
  })
  assert.match(run.stdout, /^compared: origin\/main only, open PRs not compared \(no token\)$/m)
  assert.doesNotMatch(run.stdout, /open PRs, \d+ migrations added/)
  assert.match(
    run.stdout,
    /(no collision with origin\/main|\d+ number\(s\) collide with origin\/main)/,
  )
  // 0 means both halves compared and nothing collided. Without a token the queue half did not run,
  // so a clean tree still exits non-zero and says why: the exit code is the one thing a door reads,
  // and half a check must not look like the whole one.
  const hasMain =
    spawnSync('git', ['-C', scripts, 'rev-parse', '--verify', '--quiet', 'origin/main'], {
      encoding: 'utf8',
    }).status === 0
  if (hasMain) {
    assert.ok(run.status === 1 || run.status === 2, run.stdout + run.stderr)
    assert.match(run.stderr, /CANNOT RUN: the open pull requests were not compared/)
  } else {
    assert.equal(run.status, 2, run.stdout + run.stderr)
    assert.match(run.stderr, /origin\/main could not be read/)
  }
})

test('a local number main already carries under another name is a collision', () => {
  // The rebase that kept its old number: main has 721-a.ts, the tree adds 721-b.ts. Nothing in the
  // queue is needed to see it, which is why the half without a token can still answer this.
  const local = new Map([
    [721, ['721-b.ts']],
    [722, ['722-c.ts']],
  ])
  const main = new Map([[721, '721-a.ts']])
  assert.deepEqual(localCollisions({ local, main }), [
    { id: 721, local: ['721-b.ts'], main: '721-a.ts' },
  ])
})

test('one number claimed twice inside the tree is a collision', () => {
  const local = new Map([[721, ['721-a.ts', '721-b.ts']]])
  assert.deepEqual(localCollisions({ local, main: new Map() }), [
    { id: 721, local: ['721-a.ts', '721-b.ts'], main: null },
  ])
})

test('a file that is main’s own migration is not a collision', () => {
  // Every checkout carries main's migrations; the local half would report all of them if a name
  // match did not clear it.
  const local = new Map([
    [721, ['721-a.ts']],
    [723, ['723-d.ts']],
  ])
  const main = new Map([
    [721, '721-a.ts'],
    [722, '722-c.ts'],
  ])
  assert.deepEqual(localCollisions({ local, main }), [])
})
