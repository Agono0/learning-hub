import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MATRIX_RULES,
  priorityMatrix,
  quadrantsOf,
  rewriteForQuadrant,
  type MatrixRules,
} from '../src/tasks/matrix'

const TODAY = '2026-12-01'

const task = (
  over: Partial<{ id: number; priority: string; deadline: string | null; isDone: boolean }> = {},
) =>
  ({
    id: 1,
    priority: 'medium' as const,
    deadline: null as string | null,
    isDone: false,
    ...over,
  }) as {
    id: number
    priority: 'none' | 'low' | 'medium' | 'high'
    deadline: string | null
    isDone: boolean
  }

describe('priority matrix placement (PLN-114)', () => {
  it('puts a high priority task due today in urgent and important', () => {
    expect(
      quadrantsOf(task({ priority: 'high', deadline: TODAY }), TODAY, DEFAULT_MATRIX_RULES),
    ).toEqual(['urgent-important'])
  })

  it('puts a medium task with a deadline inside the window in urgent, not important', () => {
    expect(
      quadrantsOf(
        task({ priority: 'medium', deadline: '2026-12-03' }),
        TODAY,
        DEFAULT_MATRIX_RULES,
      ),
    ).toEqual(['urgent-not-important'])
  })

  it('puts a high priority task with no deadline in important, not urgent', () => {
    expect(
      quadrantsOf(task({ priority: 'high', deadline: null }), TODAY, DEFAULT_MATRIX_RULES),
    ).toEqual(['urgent-important'])
    const rules: MatrixRules = { ...DEFAULT_MATRIX_RULES, urgentPriorities: [] }
    expect(quadrantsOf(task({ priority: 'high', deadline: null }), TODAY, rules)).toEqual([
      'not-urgent-important',
    ])
  })

  it('shows one task in every quadrant whose own rule it matches', () => {
    const rules: MatrixRules = {
      ...DEFAULT_MATRIX_RULES,
      quadrants: {
        'urgent-important': { priorities: ['high'] },
        'urgent-not-important': { priorities: ['high', 'medium'], withinDays: 3 },
      },
    }
    const found = quadrantsOf(task({ priority: 'high', deadline: '2026-12-02' }), TODAY, rules)
    expect(found).toEqual(['urgent-important', 'urgent-not-important'])
  })

  it('leaves a task out of every quadrant when no rule matches', () => {
    const rules: MatrixRules = {
      ...DEFAULT_MATRIX_RULES,
      quadrants: { neither: { priorities: ['low'] } },
    }
    expect(quadrantsOf(task({ priority: 'medium' }), TODAY, rules)).toEqual([])
  })

  it('hides done tasks by default and counts them', () => {
    const view = priorityMatrix(
      [task({ id: 1, priority: 'high', deadline: TODAY }), task({ id: 2, isDone: true })],
      TODAY,
    )
    expect(view.hiddenDone).toBe(1)
    expect(view.quadrants.flatMap((q) => q.tasks).map((t) => t.id)).toEqual([1])
    expect(
      priorityMatrix([task({ id: 2, isDone: true })], TODAY, DEFAULT_MATRIX_RULES, {
        includeDone: true,
      }).hiddenDone,
    ).toBe(0)
  })

  it('keeps the four quadrants in reading order with their titles', () => {
    const view = priorityMatrix([], TODAY)
    expect(view.quadrants.map((q) => q.quadrant)).toEqual([
      'urgent-important',
      'not-urgent-important',
      'urgent-not-important',
      'neither',
    ])
    expect(view.quadrants[0]!.title).toBe('Urgent and important')
  })
})

describe('dragging into a quadrant (PLN-114 rule 3)', () => {
  it('rewrites priority and deadline and lists what changed', () => {
    const rewrite = rewriteForQuadrant(
      task({ priority: 'medium', deadline: null }),
      'urgent-important',
      TODAY,
    )
    expect(rewrite.patch).toEqual({ priority: 'high', deadline: TODAY })
    expect(rewrite.changes).toEqual(['priority medium → high', `deadline none → ${TODAY}`])
  })

  it('says nothing changed when the task already fits the quadrant', () => {
    const rewrite = rewriteForQuadrant(
      task({ priority: 'high', deadline: TODAY }),
      'urgent-important',
      TODAY,
    )
    expect(rewrite.changes).toEqual([])
  })

  it('drops the deadline when the quadrant is not urgent', () => {
    const rewrite = rewriteForQuadrant(
      task({ priority: 'high', deadline: TODAY }),
      'not-urgent-important',
      TODAY,
    )
    expect(rewrite.patch.deadline).toBeNull()
    expect(rewrite.changes).toContain(`deadline ${TODAY} → none`)
  })
})
