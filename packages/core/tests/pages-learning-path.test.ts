import { describe, expect, it } from 'vitest'
import {
  BOTTLENECK_THRESHOLD,
  MASTERY_THRESHOLD,
  acceptPath,
  computeLearningPath,
  cycleConcepts,
  diagnoseBottlenecks,
  findPrereqCycle,
  reportAccess,
  rowActions,
  type ConceptRecord,
  type PrereqEdge,
} from '../src/pages/learning-path'

function concept(
  id: string,
  mastery: number | null = 0,
  effortMinutes: number | null = 30,
): ConceptRecord {
  return { id, title: id.toUpperCase(), mastery, effortMinutes }
}

const readAll = (): boolean => true

describe('learning path', () => {
  const chain: PrereqEdge[] = [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
  ]

  it('orders a prerequisite chain foundation first', () => {
    const result = computeLearningPath({
      targetId: 'c',
      concepts: [concept('a'), concept('b'), concept('c')],
      prereqEdges: chain,
      viewerCanRead: readAll,
    })
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.steps.map((step) => step.conceptId)).toEqual(['a', 'b', 'c'])
    expect(result.steps.map((step) => step.position)).toEqual([1, 2, 3])
    expect(result.steps.every((step) => step.prerequisitesSatisfied)).toBe(true)
    expect(result.considered).toBe(3)
    expect(result.note).toBeNull()
  })

  it('skips a mastered step into the collapsed group', () => {
    const result = computeLearningPath({
      targetId: 'c',
      concepts: [concept('a'), concept('b', MASTERY_THRESHOLD), concept('c')],
      prereqEdges: chain,
      viewerCanRead: readAll,
    })
    if (result.status !== 'ok') throw new Error('expected a path')
    expect(result.steps.map((step) => step.conceptId)).toEqual(['a', 'c'])
    expect(result.skipped.map((step) => step.conceptId)).toEqual(['b'])
    expect(result.steps[1]!.position).toBe(2)
  })

  it('returns one step and says none recorded when the target has no prerequisites', () => {
    const result = computeLearningPath({
      targetId: 'a',
      concepts: [concept('a')],
      prereqEdges: [],
      viewerCanRead: readAll,
    })
    if (result.status !== 'ok') throw new Error('expected a path')
    expect(result.steps).toHaveLength(1)
    expect(result.note).toEqual({ key: 'path.none-recorded' })
    expect(result.considered).toBe(1)
  })

  it('detects a prerequisite cycle before ordering and returns no path', () => {
    const result = computeLearningPath({
      targetId: 'b',
      concepts: [concept('a'), concept('b')],
      prereqEdges: [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a' },
      ],
      viewerCanRead: readAll,
    })
    expect(result).toEqual({ status: 'cycle', cycle: ['b', 'a'] })
  })

  it('returns forbidden for a target the viewer cannot read', () => {
    expect(
      computeLearningPath({
        targetId: 'c',
        concepts: [concept('c')],
        prereqEdges: [],
        viewerCanRead: () => false,
      }),
    ).toEqual({ status: 'forbidden' })
  })

  it('shows an unknown effort as unknown, not zero', () => {
    const result = computeLearningPath({
      targetId: 'a',
      concepts: [concept('a', 0, null)],
      prereqEdges: [],
      viewerCanRead: readAll,
    })
    if (result.status !== 'ok') throw new Error('expected a path')
    expect(result.steps[0]!.effortMinutes).toBeNull()
  })

  it('leaves a prerequisite with no concept record unsatisfied', () => {
    const result = computeLearningPath({
      targetId: 'c',
      concepts: [concept('c')],
      prereqEdges: [{ from: 'ghost', to: 'c' }],
      viewerCanRead: readAll,
    })
    if (result.status !== 'ok') throw new Error('expected a path')
    expect(result.steps.map((step) => step.conceptId)).toEqual(['c'])
    expect(result.steps[0]!.prerequisitesSatisfied).toBe(false)
  })

  it('finds a cycle through the map directly', () => {
    const map = new Map([
      ['a', ['b']],
      ['b', ['a']],
    ])
    expect(findPrereqCycle('a', map)).toEqual(['a', 'b'])
    expect(findPrereqCycle('z', map)).toBeNull()
  })
})

describe('accepting a path', () => {
  const path = computeLearningPath({
    targetId: 'c',
    concepts: [concept('a'), concept('b', MASTERY_THRESHOLD), concept('c')],
    prereqEdges: [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
    ],
    viewerCanRead: readAll,
  })

  it('creates plan items in path order and leaves skipped steps out', () => {
    const result = acceptPath(path, { items: [], locked: false })
    expect(result).toEqual({
      status: 'created',
      items: [
        { conceptId: 'a', position: 1 },
        { conceptId: 'c', position: 2 },
      ],
      added: 2,
    })
  })

  it('creates no duplicate items when accepted twice', () => {
    const first = acceptPath(path, { items: [], locked: false })
    if (first.status !== 'created') throw new Error('expected items')
    const second = acceptPath(path, { items: first.items, locked: false })
    expect(second).toMatchObject({ status: 'created', added: 0 })
  })

  it('fails with the lock reason and creates nothing when the plan is locked', () => {
    expect(acceptPath(path, { items: [], locked: true, lockReason: 'term in progress' })).toEqual({
      status: 'locked',
      key: 'path.plan-locked',
      params: { reason: 'term in progress' },
    })
  })

  it('creates nothing from a cycle report', () => {
    expect(
      acceptPath({ status: 'cycle', cycle: ['a', 'b'] }, { items: [], locked: false }),
    ).toEqual({ status: 'nothing', added: 0 })
  })
})

describe('bottlenecks', () => {
  const hubEdges: PrereqEdge[] = [
    { from: 'hub', to: 'd1' },
    { from: 'hub', to: 'd2' },
    { from: 'hub', to: 'd3' },
    { from: 'hub', to: 'd4' },
  ]

  it('reports only concepts blocking more than the named threshold', () => {
    const report = diagnoseBottlenecks({
      concepts: [concept('hub', 0.2), concept('d1'), concept('d2'), concept('d3'), concept('d4')],
      prereqEdges: hubEdges,
    })
    expect(report.threshold).toBe(BOTTLENECK_THRESHOLD)
    expect(report.params).toEqual({ threshold: BOTTLENECK_THRESHOLD })
    expect(report.rows).toHaveLength(1)
    expect(report.rows[0]).toMatchObject({ conceptId: 'hub', blockedCount: 4 })
  })

  it('counts blocked concepts transitively', () => {
    const report = diagnoseBottlenecks({
      concepts: [concept('hub', 0.2), concept('d1'), concept('d2'), concept('d3'), concept('e1')],
      prereqEdges: [...hubEdges.slice(0, 3), { from: 'd1', to: 'e1' }],
    })
    expect(report.rows[0]!.blockedCount).toBe(4)
  })

  it('keeps unknown mastery apart from unmastered', () => {
    const report = diagnoseBottlenecks({
      concepts: [
        concept('hub', 0.2),
        concept('u', null),
        concept('m', 0.9),
        concept('d1'),
        concept('d2'),
        concept('d3'),
        concept('d4'),
      ],
      prereqEdges: [{ from: 'u', to: 'hub' }, { from: 'm', to: 'hub' }, ...hubEdges],
    })
    const hub = report.rows.find((row) => row.conceptId === 'hub')!
    expect(hub.unknownPrereqs).toBe(1)
    expect(hub.masteredPrereqs).toBe(1)
    expect(hub.unmasteredPrereqs).toBe(0)
  })

  it('notes a curriculum with no mastery records', () => {
    const report = diagnoseBottlenecks({
      concepts: [
        concept('hub', null),
        concept('d1', null),
        concept('d2', null),
        concept('d3', null),
        concept('d4', null),
      ],
      prereqEdges: hubEdges,
    })
    expect(report.note).toEqual({ key: 'bottleneck.no-mastery' })
    expect(report.rows).toHaveLength(1)
  })

  it('breaks a tie by the shorter chain', () => {
    const report = diagnoseBottlenecks({
      concepts: [
        concept('wide'),
        concept('x1'),
        concept('x2'),
        concept('x3'),
        concept('x4'),
        concept('deep'),
        concept('y1'),
        concept('y2'),
        concept('y3'),
        concept('y4'),
      ],
      prereqEdges: [
        { from: 'wide', to: 'x1' },
        { from: 'wide', to: 'x2' },
        { from: 'wide', to: 'x3' },
        { from: 'wide', to: 'x4' },
        { from: 'deep', to: 'y1' },
        { from: 'y1', to: 'y2' },
        { from: 'y1', to: 'y3' },
        { from: 'y1', to: 'y4' },
      ],
    })
    expect(report.rows.map((row) => row.conceptId)).toEqual(['wide', 'deep'])
    expect(report.rows[0]!.chainDepth).toBe(1)
    expect(report.rows[1]!.chainDepth).toBe(2)
  })

  it('leaves concepts in a cycle out of the counts and names them', () => {
    const report = diagnoseBottlenecks({
      concepts: [
        concept('a'),
        concept('b'),
        concept('d1'),
        concept('d2'),
        concept('d3'),
        concept('d4'),
      ],
      prereqEdges: [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a' },
        { from: 'a', to: 'd1' },
        { from: 'a', to: 'd2' },
        { from: 'a', to: 'd3' },
        { from: 'a', to: 'd4' },
      ],
    })
    expect(report.cycleConcepts).toEqual(['a', 'b'])
    expect(report.rows.map((row) => row.conceptId)).not.toContain('a')
  })

  it('finds every concept on a cycle', () => {
    expect(
      cycleConcepts(
        ['a', 'b', 'c'],
        [
          { from: 'a', to: 'b' },
          { from: 'b', to: 'a' },
          { from: 'b', to: 'c' },
        ],
      ),
    ).toEqual(['a', 'b'])
  })
})

describe('row actions', () => {
  it('offers only open and review to a viewer without write access', () => {
    const actions = rowActions({ canWrite: false, hasCards: true, inPlan: false })
    expect(actions.map((action) => action.action)).toEqual(['open-concept', 'start-review-deck'])
  })

  it('says no cards exist and offers to create them', () => {
    const actions = rowActions({ canWrite: true, hasCards: false, inPlan: false })
    const review = actions.find((action) => action.action === 'start-review-deck')!
    expect(review.descriptionKey).toBe('bottleneck.action.review-deck-empty')
    expect(review.enabled).toBe(true)
  })

  it('disables review for a viewer without write access when no cards exist', () => {
    const actions = rowActions({ canWrite: false, hasCards: false, inPlan: false })
    const review = actions.find((action) => action.action === 'start-review-deck')!
    expect(review.enabled).toBe(false)
  })

  it('disables add to plan once the concept is already in the plan', () => {
    const actions = rowActions({ canWrite: true, hasCards: true, inPlan: true })
    const add = actions.find((action) => action.action === 'add-to-plan')!
    expect(add.enabled).toBe(false)
    expect(add.descriptionKey).toBe('bottleneck.action.in-plan')
  })

  it('states what each action creates', () => {
    for (const action of rowActions({ canWrite: true, hasCards: true, inPlan: false })) {
      expect(action.descriptionKey).toMatch(/^bottleneck\.action\./)
    }
  })
})

describe('report access', () => {
  it('gives a viewer without mastery access a read only report', () => {
    expect(reportAccess({ canReadMastery: false })).toEqual({
      readOnly: true,
      masteryNote: { key: 'bottleneck.mastery-unavailable' },
    })
  })

  it('gives a viewer with mastery access the full report', () => {
    expect(reportAccess({ canReadMastery: true })).toEqual({ readOnly: false, masteryNote: null })
  })
})
