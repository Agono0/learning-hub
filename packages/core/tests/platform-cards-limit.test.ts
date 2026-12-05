/**
 * PLAT-1033 — cards list limit. The cap is 500, a negative value cannot widen the query, and a
 * non-numeric value falls back to the default.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  CARDS_DEFAULT_LIMIT,
  CARDS_MAX_LIMIT,
  cardsLimit,
  passesRawLimit,
} from '../src/platform-cards-limit'

const route = readFileSync(
  new URL('../../../apps/web/src/server/handlers/cards/route.ts', import.meta.url),
  'utf8',
)
const shippedTest = readFileSync(
  new URL('../../../apps/web/tests/cards-limit.test.ts', import.meta.url),
  'utf8',
)

describe('the constants are the shipped ones', () => {
  it('cap matches the handler clamp', () => {
    const cap = /Math\.min\(Math\.floor\(rawLimit\), (\d+)\)/.exec(route)?.[1]
    expect(Number(cap)).toBe(CARDS_MAX_LIMIT)
  })

  it('default matches the handler fallback', () => {
    const fallback = /url\.searchParams\.get\('limit'\) \?\? (\d+)\)/.exec(route)?.[1]
    expect(Number(fallback)).toBe(CARDS_DEFAULT_LIMIT)
  })

  it('the shipped test states the same cap', () => {
    expect(shippedTest).toContain(`count('?limit=5000')).toBe(${CARDS_MAX_LIMIT})`)
  })
})

describe('clamping and fallbacks (rules 1-3)', () => {
  it('honours a valid limit and floors fractions', () => {
    expect(cardsLimit('7')).toBe(7)
    expect(cardsLimit('7.9')).toBe(7)
    expect(cardsLimit('0')).toBe(0)
  })

  it('clamps above the cap', () => {
    expect(cardsLimit('5000')).toBe(CARDS_MAX_LIMIT)
    expect(cardsLimit(String(CARDS_MAX_LIMIT))).toBe(CARDS_MAX_LIMIT)
  })

  it('never lets a negative or non-numeric value widen the query', () => {
    for (const raw of ['-1', 'abc', 'Infinity', 'NaN', '']) {
      expect(cardsLimit(raw)).toBe(CARDS_DEFAULT_LIMIT)
    }
    expect(cardsLimit(null)).toBe(CARDS_DEFAULT_LIMIT)
    expect(cardsLimit(undefined)).toBe(CARDS_DEFAULT_LIMIT)
  })

  it('never binds a raw value', () => {
    expect(passesRawLimit()).toBe(false)
  })
})
