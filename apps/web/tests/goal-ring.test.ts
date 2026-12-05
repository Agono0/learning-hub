import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GoalRing } from '../src/components/decks/GoalRing'

/**
 * The deck-row goal ring (spec 10.110 DGT-001): the arc is the fraction done, it stops at full, an
 * over-met day never asks for more, and the count stays text beside it.
 */
const render = (done: number, goal: number) =>
  renderToStaticMarkup(React.createElement(GoalRing, { done, goal, label: '30 of 30' }))

const dash = (html: string) => {
  const match = html.match(/stroke-dasharray="([\d.]+) ([\d.]+)"/)
  return match ? Number(match[1]) / Number(match[2]) : NaN
}

describe('GoalRing', () => {
  it('draws a quarter arc for a quarter of the goal', () => {
    expect(dash(render(5, 20))).toBeCloseTo(0.25, 2)
  })

  it('stops at full when the goal is met or passed', () => {
    expect(dash(render(20, 20))).toBeCloseTo(1, 2)
    expect(dash(render(90, 20))).toBeCloseTo(1, 2)
  })

  it('draws nothing for no goal or no reviews yet', () => {
    expect(dash(render(0, 20))).toBeCloseTo(0, 2)
    expect(dash(render(3, 0))).toBeCloseTo(0, 2)
  })

  it('keeps the count readable as a label, not only as shape', () => {
    expect(render(5, 20)).toContain('aria-label="30 of 30"')
  })
})
