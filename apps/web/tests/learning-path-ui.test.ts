/**
 * The learning path and bottleneck panels as they render (spec 05 KNW-204 to KNW-206): the target
 * picker, steps in order with the skipped ones collapsed, the cycle and forbidden states, and the
 * bottleneck rows with their split and depth.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { BottleneckReport, LearningPathResult } from '@learning-hub/core/pages/learning-path'
import { LearningPathPanelView } from '../src/components/pages/LearningPathPanel'
import { copy } from './support/copy'

const noop = () => {}
const targets = [
  { id: 'p1', title: 'Algebra' },
  { id: 'p2', title: 'Calculus' },
]

const okPath: LearningPathResult = {
  status: 'ok',
  steps: [
    {
      conceptId: 'p1',
      title: 'Algebra',
      position: 1,
      prerequisitesSatisfied: true,
      effortMinutes: 30,
      skipped: false,
    },
    {
      conceptId: 'p2',
      title: 'Calculus',
      position: 2,
      prerequisitesSatisfied: false,
      effortMinutes: null,
      skipped: false,
    },
  ],
  skipped: [
    {
      conceptId: 'p3',
      title: 'Arithmetic',
      position: 0,
      prerequisitesSatisfied: true,
      effortMinutes: 10,
      skipped: true,
    },
  ],
  considered: 3,
  note: null,
}

const report: BottleneckReport = {
  rows: [
    {
      conceptId: 'p1',
      title: 'Algebra',
      blockedCount: 6,
      masteredPrereqs: 1,
      unmasteredPrereqs: 2,
      unknownPrereqs: 0,
      chainDepth: 4,
      mastery: null,
    },
  ],
  threshold: 3,
  thresholdKey: 'path.bottleneck-threshold',
  params: { threshold: 3 },
  note: { key: 'path.bottleneck-structural' },
  cycleConcepts: [],
}

const render = (props: Partial<React.ComponentProps<typeof LearningPathPanelView>> = {}) =>
  renderToStaticMarkup(
    React.createElement(LearningPathPanelView, {
      targets,
      onPickTarget: noop,
      ...props,
    }),
  )

describe('learning path panel', () => {
  it('lists the targets in the picker', () => {
    const html = render()
    expect(html).toContain('Choose a page')
    expect(html).toContain('Algebra')
    expect(html).toContain('Calculus')
  })

  it('shows the steps in order with effort and an open prerequisite', () => {
    const html = render({ targetId: 'p2', result: okPath })
    expect(html).toContain('2 steps')
    expect(html).toContain('1. Algebra')
    expect(html).toContain('30 min')
    expect(html).toContain('effort unknown')
    expect(html).toContain('a prerequisite is still open')
    expect(html).toContain(copy('path.skipped', { count: 1 }))
  })

  it('names a prerequisite cycle instead of a path', () => {
    const html = render({
      targetId: 'p2',
      result: { status: 'cycle', cycle: ['p1', 'p2'] },
    })
    expect(html).toContain('role="alert"')
    expect(html).toContain('These pages require each other: p1 &gt; p2')
  })

  it('says when the target is not in the workspace', () => {
    expect(render({ result: { status: 'forbidden' } })).toContain(
      'That page is not in this workspace.',
    )
  })

  it('ranks a bottleneck with its split and chain depth', () => {
    const html = render({ bottlenecks: report })
    expect(html).toContain('Algebra blocks 6 pages')
    expect(html).toContain(
      copy('path.bottleneck-split', { mastered: 1, unmastered: 2, unknown: 0 }),
    )
    expect(html).toContain('chain depth 4')
    expect(html).toContain('No mastery recorded yet, so this is the structure only.')
  })

  it('says when nothing passes the threshold', () => {
    const html = render({ bottlenecks: { ...report, rows: [] } })
    expect(html).toContain(copy('path.bottleneck-none', { threshold: 3 }))
  })

  it('offers adding the path to the plan and reports what it added', () => {
    const html = render({ targetId: 'p2', result: okPath, mastered: 2 })
    expect(html).toContain('Add to my plan')
    expect(html).toContain(copy('path.mastered', { count: 2 }))
    const added = render({
      targetId: 'p2',
      result: okPath,
      accepted: {
        status: 'created',
        items: [
          { conceptId: 'p1', position: 1 },
          { conceptId: 'p2', position: 2 },
        ],
        added: 2,
      },
    })
    expect(added).toContain(copy('path.accepted', { added: 2 }))
  })

  it('names the lock reason instead of adding anything', () => {
    const html = render({
      targetId: 'p2',
      result: okPath,
      accepted: { status: 'locked', key: 'path.plan-locked', params: { reason: 'exam week' } },
    })
    expect(html).toContain('role="alert"')
    expect(html).toContain('The plan is locked: exam week')
  })

  it('says when the steps are already in the plan', () => {
    const html = render({
      targetId: 'p2',
      result: okPath,
      accepted: { status: 'nothing', added: 0 },
    })
    expect(html).toContain('Those steps are already in the plan.')
  })

  it('shows the stored plan count and the lock toggle', () => {
    const html = render({
      targetId: 'p2',
      result: okPath,
      plan: {
        items: [
          { conceptId: 'p1', position: 1 },
          { conceptId: 'p2', position: 2 },
        ],
        locked: false,
      },
    })
    expect(html).toContain('2 steps in the plan')
    expect(html).toContain('Lock plan')
    const locked = render({
      targetId: 'p2',
      result: okPath,
      plan: { items: [], locked: true, lockReason: 'exam week' },
    })
    expect(locked).toContain('Unlock plan')
  })
})
