/**
 * Copying the course outline, when the copy is refused (#5661).
 *
 * The copy caught the rejection and set `copied` false, so the button kept reading "Copy": the
 * same view as a button nobody pressed. It says the copy failed now.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  buildCourseOutline,
  summariseOutlineProgress,
  summariseOutlineStats,
} from '@learning-hub/core/courses'

const get = vi.fn()
const send = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
  apiSend: (...args: unknown[]) => send(...args),
  apiDownload: () => Promise.resolve(),
}))

import { CourseOutlinePanel } from '../../src/components/CourseOutlinePanel'

const outline = buildCourseOutline({
  title: 'Bridge basics',
  modules: [
    {
      id: 1,
      title: 'Foundations',
      lessons: [{ id: 1, title: 'Welcome', estMinutes: 5, exercises: 3 }],
    },
  ],
})

const stubClipboard = (write: () => Promise<void>) =>
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
  get.mockResolvedValue({
    outline,
    placement: null,
    findings: [],
    progress: summariseOutlineProgress(outline),
    stats: summariseOutlineStats(outline),
  })
})
afterEach(cleanup)

describe('the course outline copy', () => {
  it('says the copy failed instead of leaving the button unchanged', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    render(<CourseOutlinePanel courseId={7} />)
    const button = await screen.findByTestId('outline-copy')
    fireEvent.click(button)
    await act(async () => {
      await Promise.resolve()
    })

    const alert = screen.queryByRole('alert')
    expect(alert?.textContent ?? '').toMatch(/could not copy the outline/i)
  })

  it('says the outline was copied when the copy landed', async () => {
    stubClipboard(() => Promise.resolve())
    render(<CourseOutlinePanel courseId={7} />)
    fireEvent.click(await screen.findByTestId('outline-copy'))
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.queryByRole('alert')).toBeNull()
  })
})
