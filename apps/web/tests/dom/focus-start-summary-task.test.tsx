/**
 * #2256: the task field sat in a panel *below* the Start button that consumed it, and the start
 * summary itself had no task field at all. The field now sits inside the summary.
 *
 * Since F1 the summary starts nothing: the page's one start control is the block card's button
 * above it, which runs the lifecycle. The field keeps the slot the summary's own button held.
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
        locale="en"
      />,
    )

    const field = screen.getByLabelText('One task only: what will you finish?')
    fireEvent.change(field, { target: { value: 'Chapter 4 problem set' } })

    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.calls[0]![0]).toMatchObject({ taskLabel: 'Chapter 4 problem set' })
    expect(onTask).toHaveBeenCalledWith('Chapter 4 problem set')
  })

  it('holds no start control of its own: the block card starts the session (F1)', () => {
    render(<SessionStartSummary draft={DRAFT} onChange={() => {}} locale="en" />)

    // The one start control is the block card's button above the panel, and it runs the lifecycle.
    // Nothing here starts a session, so a second press cannot exist inside the summary.
    expect(screen.queryByRole('button', { name: /Start/ })).toBeNull()
    expect(screen.getByLabelText('One task only: what will you finish?')).toBeTruthy()
  })
})
