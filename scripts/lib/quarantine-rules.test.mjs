/**
 * Quarantine rules (spec 22/12 REL-1403, REL-1404). Each rule has a fixture.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { checkEntry, daysBetween, isPersonOwner, readyToLeave } from './quarantine-rules.mjs'

const TODAY = '2026-12-01'
const ok = {
  file: 'packages/core/tests/a.test.ts',
  owner: 'Dana',
  reason: 'Timing sensitive on the shared runner',
  added: '2026-11-20',
  deadline: '2026-12-15',
}
const ctx = (over = {}) => ({
  today: TODAY,
  fileExists: () => true,
  gateRequired: new Set(),
  ...over,
})
const rules = (entry, c) => checkEntry(entry, c).map((v) => v.rule)

describe('daysBetween', () => {
  it('counts whole days across a month boundary', () => {
    assert.equal(daysBetween('2026-11-20', '2026-12-01'), 11)
    assert.equal(daysBetween('2026-12-01', '2026-11-20'), -11)
  })
})

describe('isPersonOwner (REL-1404 rule 3)', () => {
  it('accepts a person and refuses a team, group or empty name', () => {
    assert.equal(isPersonOwner('Dana'), true)
    assert.equal(isPersonOwner('Platform team'), false)
    assert.equal(isPersonOwner('the QA group'), false)
    assert.equal(isPersonOwner('D'), false)
    assert.equal(isPersonOwner(undefined), false)
  })
})

describe('checkEntry (REL-1403)', () => {
  it('accepts a complete entry inside the 30 day window', () => {
    assert.deepEqual(checkEntry(ok, ctx()), [])
  })

  it('refuses a quarantine longer than 30 days (REL-1403 rule 1)', () => {
    const entry = { ...ok, added: '2026-11-01', deadline: '2026-12-15' }
    assert.deepEqual(rules(entry, ctx()), ['REL-1403.1'])
  })

  it('reports an overdue quarantine with the days overdue (REL-1404 rule 2)', () => {
    const entry = { ...ok, added: '2026-10-01', deadline: '2026-11-20' }
    const found = checkEntry(entry, ctx())
    assert.equal(found[0].rule, 'REL-1403.4')
    assert.match(found[0].reason, /11 day\(s\) overdue/)
  })

  it('refuses a team as owner (REL-1404 rule 3)', () => {
    assert.deepEqual(rules({ ...ok, owner: 'Platform team' }, ctx()), ['REL-1404.3'])
  })

  it('refuses a gate-required test by name (REL-1403 rule 8)', () => {
    const found = checkEntry(ok, ctx({ gateRequired: new Set([ok.file]) }))
    assert.equal(found[0].rule, 'REL-1403.8')
    assert.match(found[0].reason, /gate-required/)
  })

  it('flags a test quarantined twice for a rewrite (REL-1403 rule 5)', () => {
    assert.deepEqual(rules({ ...ok, quarantine_count: 2 }, ctx()), [])
    assert.deepEqual(rules({ ...ok, quarantine_count: 3 }, ctx()), ['REL-1403.5'])
  })
})

describe('readyToLeave (REL-1403 rule 3)', () => {
  it('is ready only after ten passes in a row', () => {
    assert.equal(readyToLeave(Array(9).fill('pass')), false)
    assert.equal(readyToLeave(Array(10).fill('pass')), true)
    assert.equal(readyToLeave(['pass', 'fail', ...Array(10).fill('pass')]), true)
    assert.equal(readyToLeave([...Array(10).fill('pass'), 'fail']), false)
  })
})
