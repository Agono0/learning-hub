/**
 * The step indicator announces the sentence it prints, not a bare number.
 *
 * `FlowProgress` draws one mark per step and reports the position as `aria-valuenow` in a 1..total
 * range. With no `aria-valuetext`, a screen reader read "Progress, 1" on the arena setup page while
 * the line beside it said "Step 1 of 5" and the first of five marks was filled: the number was true
 * and unusable, because a range that starts at 1 and has no percentage in it says nothing without
 * its scale.
 *
 * The harness that measures progress bars was reading the same page and reported "bar drawn 17% but
 * aria-valuenow 1" instead, which is the width of the first mark (16px of a 96px track) and not a
 * fill fraction: it reads 16.7% at every step. So these cases pin the two facts that were missing -
 * the announcement says what is printed, and the drawn mark moves with it - and leave the harness
 * rule to `tests/render-preset-bar-probe.test.ts`.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StepGroup, useStepFlow } from '@/components/cognitive/FlowFrame'

function Flow({ total }: { total: number }) {
  const { flow, back, forward, reset } = useStepFlow(total)
  return (
    <StepGroup flow={flow} onBack={back} onNext={forward} onFinish={reset} finishLabel="Done">
      <p>the body of the step</p>
    </StepGroup>
  )
}

const bar = () => screen.getByRole('progressbar')
const printed = () => screen.getByTestId('flow-step-text').textContent ?? ''
const marks = () => [...bar().children]
const currentMarks = () => marks().filter((mark) => mark.className.includes('bg-indigo-500'))

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  window.localStorage.removeItem('language.locale')
})

describe('the step indicator', () => {
  it('announces the sentence it prints, not a bare number', () => {
    render(<Flow total={5} />)
    expect(bar().getAttribute('aria-valuemin')).toBe('1')
    expect(bar().getAttribute('aria-valuemax')).toBe('5')
    expect(bar().getAttribute('aria-valuenow')).toBe('1')
    expect(bar().getAttribute('aria-valuetext')).toBe(printed())
    expect(printed()).toContain('Step 1 of 5')
  })

  it('keeps the announcement, the number and the drawn mark on the same step', () => {
    render(<Flow total={5} />)
    for (let step = 1; step <= 5; step++) {
      expect(bar().getAttribute('aria-valuenow')).toBe(String(step))
      expect(bar().getAttribute('aria-valuetext')).toBe(printed())
      expect(printed()).toContain(`Step ${step} of 5`)
      // One mark current, at the step the announcement names.
      expect(currentMarks()).toHaveLength(1)
      expect(marks().indexOf(currentMarks()[0]!)).toBe(step - 1)
      fireEvent.click(screen.getByTestId(step === 5 ? 'flow-finish' : 'flow-next'))
    }
  })

  it("says the step in the reader's language", () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    render(<Flow total={5} />)
    expect(bar().getAttribute('aria-valuetext')).toBe(printed())
    expect(printed()).toContain('الخطوة')
    expect(bar().getAttribute('aria-valuetext')).not.toBe('1')
  })
})
