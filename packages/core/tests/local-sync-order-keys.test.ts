/** Spec 26 LSYN-029 rule 2: an order-key collision moves the loser, never discards it. */
import { describe, expect, it } from 'vitest'
import {
  ORDER_KEY_SEPARATOR,
  resolveOrderKeyCollision,
  resolveOrderKeyCollisions,
} from '../src/local-sync/order-keys'

describe('one collision', () => {
  it('gives the key to the newer row and moves the older one right after it', () => {
    const result = resolveOrderKeyCollision(
      { id: 'old', orderKey: 'm', updatedAt: 100 },
      { id: 'new', orderKey: 'm', updatedAt: 200 },
    )
    expect(result.winnerId).toBe('new')
    expect(result.loserId).toBe('old')
    expect(result.loserOrderKey).toBe(`m${ORDER_KEY_SEPARATOR}old`)
    expect(result.loserOrderKey > 'm').toBe(true)
  })

  it('breaks a tie on the id, so both devices pick the same winner', () => {
    const a = resolveOrderKeyCollision(
      { id: 'b', orderKey: 'm', updatedAt: 100 },
      { id: 'a', orderKey: 'm', updatedAt: 100 },
    )
    const b = resolveOrderKeyCollision(
      { id: 'a', orderKey: 'm', updatedAt: 100 },
      { id: 'b', orderKey: 'm', updatedAt: 100 },
    )
    expect(a).toEqual(b)
    expect(a.winnerId).toBe('b')
  })

  it('refuses rows that do not actually collide', () => {
    expect(() =>
      resolveOrderKeyCollision(
        { id: 'x', orderKey: 'm', updatedAt: 1 },
        { id: 'y', orderKey: 'n', updatedAt: 2 },
      ),
    ).toThrow(/share an order key/)
  })
})

describe('a whole list', () => {
  it('moves every loser and keeps each one after the previous', () => {
    const moved = resolveOrderKeyCollisions([
      { id: 'first', orderKey: 'm', updatedAt: 300 },
      { id: 'second', orderKey: 'm', updatedAt: 200 },
      { id: 'third', orderKey: 'm', updatedAt: 100 },
      { id: 'alone', orderKey: 'n', updatedAt: 50 },
    ])
    expect([...moved.keys()].sort()).toEqual(['second', 'third'])
    expect(moved.get('second')).toBe(`m${ORDER_KEY_SEPARATOR}second`)
    expect(moved.get('third')).toBe(`m${ORDER_KEY_SEPARATOR}second${ORDER_KEY_SEPARATOR}third`)
    expect(moved.has('alone')).toBe(false)
  })

  it('is order-independent: the same set yields the same keys', () => {
    const rows = [
      { id: 'a', orderKey: 'k', updatedAt: 10 },
      { id: 'b', orderKey: 'k', updatedAt: 20 },
      { id: 'c', orderKey: 'k', updatedAt: 30 },
    ]
    const forward = resolveOrderKeyCollisions(rows)
    const backward = resolveOrderKeyCollisions([...rows].reverse())
    expect([...forward.entries()].sort()).toEqual([...backward.entries()].sort())
  })

  it('leaves a list with no collisions alone', () => {
    expect(
      resolveOrderKeyCollisions([
        { id: 'a', orderKey: 'a', updatedAt: 1 },
        { id: 'b', orderKey: 'b', updatedAt: 2 },
      ]).size,
    ).toBe(0)
  })
})
