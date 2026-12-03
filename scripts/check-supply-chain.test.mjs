import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  duplicateMajors,
  licenceFindings,
  licenceVerdict,
  lockChangeWidth,
  lockDrift,
  unfrozenInstalls,
  unpinnedActions,
} from './check-supply-chain.mjs'

test('unfrozenInstalls flags install without npm ci and ignores comments', () => {
  const text = [
    'run: npm ci --no-audit',
    'run: npm install left-pad',
    '# npm install in a comment',
    'run: pnpm install',
  ].join('\n')
  assert.deepEqual(
    unfrozenInstalls(text).map((h) => h.line),
    [2, 4],
  )
})

test('lockDrift names a range that differs and a name only in the lockfile', () => {
  const lock = { packages: { '': { dependencies: { a: '^1.0.0', old: '^1.0.0' } } } }
  const drift = lockDrift(lock, '', { dependencies: { a: '^2.0.0', b: '^1.0.0' } })
  assert.equal(drift.length, 3)
  assert.match(drift[0], /dependencies\.a is \^2\.0\.0/)
  assert.ok(drift.some((d) => /b is \^1\.0\.0 in the manifest, missing/.test(d)))
  assert.ok(drift.some((d) => /old is in the lockfile only/.test(d)))
  assert.deepEqual(lockDrift({ packages: {} }, 'apps/x', {}), ['apps/x: not in the lockfile'])
})

test('duplicateMajors reports a library at two majors, not two minors', () => {
  const lock = {
    packages: {
      'node_modules/a': { version: '1.2.0' },
      'node_modules/x/node_modules/a': { version: '2.0.0' },
      'node_modules/b': { version: '1.0.0' },
      'node_modules/y/node_modules/b': { version: '1.4.0' },
    },
  }
  assert.deepEqual(duplicateMajors(lock), [{ name: 'a', majors: ['1', '2'] }])
})

test('lockChangeWidth counts changed, added and removed packages', () => {
  const a = { packages: { x: { version: '1' }, y: { version: '1' } } }
  const b = { packages: { x: { version: '2' }, z: { version: '1' } } }
  assert.equal(lockChangeWidth(a, b), 3)
})

test('unpinnedActions wants a 40 character SHA and skips local actions', () => {
  const sha = 'a'.repeat(40)
  const text = [
    `- uses: actions/checkout@${sha} # v7`,
    '- uses: actions/setup-node@v7',
    '- uses: ./local',
  ].join('\n')
  assert.deepEqual(unpinnedActions(text), [{ line: 2, ref: 'actions/setup-node@v7' }])
})

test('licenceVerdict accepts OR when one side is allowed and AND only when all are', () => {
  const allow = ['MIT', 'Apache-2.0']
  assert.deepEqual(licenceVerdict('(MIT OR GPL-3.0)', allow), { ok: true, used: 'MIT' })
  assert.equal(licenceVerdict('MIT AND GPL-3.0', allow).ok, false)
  assert.equal(licenceVerdict('Apache-2.0 AND MIT', allow).ok, true)
})

test('licenceFindings refuses no licence and unlisted licences, honours dated exceptions', () => {
  const policy = {
    allow: ['MIT'],
    exceptions: [{ match: '@img/sharp-', reason: 'binary', review: '2027-01-01' }],
  }
  const lock = {
    packages: {
      '': {},
      'node_modules/ok': { license: 'MIT' },
      'node_modules/none': {},
      'node_modules/bad': { license: 'GPL-3.0' },
      'node_modules/@img/sharp-x': { license: 'LGPL-3.0-or-later' },
      'node_modules/link': { link: true },
    },
  }
  const found = licenceFindings(lock, policy, '2026-12-01')
  assert.deepEqual(found.map((f) => f.name).sort(), ['bad', 'none'])
  const expired = licenceFindings(lock, policy, '2027-02-01')
  assert.ok(expired.some((f) => f.name === '@img/sharp-x' && /has passed/.test(f.problem)))
})
