/**
 * The path result view (spec 05.41 KNW-542): the rows a chain renders, and the
 * violations the view must show when the answer breaks a rule. Every violation
 * case here is a case where the view fails visibly rather than rendering green.
 */
import { describe, expect, it } from 'vitest'
import {
  pathView,
  pathViewHasViolations,
  type PathRouteResult,
} from '../src/knowledge-graph/path-view'

const step = (
  from: string,
  to: string,
  over: Partial<{ fromTitle: string; toTitle: string; reversed: boolean; type: string }> = {},
) => ({
  from,
  to,
  fromTitle: over.fromTitle ?? from,
  toTitle: over.toTitle ?? to,
  reversed: over.reversed ?? false,
  type: over.type ?? null,
})

const chain = (n: number) => Array.from({ length: n }, (_, i) => step(`n${i}`, `n${i + 1}`))

describe('pathView', () => {
  it('renders one row per step with an arrow that shows direction', () => {
    const result: PathRouteResult = {
      kind: 'path',
      length: 2,
      steps: [step('a', 'b', { type: 'supports' }), step('b', 'c', { reversed: true })],
    }
    const view = pathView(result, 8)
    expect(view.rows).toHaveLength(2)
    expect(view.rows[0]?.label).toBe('a \u2192 b')
    expect(view.rows[1]?.label).toBe('b \u2190 c')
    expect(view.rows[0]?.type).toBe('supports')
    expect(view.reason).toBeNull()
    expect(pathViewHasViolations(view)).toBe(false)
  })

  it('shows the too-far reason with the values the sentence needs', () => {
    const view = pathView({ kind: 'too-far', atLeast: 9, limit: 8, nearestCommonTitle: 'Hub' }, 8)
    expect(view.reason).toBe('too-far')
    expect(view.rows).toEqual([])
    expect(view.reasonValues).toEqual({ atLeast: 9, limit: 8, nearestCommonTitle: 'Hub' })
  })

  it('reports a chain longer than the cap instead of rendering it as fine', () => {
    const view = pathView({ kind: 'path', length: 10, steps: chain(10) }, 8)
    expect(view.violations).toContainEqual({ problem: 'step-over-limit', length: 10, limit: 8 })
    expect(pathViewHasViolations(view)).toBe(true)
  })

  it('reports a missing title rather than printing an id as if it were a title', () => {
    const view = pathView(
      { kind: 'path', length: 1, steps: [{ ...step('a', 'b'), toTitle: '' }] },
      8,
    )
    expect(view.violations).toContainEqual({ problem: 'missing-title', noteId: 'b', side: 'to' })
    expect(view.rows[0]?.label).toBe('a \u2192 b')
  })

  it('reports a repeated note and a declared length that does not match the steps', () => {
    const view = pathView({ kind: 'path', length: 3, steps: [step('a', 'b'), step('b', 'a')] }, 8)
    expect(view.violations).toContainEqual({ problem: 'repeated-note', noteId: 'a' })
    expect(view.violations).toContainEqual({ problem: 'length-mismatch', declared: 3, counted: 2 })
  })

  it('reports an empty chain', () => {
    const view = pathView({ kind: 'path', length: 0, steps: [] }, 8)
    expect(view.violations).toContainEqual({ problem: 'empty-chain' })
  })

  it('renders the alternatives as their own rows', () => {
    const view = pathView(
      {
        kind: 'path',
        length: 1,
        steps: [step('a', 'b')],
        alternatives: [[step('a', 'c'), step('c', 'b')]],
      },
      8,
    )
    expect(view.alternatives).toHaveLength(1)
    expect(view.alternatives[0]?.map((r) => r.label)).toEqual(['a \u2192 c', 'c \u2192 b'])
  })
})
