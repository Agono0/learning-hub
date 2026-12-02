import { describe, expect, it } from 'vitest'
import {
  alignCourse,
  applyHandOverrides,
  computedLevelOf,
  effectiveAlignment,
  emptyHandOverrides,
  handLevelChoices,
  HAND_NOTE_MAX,
  parseHandOverrides,
  validateHandOverrides,
} from '../src/curriculum/authoring'
import { edit, makeCourse } from './authoring-fixtures'

const Q1 = 'modules[0].lessons[0].exercises[0]'

describe('hand overrides: empty and parse', () => {
  it('an empty override leaves the computed matrix as it is', () => {
    const c = makeCourse()
    const { matrix, computed, report } = effectiveAlignment(c, emptyHandOverrides())
    expect(report.issues).toEqual([])
    expect(matrix.changed).toEqual({ matches: 0, levels: 0, outcomes: 0 })
    expect(matrix.rows.map((r) => r.matchedCount)).toEqual(computed.rows.map((r) => r.matchedCount))
    expect(matrix.rows.every((r) => r.levelSource === 'computed')).toBe(true)
  })

  it('parses a stored document and drops what is not the right shape', () => {
    const o = parseHandOverrides({
      matches: { [Q1]: { matched: false, note: 'off topic' }, bad: { matched: 'yes' } },
      levels: { sorting: { level: 'analyze' }, x: 5 },
      outcomes: { 'An outcome': { lessons: ['sorting', 7] } },
      extra: 1,
    })
    expect(o.matches).toEqual({ [Q1]: { matched: false, note: 'off topic' } })
    expect(o.levels).toEqual({ sorting: { level: 'analyze' } })
    expect(o.outcomes['An outcome']!.lessons).toEqual(['sorting'])
    expect(parseHandOverrides(null)).toEqual(emptyHandOverrides())
    expect(parseHandOverrides([1, 2])).toEqual(emptyHandOverrides())
    expect(parseHandOverrides('x')).toEqual(emptyHandOverrides())
  })
})

describe('LMS-295 hand match on an exercise', () => {
  it('forces a match and keeps the computed value beside it', () => {
    const c = edit((x) => {
      const q = x.modules[0]!.lessons[0]!.exercises[1]!
      q.prompt = 'What is two plus two?'
      ;(q as { answers: string[] }).answers = ['4']
      q.explanation = 'Arithmetic.'
    })
    const computed = alignCourse(c)
    const q2 = 'modules[0].lessons[0].exercises[1]'
    const cell = computed.rows[0]!.cells[1]!
    expect(cell.matched).toBe(false) // the exercise shares no term with the objective
    const o = emptyHandOverrides()
    o.matches[q2] = { matched: true, note: 'practises the same skill in other words' }
    const { matrix, report } = effectiveAlignment(c, o)
    const eff = matrix.rows[0]!.cells[1]!
    expect(eff.matched).toBe(true)
    expect(eff.computedMatched).toBe(false)
    expect(eff.source).toBe('hand')
    expect(eff.note).toContain('other words')
    expect(matrix.rows[0]!.matchedCount).toBe(computed.rows[0]!.matchedCount + 1)
    expect(matrix.changed.matches).toBe(1)
    expect(report.issues).toEqual([])
  })

  it('can force "does not match" and lowers the matched count', () => {
    const c = makeCourse()
    const computed = alignCourse(c)
    const first = computed.rows[0]!.cells.find((x) => x.matched)!
    const o = emptyHandOverrides()
    o.matches[first.exercisePath] = { matched: false }
    const { matrix } = effectiveAlignment(c, o)
    expect(matrix.rows[0]!.matchedCount).toBe(computed.rows[0]!.matchedCount - 1)
  })

  it('reports a stale path and ignores it', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.matches['modules[9].lessons[0].exercises[0]'] = { matched: true }
    const { matrix, report } = effectiveAlignment(c, o)
    expect(report.issues[0]).toMatchObject({ kind: 'stale-exercise', ignored: true })
    expect(report.usable.matches).toEqual({})
    expect(matrix.changed.matches).toBe(0)
  })

  it('reports a redundant override but still applies it', () => {
    const c = makeCourse()
    const cell = alignCourse(c).rows[0]!.cells[0]!
    const o = emptyHandOverrides()
    o.matches[cell.exercisePath] = { matched: cell.matched }
    const { report, matrix } = effectiveAlignment(c, o)
    expect(report.issues.map((i) => i.kind)).toEqual(['redundant'])
    expect(report.issues[0]!.ignored).toBe(false)
    expect(matrix.rows[0]!.cells[0]!.source).toBe('hand')
    expect(matrix.changed.matches).toBe(0)
  })

  it('cuts a note over the limit and says so', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.matches[Q1] = { matched: false, note: 'x'.repeat(HAND_NOTE_MAX + 20) }
    const { report } = effectiveAlignment(c, o)
    expect(report.usable.matches[Q1]!.note).toHaveLength(HAND_NOTE_MAX)
    expect(report.issues.some((i) => i.kind === 'note-too-long')).toBe(true)
  })

  it('moves the reaching count when a hand match is added to a lesson that had none', () => {
    const c = edit((x) => {
      x.modules[0]!.lessons[1]!.objective = 'Design a schema for sorted reports'
    })
    const o = emptyHandOverrides()
    o.matches['modules[0].lessons[1].exercises[0]'] = { matched: true }
    const { matrix } = effectiveAlignment(c, o)
    const row = matrix.rows[1]!
    expect(row.matchedCount).toBeGreaterThanOrEqual(1)
    expect(row.reachingCount).toBeLessThanOrEqual(row.matchedCount)
  })
})

describe('LMS-297 hand Bloom level', () => {
  it('overrides the verb reading and keeps both', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.levels['sorting'] = { level: 'analyze', note: 'the task is really diagnosing slow sorts' }
    const { matrix, computed } = effectiveAlignment(c, o)
    const row = matrix.rows.find((r) => r.lessonSlug === 'sorting')!
    expect(row.computedLevel).toBe('apply')
    expect(row.level).toBe('analyze')
    expect(row.levelSource).toBe('hand')
    expect(row.levelNote).toContain('diagnosing')
    expect(matrix.levelCounts.apply).toBe(computed.levelCounts.apply - 1)
    expect(matrix.levelCounts.analyze).toBe(computed.levelCounts.analyze + 1)
    expect(matrix.changed.levels).toBe(1)
  })

  it('gives an unreadable verb a level by hand', () => {
    const c = edit((x) => {
      x.modules[0]!.lessons[1]!.objective = 'Sorting, in practice'
    })
    expect(computedLevelOf('Sorting, in practice')).toBeNull()
    const o = emptyHandOverrides()
    o.levels['sorting'] = { level: 'apply' }
    const { matrix, computed } = effectiveAlignment(c, o)
    expect(computed.levelCounts.unknown).toBe(1)
    expect(matrix.levelCounts.unknown).toBe(0)
  })

  it('refuses a level that is not a Bloom level and a lesson that is gone', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.levels['sorting'] = { level: 'master' as never }
    o.levels['gone'] = { level: 'apply' }
    const { report, matrix } = effectiveAlignment(c, o)
    expect(report.issues.map((i) => i.kind).sort()).toEqual(['stale-lesson', 'unknown-level'])
    expect(report.issues.every((i) => i.ignored)).toBe(true)
    expect(matrix.changed.levels).toBe(0)
    expect(matrix.rows.every((r) => r.levelSource === 'computed')).toBe(true)
  })

  it('a higher hand level can drop the reaching count', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.levels['sorting'] = { level: 'create' }
    const { matrix, computed } = effectiveAlignment(c, o)
    const before = computed.rows.find((r) => r.lessonSlug === 'sorting')!
    const after = matrix.rows.find((r) => r.lessonSlug === 'sorting')!
    expect(before.reachingCount).toBeGreaterThanOrEqual(after.reachingCount)
    expect(after.reachingCount).toBe(0) // true/false tops out at remember
  })

  it('offers six choices lowest first', () => {
    expect(handLevelChoices().map((c) => c.rank)).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('LMS-300 hand outcome links', () => {
  it('links an outcome the computed reading calls uncovered', () => {
    const c = makeCourse()
    const out = 'Design a normalized schema for orders'
    const computed = alignCourse(c)
    expect(computed.outcomes.find((x) => x.outcome === out)!.covered).toBe(false)
    const o = emptyHandOverrides()
    o.outcomes[out] = { lessons: ['inner-join'], note: 'joins lead into schema work' }
    const { matrix, report } = effectiveAlignment(c, o)
    const eff = matrix.outcomes.find((x) => x.outcome === out)!
    expect(eff.covered).toBe(true)
    expect(eff.computedCovered).toBe(false)
    expect(eff.source).toBe('hand')
    expect(eff.lessons).toEqual([{ slug: 'inner-join', score: null, shared: [], source: 'hand' }])
    expect(matrix.changed.outcomes).toBe(1)
    expect(report.issues).toEqual([])
  })

  it('an empty list says no lesson covers it', () => {
    const c = makeCourse()
    const out = 'Write SELECT queries that filter rows'
    const o = emptyHandOverrides()
    o.outcomes[out] = { lessons: [] }
    const { matrix } = effectiveAlignment(c, o)
    expect(matrix.outcomes.find((x) => x.outcome === out)!.covered).toBe(false)
    expect(matrix.outcomes.find((x) => x.outcome === out)!.computedCovered).toBe(true)
  })

  it('keeps the score of a lesson the computed reading also found', () => {
    const c = makeCourse()
    const out = 'Write SELECT queries that filter rows'
    const computed = alignCourse(c).outcomes.find((x) => x.outcome === out)!
    const slug = computed.lessons[0]!.slug
    const o = emptyHandOverrides()
    o.outcomes[out] = { lessons: [slug] }
    const eff = effectiveAlignment(c, o).matrix.outcomes.find((x) => x.outcome === out)!
    expect(eff.lessons[0]!.score).toBe(computed.lessons[0]!.score)
  })

  it('follows the outcome text, not its position', () => {
    const c = makeCourse()
    const out = 'Design a normalized schema for orders'
    const o = emptyHandOverrides()
    o.outcomes[out] = { lessons: ['sorting'] }
    const reordered = edit((x) => {
      x.outcomes.reverse()
    }, c)
    const eff = effectiveAlignment(reordered, o).matrix.outcomes.find((x) => x.outcome === out)!
    expect(eff.lessons.map((l) => l.slug)).toEqual(['sorting'])
  })

  it('drops a link to a missing lesson and flags a stale outcome', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    o.outcomes['Design a normalized schema for orders'] = {
      lessons: ['sorting', 'ghost', 'sorting'],
    }
    o.outcomes['An outcome that was reworded'] = { lessons: ['sorting'] }
    const { report, matrix } = effectiveAlignment(c, o)
    expect(report.issues.map((i) => i.kind).sort()).toEqual([
      'stale-outcome',
      'unknown-linked-lesson',
    ])
    expect(report.usable.outcomes['Design a normalized schema for orders']!.lessons).toEqual([
      'sorting',
    ])
    expect(
      matrix.outcomes.find((x) => x.outcome === 'Design a normalized schema for orders')!.lessons,
    ).toHaveLength(1)
  })

  it('flags an override that equals the computed list as redundant', () => {
    const c = makeCourse()
    const out = 'Write SELECT queries that filter rows'
    const computed = alignCourse(c).outcomes.find((x) => x.outcome === out)!
    const o = emptyHandOverrides()
    o.outcomes[out] = { lessons: computed.lessons.map((l) => l.slug) }
    const { report, matrix } = effectiveAlignment(c, o)
    expect(report.issues.map((i) => i.kind)).toEqual(['redundant'])
    expect(matrix.changed.outcomes).toBe(0)
  })
})

describe('caps and safety', () => {
  it('uses only the first 500 entries of a list and says so', () => {
    const c = makeCourse()
    const o = emptyHandOverrides()
    for (let i = 0; i < 510; i++)
      o.matches[`modules[0].lessons[0].exercises[${i + 50}]`] = { matched: true }
    const r = validateHandOverrides(c, o)
    expect(r.issues.some((i) => i.kind === 'too-many')).toBe(true)
  })

  it('applying overrides does not mutate the course or the computed matrix', () => {
    const c = makeCourse()
    const before = JSON.stringify(c)
    const computed = alignCourse(c)
    const beforeM = JSON.stringify(computed)
    const o = emptyHandOverrides()
    o.levels['sorting'] = { level: 'create' }
    o.matches[Q1] = { matched: false }
    applyHandOverrides(c, computed, o)
    expect(JSON.stringify(c)).toBe(before)
    expect(JSON.stringify(computed)).toBe(beforeM)
  })
})
