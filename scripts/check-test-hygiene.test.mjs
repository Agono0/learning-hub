/**
 * Tests for the test hygiene check (spec 22/12 REL-1403, 22/16 REL-1804).
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { checkHygiene, checkQuarantine, testFiles } from './check-test-hygiene.mjs'

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'test-hygiene-'))
  for (const [path, text] of Object.entries(files)) {
    const full = join(root, path)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, text)
  }
  return root
}

const TODAY = '2026-12-01'

describe('testFiles', () => {
  it('finds test and spec files and ignores everything else', () => {
    const root = tree({
      'packages/core/tests/a.test.ts': '',
      'apps/web/tests/b.spec.tsx': '',
      'packages/core/src/a.ts': '',
      'node_modules/x/tests/c.test.ts': '',
    })
    assert.deepEqual(testFiles(root).sort(), [
      'apps/web/tests/b.spec.tsx',
      'packages/core/tests/a.test.ts',
    ])
  })
})

describe('checkQuarantine (REL-1403)', () => {
  it('accepts a complete, live entry', () => {
    const root = tree({
      'packages/core/tests/a.test.ts': '',
      'tests/quarantine.json': JSON.stringify({
        quarantined: [
          {
            file: 'packages/core/tests/a.test.ts',
            test: 'flakes on CI',
            owner: 'ag',
            reason: 'Timing sensitive on the shared runner',
            deadline: '2027-01-15',
          },
        ],
      }),
    })
    assert.deepEqual(checkQuarantine(root, TODAY).violations, [])
  })

  it('fails an entry with no owner, no reason or no deadline', () => {
    const root = tree({
      'packages/core/tests/a.test.ts': '',
      'tests/quarantine.json': JSON.stringify({
        quarantined: [{ file: 'packages/core/tests/a.test.ts' }],
      }),
    })
    const reasons = checkQuarantine(root, TODAY).violations.map((v) => v.reason)
    assert.equal(reasons.length, 3)
    assert.ok(reasons.some((r) => /no owner/.test(r)))
    assert.ok(reasons.some((r) => /no reason/.test(r)))
    assert.ok(reasons.some((r) => /no YYYY-MM-DD deadline/.test(r)))
  })

  it('fails an entry past its deadline and one whose file is gone', () => {
    const root = tree({
      'tests/quarantine.json': JSON.stringify({
        quarantined: [
          {
            file: 'packages/core/tests/gone.test.ts',
            owner: 'ag',
            reason: 'A flaky test nobody fixed',
            deadline: '2026-11-01',
          },
        ],
      }),
    })
    const reasons = checkQuarantine(root, TODAY).violations.map((v) => v.reason)
    assert.ok(reasons.some((r) => /does not exist/.test(r)))
  })

  it('fails a quarantine file that is not JSON', () => {
    const root = tree({ 'tests/quarantine.json': '{oops' })
    assert.match(checkQuarantine(root, TODAY).violations[0].reason, /not valid JSON/)
  })
})

describe('checkHygiene (REL-1804)', () => {
  it('passes a suite with no real addresses and no quarantine', () => {
    const root = tree({ 'packages/core/tests/a.test.ts': "it('adds', () => expect(1).toBe(1))\n" })
    const result = checkHygiene(root, { today: TODAY })
    assert.deepEqual(result.violations, [])
    assert.equal(result.files, 1)
  })

  it('fails a fixture that carries a real mail provider address', () => {
    const root = tree({
      'packages/core/tests/a.test.ts': "const user = { email: 'someone@gmail.com' }\n",
    })
    const result = checkHygiene(root, { today: TODAY })
    assert.equal(result.violations.length, 1)
    assert.match(result.violations[0].reason, /real mail provider/)
  })

  it('reports clock and randomness use without failing the run', () => {
    const root = tree({
      'packages/core/tests/a.test.ts': 'const now = Date.now()\nconst r = Math.random()\n',
    })
    const result = checkHygiene(root, { today: TODAY })
    assert.deepEqual(result.violations, [])
    assert.equal(result.drift[0].hits, 2)
  })
})
