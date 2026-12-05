import { describe, expect, it } from 'vitest'
import { lessonEstimates, planFromEstimates } from '../src/planner'
import { edit, makeCourse } from './authoring-fixtures'

const day = (date: string, budgetMinutes: number) => ({ date, budgetMinutes })

describe('LMS-288 estimates to plan blocks', () => {
  it('places lessons in course order with the author minutes', () => {
    const c = makeCourse()
    const p = planFromEstimates(c, [day('2026-12-03', 60), day('2026-12-04', 60)])
    expect(p.blocks.map((b) => [b.date, b.lessonSlug, b.minutes])).toEqual([
      ['2026-12-03', 'select-where', 20],
      ['2026-12-03', 'sorting', 15],
      ['2026-12-03', 'inner-join', 25],
    ])
    expect(p.blocks.every((b) => b.source === 'author')).toBe(true)
    expect(p.unplaced).toEqual([])
    expect(p.placedMinutes).toBe(60)
  })

  it('uses the content reference when the author gave no time, and says so', () => {
    const c = edit((x) => {
      delete x.modules[0]!.lessons[1]!.estMinutes
    })
    const est = lessonEstimates(c)
    const sorting = est.find((e) => e.lessonSlug === 'sorting')!
    expect(sorting.source).toBe('reference')
    expect(sorting.minutes).toBeGreaterThanOrEqual(1)
    const p = planFromEstimates(c, [day('2026-12-03', 600)])
    expect(p.referenceCount).toBe(1)
  })

  it('splits a lesson longer than a day and labels each part', () => {
    const c = makeCourse()
    const p = planFromEstimates(c, [day('d1', 30), day('d2', 30), day('d3', 30)])
    const parts = p.blocks.filter((b) => b.lessonSlug === 'inner-join')
    expect(parts.map((b) => b.minutes).reduce((a, b) => a + b, 0)).toBe(25)
    const split = planFromEstimates(c, [day('d1', 10), day('d2', 10), day('d3', 10), day('d4', 50)])
    const sel = split.blocks.filter((b) => b.lessonSlug === 'select-where')
    expect(sel).toHaveLength(2)
    expect(sel[0]!.part).toEqual({ index: 1, of: 2 })
    expect(sel[1]!.part).toEqual({ index: 2, of: 2 })
    expect(sel.reduce((n, b) => n + b.minutes, 0)).toBe(20)
  })

  it('never shortens a lesson: what does not fit is reported as unplaced', () => {
    const c = makeCourse()
    const p = planFromEstimates(c, [day('d1', 30)])
    expect(p.placedMinutes).toBe(30)
    expect(p.unplacedMinutes).toBe(30)
    expect(p.unplaced.map((u) => u.lessonSlug)).toEqual(['sorting', 'inner-join'])
    expect(p.unplaced[0]!.minutesMissing).toBe(5)
  })

  it('skips days with no budget and finished lessons', () => {
    const c = makeCourse()
    const p = planFromEstimates(c, [day('d1', 0), day('d2', -5), day('d3', 100)], {
      completed: new Set(['select-where']),
    })
    expect(p.blocks.every((b) => b.date === 'd3')).toBe(true)
    expect(p.blocks.map((b) => b.lessonSlug)).toEqual(['sorting', 'inner-join'])
    expect(p.doneSkipped).toBe(1)
  })

  it('flags an author time far from the reference but still places the author time', () => {
    const c = edit((x) => {
      x.modules[0]!.lessons[1]!.estMinutes = 240
    })
    const e = lessonEstimates(c).find((l) => l.lessonSlug === 'sorting')!
    expect(e.minutes).toBe(240)
    expect(e.farOff).toBe(true)
    const p = planFromEstimates(c, [day('d1', 1000)])
    expect(p.blocks.find((b) => b.lessonSlug === 'sorting')!.minutes).toBe(240)
    expect(p.blocks.find((b) => b.lessonSlug === 'sorting')!.farOff).toBe(true)
  })

  it('returns an empty plan for no days and for a finished course', () => {
    const c = makeCourse()
    expect(planFromEstimates(c, []).unplacedMinutes).toBe(60)
    const all = new Set(['select-where', 'sorting', 'inner-join'])
    expect(planFromEstimates(c, [day('d1', 60)], { completed: all }).blocks).toEqual([])
  })

  it('is deterministic and does not touch the course', () => {
    const c = makeCourse()
    const s = JSON.stringify(c)
    const a = planFromEstimates(c, [day('d1', 45), day('d2', 45)])
    const b = planFromEstimates(c, [day('d1', 45), day('d2', 45)])
    expect(a).toEqual(b)
    expect(JSON.stringify(c)).toBe(s)
  })
})
