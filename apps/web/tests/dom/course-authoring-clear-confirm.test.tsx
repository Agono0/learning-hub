/**
 * `/course-authoring`: Clear drops the pasted source on one click, and every panel on the page reads
 * it, so it asks first - but only when there is something in the box to lose.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'

import { CourseAuthoringStudio } from '@/components/course-authoring/CourseAuthoringStudio'
import { courseToText } from '@/components/course-authoring/analysis'
import { EXAMPLE_COURSE } from '@/components/course-authoring/example-course'
import {
  AUTHORING_STORAGE_KEY,
  defaultState,
  serializeState,
} from '@/components/course-authoring/state'

const SOURCE_LABEL = 'Course file (JSON, YAML or Markdown)'

const seed = (source: string) =>
  window.localStorage.setItem(AUTHORING_STORAGE_KEY, serializeState({ ...defaultState(), source }))

const sourceBox = () => screen.getByLabelText(SOURCE_LABEL) as HTMLTextAreaElement

beforeEach(() => {
  window.localStorage.clear()
})

it('asks before Clear, naming what goes, and keeps the source if the author backs out', async () => {
  seed(courseToText(EXAMPLE_COURSE))
  const user = userEvent.setup()
  render(<CourseAuthoringStudio />)

  const before = await waitFor(() => {
    const box = sourceBox()
    expect(box.value.length).toBeGreaterThan(0)
    return box.value
  })

  await user.click(screen.getByTestId('course-authoring-clear'))
  expect(screen.getByText('Clear the course source?')).toBeTruthy()
  expect(screen.getByTestId('course-authoring-clear-body').textContent).toContain(
    'It cannot be undone.',
  )
  // The first click asks; the source is still there.
  expect(sourceBox().value).toBe(before)

  await user.click(screen.getByRole('button', { name: 'Keep it' }))
  expect(screen.queryByText('Clear the course source?')).toBeNull()
  expect(sourceBox().value).toBe(before)
})

it('clears the source once the author confirms', async () => {
  seed(courseToText(EXAMPLE_COURSE))
  const user = userEvent.setup()
  render(<CourseAuthoringStudio />)

  await waitFor(() => expect(sourceBox().value.length).toBeGreaterThan(0))
  await user.click(screen.getByTestId('course-authoring-clear'))
  await user.click(screen.getByRole('button', { name: 'Clear the source' }))

  await waitFor(() => expect(sourceBox().value).toBe(''))
})

it('offers no Clear at all when the box is empty, so there is nothing to confirm', async () => {
  render(<CourseAuthoringStudio />)

  await waitFor(() => expect(sourceBox()).toBeTruthy())
  expect(screen.queryByTestId('course-authoring-clear')).toBeNull()
  expect(screen.queryByText('Clear the course source?')).toBeNull()
})
