import { describe, expect, it } from 'vitest'

import { SHARED_FIXTURE_USERS, fixtureLedger, sameRowCounts } from '../src/test-support/fixtures'

const AT = '2026-12-01T12:00:00.000Z'

describe('REL-1801 test data is built by each test', () => {
  it('builds records with its own ids and no shared state', () => {
    const one = fixtureLedger()
    const two = fixtureLedger()
    const a = one.create('deck', { title: 'Biology' }, AT)
    const b = two.create('deck', { title: 'Biology' }, AT)
    expect(a.id).toBe('deck-1')
    expect(b.id).toBe('deck-1')
    expect(one.counts()).toEqual({ deck: 1 })
    expect(two.open()).toHaveLength(1)
  })

  it('fails the teardown check when a record is left behind', () => {
    const ledger = fixtureLedger()
    const card = ledger.create('card', { front: 'q' }, AT)
    expect(ledger.leaks()).toHaveLength(1)
    expect(ledger.remove(card.id)).toBe(true)
    expect(ledger.leaks()).toHaveLength(0)
  })

  it('refuses a fixture that reads the clock instead of taking the time', () => {
    const ledger = fixtureLedger()
    expect(() => ledger.create('card', { front: 'q' }, 'yesterday')).toThrow()
  })

  it('compares two runs by row counts', () => {
    const first = fixtureLedger()
    const second = fixtureLedger()
    for (const ledger of [first, second]) {
      ledger.create('deck', { title: 'a' }, AT)
      ledger.create('card', { front: 'b' }, AT)
    }
    expect(sameRowCounts(first.counts(), second.counts())).toBe(true)
    second.create('card', { front: 'leak' }, AT)
    expect(sameRowCounts(first.counts(), second.counts())).toBe(false)
  })

  it('treats an absent kind as zero rather than a mismatch of undefined', () => {
    expect(sameRowCounts({ deck: 1 }, { deck: 1, card: 0 })).toBe(true)
  })

  it('states when a fixture is shared', () => {
    expect(SHARED_FIXTURE_USERS).toBe(3)
  })
})
