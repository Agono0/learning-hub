/**
 * #2256: the task field sat in a panel *below* the Start button that consumed it, and the start
 * summary itself had no task field at all. The field now sits with Start, inside the summary.
 *
 * It stays after the button in DOM order, because the summary's rule 5 makes Start the first
 * focusable control and moves it to the visual end with `order`; the field takes the slot just
 * above it the same way.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    t: (key: string) =>
      key === 'focPhone.draft.taskPlaceholder' ? 'One task only: what will you finish?' : key,
    dir: 'ltr',
  }),
}))

import { SessionStartSummary } from '../../src/components/focus/SessionStartSummary'

const DRAFT = {
  plannedMinutes: 25,
  breakIntervalMin: 25,
  breakLengthMin: 5,
  keepRecords: true,
  countdownSeconds: 3,
  autoPause: true,
  dnd: false,
} as never

afterEach(cleanup)

describe('#2256 the task field sits with the Start it feeds', () => {
  it('renders the field in the summary and reports what is typed', () => {
    const onChange = vi.fn()
    const onTask = vi.fn()
    render(
      <SessionStartSummary
        draft={DRAFT}
        onChange={onChange}
        onTask={onTask}
        onStart={() => {}}
        starting={false}
        locale="en"
      />,
    )

    const field = screen.getByLabelText('One task only: what will you finish?')
    fireEvent.change(field, { target: { value: 'Chapter 4 problem set' } })

    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.calls[0]![0]).toMatchObject({ taskLabel: 'Chapter 4 problem set' })
    expect(onTask).toHaveBeenCalledWith('Chapter 4 problem set')
  })

  it('keeps Start the first focusable control in DOM order (rule 5)', () => {
    render(
      <SessionStartSummary
        draft={DRAFT}
        onChange={() => {}}
        onStart={() => {}}
        starting={false}
        locale="en"
      />,
    )

    const field = screen.getByLabelText('One task only: what will you finish?')
    const start = screen.getByRole('button')
    expect(start.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
