/**
 * Exam simulator preconditions and report (spec 24/03 ARE-020, ARE-021).
 */
import { describe, expect, it } from 'vitest'
import {
  assemblePaper,
  checkAssemblyPlan,
  type PlannedSection,
  type PoolCard,
} from '../src/exam-sim'

const mk = (type: string, n: number, from: number): PoolCard[] =>
  Array.from({ length: n }, (_, i) => ({ id: from + i, type }))
const section = (id: string, count: number, ...types: string[]): PlannedSection => ({
  id,
  spec: { count, mix: types.map((type) => ({ type, weight: 1 })) },
})

describe('assembly preconditions (ARE-020)', () => {
  const pool = [...mk('choice', 10, 1), ...mk('typed', 4, 101)]

  it('names no sources', () => {
    const c = checkAssemblyPlan(pool, [section('a', 5, 'choice')], { sourceCount: 0 })
    expect(c.failures.map((f) => f.code)).toEqual(['no_sources'])
  })

  it('names a profile with no sections and a zero question section', () => {
    expect(checkAssemblyPlan(pool, [], { sourceCount: 1 }).failures[0]?.code).toBe('no_sections')
    const z = checkAssemblyPlan(pool, [section('a', 0, 'choice')], { sourceCount: 1 })
    expect(z.failures).toEqual([
      expect.objectContaining({ code: 'zero_questions', sectionId: 'a' }),
    ])
  })

  it('names the section whose mix empties the pool', () => {
    const c = checkAssemblyPlan(pool, [section('oral', 3, 'dictation')], { sourceCount: 1 })
    expect(c.failures).toEqual([
      expect.objectContaining({ code: 'mix_empties_pool', sectionId: 'oral' }),
    ])
  })

  it('refuses a small pool by default and scales when asked', () => {
    const s = [section('a', 20, 'choice', 'typed')]
    expect(checkAssemblyPlan(pool, s, { sourceCount: 1 }).failures[0]?.code).toBe('pool_too_small')
    const scaled = checkAssemblyPlan(pool, s, { sourceCount: 1, smallPool: 'scale' })
    expect(scaled.ok).toBe(true)
    expect(scaled.scaledCounts).toEqual({ a: 14 })
  })

  it('an empty pool is refused, never scaled to zero', () => {
    const c = checkAssemblyPlan([], [section('a', 5, 'choice')], {
      sourceCount: 1,
      smallPool: 'scale',
    })
    expect(c.ok).toBe(false)
  })
})

describe('assembly report (ARE-021)', () => {
  it('a clean paper says so and never repeats a card across sections', () => {
    const pool = [...mk('choice', 12, 1), ...mk('typed', 12, 101)]
    const { report, results, check } = assemblePaper(
      pool,
      [section('a', 8, 'choice'), section('b', 8, 'choice', 'typed')],
      99,
      { sourceCount: 2 },
    )
    expect(check.ok).toBe(true)
    expect(report.clean).toBe(true)
    expect(report.summary).toBe('Assembled exactly as the profile asks.')
    const all = [...(results.a?.cardIds ?? []), ...(results.b?.cardIds ?? [])]
    expect(new Set(all).size).toBe(16)
  })

  it('a scaled paper lists the shortfall for its section', () => {
    const pool = mk('choice', 6, 1)
    const { report } = assemblePaper(pool, [section('a', 10, 'choice')], 1, {
      sourceCount: 1,
      smallPool: 'scale',
    })
    expect(report.clean).toBe(false)
    expect(report.sections[0]?.deviations[0]).toBe(
      'Scaled down from 10 to 6 questions because the pool is small.',
    )
    expect(report.sections[0]?.drawn).toBe(6)
  })

  it('a failed plan returns no results and an empty report', () => {
    const { check, results, report } = assemblePaper([], [section('a', 3, 'choice')], 1, {
      sourceCount: 1,
    })
    expect(check.ok).toBe(false)
    expect(results).toEqual({})
    expect(report.sections).toEqual([])
  })
})
