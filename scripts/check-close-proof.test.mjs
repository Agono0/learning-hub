import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The six closes that motivated #5454, audited offline.
 *
 * These are the comment bodies that closed the issues on 6 December 2026 while the work sat on
 * branches that were never merged, plus #2370's second close at 23:42Z. The point of the test is
 * that the verdict is reachable without the GitHub API: the claims go in as data and the answer
 * comes from the local objects, so the gate's logic stays testable after the six issues are fixed.
 */

const CLAIMS = [
  {
    number: 2370,
    expect: 'commit-does-not-name-issue',
    body: 'Landed in `f6f6c82ae`. The fix is at `apps/web/app/resurface/page.tsx:143`: strength prints only when the row records a review, otherwise null',
  },
  {
    number: 2815,
    expect: 'not-on-main',
    body: 'The fix is on branch fix/card-schedule-refusal-copy, commit 6ef01e6e7. It is not merged to main, so this issue stays open. PR #3152 was closed without merging.',
  },
  {
    number: 2813,
    expect: 'not-on-main',
    body: 'The fix is on branch fix/ingest-studio-keys, commit 72ee3c6b7. It is not merged to main, so this issue stays open.',
  },
  {
    number: 2796,
    expect: 'not-on-main',
    body: 'The fix is on branch fix/cards-pager-size, commit 5edec3e7f. It is not merged to main, so this issue stays open.',
  },
  {
    number: 2794,
    expect: 'not-on-main',
    body: 'The fix is on branch fix/account-current-values-r2, commit 30f188fd1. It is not merged to main, so this issue stays open.',
  },
  {
    number: 3344,
    expect: 'commit-does-not-name-issue',
    body: 'Landed in `b3ad4e66e`, which is on main. The gate now names the registration.',
  },
]

function resolvable(sha) {
  try {
    execFileSync('git', ['cat-file', '-e', `${sha}^{commit}`], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

test('the six closes that motivated the gate are all refused, offline', (t) => {
  // Every claim rests on a commit, so every claim needs its commit in this clone. A shallow or
  // partial clone cannot answer, and skipping is honest where guessing is not. This guard used to
  // name only the two claims that expect the commit to BE on main; the four that expect it to be
  // missing from main need their commits just as much, because `shasIn` keeps only ids git can
  // resolve and an absent object reads as "the comment names no commit" instead of "not on main".
  for (const sha of [
    'f6f6c82ae',
    'b3ad4e66e',
    '6ef01e6e7',
    '72ee3c6b7',
    '5edec3e7f',
    '30f188fd1',
  ]) {
    if (!resolvable(sha)) {
      t.skip(`commit ${sha} is not in this clone`)
      return
    }
  }

  const dir = mkdtempSync(join(tmpdir(), 'close-proof-'))
  const fixture = join(dir, 'claims.json')
  writeFileSync(fixture, JSON.stringify(CLAIMS.map(({ number, body }) => ({ number, body }))))

  let out = ''
  let code = 0
  try {
    out = execFileSync('node', ['scripts/check-close-proof.mjs', '--from', fixture], {
      encoding: 'utf8',
    })
  } catch (error) {
    out = String(error.stdout ?? '')
    code = error.status ?? 1
  }

  assert.equal(code, 1, 'a run over six unproved closes exits 1')
  for (const claim of CLAIMS) {
    const line = out.split('\n').find((l) => l.startsWith(`#${claim.number}`))
    assert.ok(line, `#${claim.number} appears in the table`)
    assert.match(line, new RegExp(claim.expect), `#${claim.number} is ${claim.expect}`)
  }
  assert.match(out, /0 proved, 6 not proved/)
})

test('a close that names no commit is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'close-proof-'))
  const fixture = join(dir, 'claims.json')
  writeFileSync(fixture, JSON.stringify([{ number: 9999, body: 'Done, thanks.' }]))

  let out = ''
  let code = 0
  try {
    out = execFileSync('node', ['scripts/check-close-proof.mjs', '--from', fixture], {
      encoding: 'utf8',
    })
  } catch (error) {
    out = String(error.stdout ?? '')
    code = error.status ?? 1
  }
  assert.equal(code, 1)
  assert.match(out, /#9999\s+no-commit-named/)
})

test('an allowlisted close passes, and only for the commit the row names', (t) => {
  // #6650's landing commit did not name the issue, which is why scripts/close-proof-allow.json has a
  // row for it. The row is an exception with a reason, so it has to be worth exactly the close it
  // explains: a claim citing another commit on main is refused even though the issue is allowlisted.
  for (const sha of ['abaa0fb80', '6f136aa3e']) {
    if (!resolvable(sha)) {
      t.skip(`commit ${sha} is not in this clone`)
      return
    }
  }
  const dir = mkdtempSync(join(tmpdir(), 'close-proof-'))
  const claim = join(dir, 'claim.json')
  writeFileSync(
    claim,
    JSON.stringify([
      { number: 6650, body: 'Landed in `abaa0fb80`: a row keeps every width it was shot at.' },
    ]),
  )
  const run = (allow) => {
    try {
      return {
        code: 0,
        out: execFileSync('node', ['scripts/check-close-proof.mjs', '--from', claim], {
          encoding: 'utf8',
          env: { ...process.env, CLOSE_PROOF_ALLOW: allow },
        }),
      }
    } catch (error) {
      return { code: error.status ?? 1, out: String(error.stdout ?? '') }
    }
  }

  const shipped = fileURLToPath(new URL('./close-proof-allow.json', import.meta.url))
  const accepted = run(shipped)
  assert.equal(accepted.code, 0, 'the shipped row excuses the close it names')
  assert.match(accepted.out, /#6650\s+ok-allowlisted/)

  const other = join(dir, 'allow.json')
  writeFileSync(
    other,
    JSON.stringify({ allow: [{ issue: 6650, commit: '6f136aa3e', reason: 'a different commit' }] }),
  )
  const refused = run(other)
  assert.equal(refused.code, 1, 'a row naming another commit excuses nothing')
  assert.match(refused.out, /#6650\s+commit-does-not-name-issue/)
})
