/**
 * The match toggle pairs on `/course-authoring/hand-marks`.
 *
 * Two answers per exercise are one choice, so the pair should behave like a radio group: one tab stop
 * per pair, arrow keys between the answers. Before this, every button was its own tab stop, which put
 * two stops on each of dozens of rows.
 */
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { HandMarksStudio, viewFromStorage } from '@/components/course-authoring/HandMarksStudio'
import { courseToText } from '@/components/course-authoring/analysis'
import { EXAMPLE_COURSE } from '@/components/course-authoring/example-course'
import { defaultState, serializeState } from '@/components/course-authoring/state'

const view = () =>
  viewFromStorage(serializeState({ ...defaultState(), source: courseToText(EXAMPLE_COURSE) }))

const firstPair = () => {
  const row = document.querySelectorAll<HTMLElement>('[data-testid="hand-match-row"]')[0]
  if (!row) throw new Error('no match row rendered')
  return [...row.querySelectorAll('button')]
}

it('moves between the two answers with the arrow keys', async () => {
  const user = userEvent.setup()
  render(<HandMarksStudio initial={view()} />)

  const [matched, unmatched] = firstPair()
  matched!.focus()
  await user.keyboard('{ArrowRight}')
  expect(document.activeElement).toBe(unmatched)
  await user.keyboard('{ArrowLeft}')
  expect(document.activeElement).toBe(matched)
})

it('leaves one tab stop per pair rather than one per button', () => {
  render(<HandMarksStudio initial={view()} />)

  const pair = firstPair()
  expect(pair).toHaveLength(2)
  expect(pair.filter((button) => button.tabIndex === 0)).toHaveLength(1)
})

it('gives each pair a name, so the two answers are not an unlabelled group', () => {
  render(<HandMarksStudio initial={view()} />)

  const row = document.querySelectorAll<HTMLElement>('[data-testid="hand-match-row"]')[0]!
  expect(row.getAttribute('role')).toBe('group')
  expect(row.getAttribute('aria-label')).toMatch(/exercises\[/)
})
