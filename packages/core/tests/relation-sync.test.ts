import { describe, expect, it } from 'vitest'
import { makeEdge } from '../src/knowledge-graph/edges'
import {
  diffRelationEdges,
  markTrashedTargets,
  relationEdges,
  storedEdges,
} from '../src/knowledge-graph/relation-sync'

const edit = (targets: string[], twoWay = false) => ({
  sourceId: 'note-a',
  propertyName: 'depends on',
  targets,
  twoWay,
})

describe('relation edges', () => {
  it('creates one stored edge per target', () => {
    const edges = relationEdges(edit(['b', 'c']))
    expect(storedEdges(edges)).toHaveLength(2)
    expect(edges.every((e) => e.kind === 'relation')).toBe(true)
    expect(edges.every((e) => e.propertyName === 'depends on')).toBe(true)
  })

  it('creates nothing for an empty relation, which is how clearing works', () => {
    expect(relationEdges(edit([]))).toEqual([])
  })

  it('repeats a target once', () => {
    expect(storedEdges(relationEdges(edit(['b', 'b', 'b'])))).toHaveLength(1)
  })

  it('draws the reverse of a two-way relation as virtual and never stores it', () => {
    const edges = relationEdges(edit(['b'], true))
    const reverse = edges.find((e) => e.virtual)
    expect(reverse).toBeDefined()
    expect(reverse!.sourceId).toBe('b')
    expect(reverse!.targetId).toBe('note-a')
    expect(storedEdges(edges)).toHaveLength(1)
  })

  it('keeps a one-way relation without a reverse edge', () => {
    expect(relationEdges(edit(['b'], false)).some((e) => e.virtual)).toBe(false)
  })
})

describe('relation sync', () => {
  const previous = relationEdges(edit(['b', 'c']))
  const next = relationEdges(edit(['c', 'd']))

  it('adds what is new, removes what is gone and keeps what stays', () => {
    const diff = diffRelationEdges(previous, next)
    expect(diff.added.map((e) => e.targetId)).toEqual(['d'])
    expect(diff.removed.map((e) => e.targetId)).toEqual(['b'])
    expect(diff.kept.map((e) => e.targetId)).toEqual(['c'])
  })

  it('is idempotent: the same list twice changes nothing', () => {
    const diff = diffRelationEdges(previous, previous)
    expect(diff.added).toEqual([])
    expect(diff.removed).toEqual([])
    expect(diff.kept).toHaveLength(2)
  })

  it('clearing removes every edge the relation had', () => {
    const diff = diffRelationEdges(previous, [])
    expect(diff.added).toEqual([])
    expect(diff.removed).toHaveLength(2)
  })

  it('treats a changed property name as a different edge', () => {
    const renamed = relationEdges({ ...edit(['b', 'c']), propertyName: 'needs' })
    const diff = diffRelationEdges(previous, renamed)
    expect(diff.added).toHaveLength(2)
    expect(diff.removed).toHaveLength(2)
    expect(diff.kept).toEqual([])
  })

  it('never diffs a virtual reverse edge as a row', () => {
    const twoWay = relationEdges(edit(['b'], true))
    const diff = diffRelationEdges(twoWay, twoWay)
    expect(diff.added).toEqual([])
    expect(diff.removed).toEqual([])
    expect(diff.kept).toHaveLength(1)
  })

  it('dims an edge whose target is trashed instead of dropping it', () => {
    const edges = relationEdges(edit(['b', 'c']))
    const marked = markTrashedTargets(edges, new Set(['b']))
    expect(marked).toHaveLength(2)
    expect(marked.find((e) => e.targetId === 'b')!.dimmed).toBe(true)
    expect(marked.find((e) => e.targetId === 'c')!.dimmed).toBe(false)
  })

  it('leaves a link edge alone when a relation is diffed', () => {
    const link = makeEdge({ sourceId: 'note-a', targetId: 'b', kind: 'link' })
    const diff = diffRelationEdges([link], [])
    expect(diff.removed.map((e) => e.kind)).toEqual(['link'])
  })
})
