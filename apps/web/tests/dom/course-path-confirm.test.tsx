/**
 * `/course-path` throws work away in two places: Clear wipes the course, the levels and the done
 * lessons, and the example loader resets the levels under a new course. Both used to do it on the
 * first click, with no confirm and no undo.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'

import { CoursePathStudio } from '@/components/course-path/CoursePathStudio'
import { EXAMPLE_COURSE } from '@/components/course-path/example-course'
import {
  COURSE_PATH_STORAGE_KEY,
  defaultPrefs,
  writePrefs,
  type PathPrefs,
} from '@/components/course-path/state'

const COURSE_LABEL = 'Course file (JSON, YAML or Markdown)'

const seed = (over: Partial<PathPrefs> = {}) => {
  const prefs: PathPrefs = {
    ...defaultPrefs(),
    source: JSON.stringify(EXAMPLE_COURSE, null, 2),
    ...over,
  }
  window.localStorage.setItem(COURSE_PATH_STORAGE_KEY, writePrefs(prefs))
}

const courseBox = () => screen.getByLabelText(COURSE_LABEL) as HTMLTextAreaElement

beforeEach(() => {
  window.localStorage.clear()
})

it('asks before Clear and keeps everything if the author backs out', async () => {
  seed()
  const user = userEvent.setup()
  render(<CoursePathStudio />)

  const before = await waitFor(() => {
    const box = courseBox()
    expect(box.value.length).toBeGreaterThan(0)
    return box.value
  })

  await user.click(screen.getByRole('button', { name: 'Clear' }))
  expect(screen.getByText('Clear the course, the levels and the done lessons?')).toBeTruthy()
  // The first click asks; it does not clear.
  expect(courseBox().value).toBe(before)

  await user.click(screen.getByRole('button', { name: 'Keep what I have' }))
  expect(screen.queryByText('Clear the course, the levels and the done lessons?')).toBeNull()
  expect(courseBox().value).toBe(before)
})

it('clears once the author confirms', async () => {
  seed()
  const user = userEvent.setup()
  render(<CoursePathStudio />)

  await waitFor(() => expect(courseBox().value.length).toBeGreaterThan(0))
  await user.click(screen.getByRole('button', { name: 'Clear' }))
  await user.click(screen.getByRole('button', { name: 'Clear it' }))

  await waitFor(() => expect(courseBox().value).toBe(''))
  expect(screen.getByText('No course yet')).toBeTruthy()
})

it('asks before the example loader would reset levels the author set', async () => {
  seed({ levels: { select: 'solid' } })
  const user = userEvent.setup()
  render(<CoursePathStudio />)

  await waitFor(() => expect(courseBox().value.length).toBeGreaterThan(0))
  await user.click(screen.getByRole('button', { name: 'Load example course' }))

  expect(screen.getByText('Load the example over the levels you set?')).toBeTruthy()
  expect(
    screen.getByText(
      'The example course replaces the source and resets every skill level and done lesson.',
    ),
  ).toBeTruthy()
})

it('loads the example without asking when there is nothing to lose', async () => {
  const user = userEvent.setup()
  render(<CoursePathStudio />)

  await user.click(screen.getByRole('button', { name: 'Load example course' }))

  // Nothing was typed and no level was set, so there is nothing to confirm.
  expect(screen.queryByText('Load the example over the levels you set?')).toBeNull()
  await waitFor(() => expect(courseBox().value).toContain(EXAMPLE_COURSE.title))
})
