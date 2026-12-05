/**
 * The authoring studio's own tab strip at 390.
 *
 * It is a local strip, not the kit's `Tabs`: five buttons in a `flex-wrap` row, so at 390 the set
 * wrapped onto two lines - two rows of height, and no sign that anything sat past the first row. It
 * is one scrolling row now, and the selected tab is scrolled into view.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { CourseAuthoringStudio } from '@/components/course-authoring/CourseAuthoringStudio'

const scrollIntoView = vi.fn()

beforeEach(() => {
  window.localStorage.clear()
  scrollIntoView.mockReset()
  Element.prototype.scrollIntoView = scrollIntoView
})

it('keeps the five tabs on one scrolling row instead of wrapping them', async () => {
  render(<CourseAuthoringStudio />)

  const strip = await screen.findByTestId('authoring-tabs')
  expect(strip.className).not.toContain('flex-wrap')
  expect(strip.className).toContain('overflow-x-auto')
  // A tab that can shrink is a tab whose label wraps inside itself instead.
  for (const tab of screen.getAllByRole('tab')) {
    expect(tab.className).toContain('shrink-0')
    expect(tab.className).toContain('whitespace-nowrap')
  }
})

it('scrolls the selected tab into view when the selection moves', async () => {
  const user = userEvent.setup()
  render(<CourseAuthoringStudio />)

  const strip = await screen.findByTestId('authoring-tabs')
  expect(strip).toBeTruthy()

  await user.click(screen.getByRole('tab', { name: 'Export' }))

  await waitFor(() =>
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' }),
  )
})
