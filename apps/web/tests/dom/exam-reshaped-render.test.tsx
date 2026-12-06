/**
 * The final exam sends ordering, parsons, matching, categorize and cloze questions reshaped so
 * the browser never holds the key (see src/server/exam-public.ts). A payload the page cannot draw
 * would be a regression, not a fix, so this renders each reshaped question and answers it the way
 * the exam page does, then checks the answer the endpoint will receive.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Exercise } from '@learning-hub/core/practice'
import { publicExercise } from '@/server/exam-public'
import { ExerciseInput, isAnswerReady, toExamAnswer } from '@/ui/exercises'

afterEach(cleanup)

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
const pub = (row: object, seed = 1) =>
  publicExercise(row as unknown as Exercise, seeded(seed)) as Exercise

describe('reshaped exam questions render and can be answered', () => {
  it('cloze draws one input per blank and no answer text', () => {
    const e = pub({ type: 'cloze', prompt: 'p', text: 'The {{cat}} sat on the {{mat}}.' })
    const { container } = render(
      <ExerciseInput exercise={e} value={undefined} onChange={() => {}} />,
    )
    expect(container.querySelectorAll('input')).toHaveLength(2)
    expect(container.textContent).not.toMatch(/cat|mat\b/)
  })

  it('ordering shows every item and the default answer carries the text for the server', () => {
    const e = pub({ type: 'ordering', prompt: 'p', items: ['alpha', 'beta', 'gamma'] })
    render(<ExerciseInput exercise={e} value={undefined} onChange={() => {}} />)
    for (const t of ['alpha', 'beta', 'gamma']) expect(screen.getByText(t)).toBeTruthy()
    const wire = toExamAnswer(e, undefined) as { order: number[]; items: string[] }
    expect([...wire.items].sort()).toEqual(['alpha', 'beta', 'gamma'])
    expect(wire.items).toEqual(
      wire.order.map((i) => (e as unknown as { items: string[] }).items[i]),
    )
  })

  it('matching offers every right-hand text and sends the texts that were paired', () => {
    const e = pub({
      type: 'matching',
      prompt: 'p',
      pairs: [
        { left: 'L1', right: 'R1' },
        { left: 'L2', right: 'R2' },
      ],
    })
    const onChange = vi.fn()
    const { container } = render(
      <ExerciseInput exercise={e} value={undefined} onChange={onChange} />,
    )
    const selects = container.querySelectorAll('select')
    expect(selects).toHaveLength(2)
    const options = [...selects[0]!.querySelectorAll('option')].map((o) => o.textContent)
    expect(options).toEqual(expect.arrayContaining(['R1', 'R2']))
    const rightIndex = (text: string) =>
      (e as unknown as { pairs: { right: string }[] }).pairs.findIndex((p) => p.right === text)
    fireEvent.change(selects[0]!, { target: { value: String(rightIndex('R1')) } })
    const pairs = onChange.mock.calls[0]![0].pairs as [number, number][]
    const wire = toExamAnswer(e, { pairs }) as { named: [string, string][] }
    expect(wire.named).toEqual([['L1', 'R1']])
  })

  it('categorize draws every item from the pool, ready only when all are placed', () => {
    const e = pub({
      type: 'categorize',
      prompt: 'p',
      categories: [
        { name: 'Fruit', items: ['apple'] },
        { name: 'Tool', items: ['saw'] },
      ],
    })
    const { container } = render(
      <ExerciseInput exercise={e} value={undefined} onChange={() => {}} />,
    )
    expect(screen.getByText('apple')).toBeTruthy()
    expect(screen.getByText('saw')).toBeTruthy()
    expect(container.querySelectorAll('select')).toHaveLength(2)
    expect(isAnswerReady(e, { placements: {} })).toBe(false)
    expect(isAnswerReady(e, { placements: { apple: 'Fruit', saw: 'Tool' } })).toBe(true)
  })

  it('parsons lists the real lines and the distractor together', () => {
    const e = pub({
      type: 'parsons',
      prompt: 'p',
      lines: ['let a = 1', 'return a'],
      distractors: ['return 0'],
    })
    render(<ExerciseInput exercise={e} value={undefined} onChange={() => {}} />)
    for (const t of ['let a = 1', 'return a', 'return 0']) expect(screen.getByText(t)).toBeTruthy()
  })
})
