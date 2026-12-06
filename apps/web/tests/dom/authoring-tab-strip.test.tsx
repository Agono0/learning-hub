/**
 * The authoring studio's own tab strip at 390.
 *
 * It is a local strip, not the kit's `Tabs`. It kept five buttons on one row and scrolled them, and
 * that was reversed on purpose in #3644: the strip hides its own scrollbar, so the tabs past the
 * fold were invisible and nothing on screen said they existed. It wraps now - two rows of height is
 * cheaper than destinations nobody discovers - and the selected tab is still scrolled into view.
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

it('wraps the five tabs instead of hiding them in a scroller', async () => {
  render(<CourseAuthoringStudio />)

  const strip = await screen.findByTestId('authoring-tabs')
  expect(strip.className).toContain('flex-wrap')
  expect(strip.className).not.toContain('overflow-x-auto')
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
