/**
 * Saving the weights shows what was stored, not what was typed (#2542).
 *
 * The server clamps and normalises what it is given, so its answer can differ from the form's
 * values. The panel used to set the view from that answer and leave the inputs holding the typed
 * numbers, so a reader who saved 120 and was stored 100 saw 120 in the box and 100 in the line above
 * it. This drives the real component with a stubbed transport and asserts the input follows the
 * server.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const stored: GradebookView = {
  courseId: 1,
  categories: [
    { id: '1', label: 'Exercises', weight: 30 },
    { id: '2', label: 'Exam', weight: 30 },
  ],
  periods: [],
  items: [],
  missing: 'skip',
  weights: 60,
  warning: null,
  total: { percent: 84, categories: [], uncategorised: null, warning: null },
  history: [],
}

type GradebookView = {
  courseId: number
  categories: { id: string; label: string; weight: number }[]
  periods: unknown[]
  items: unknown[]
  missing: string
  weights: number
  warning: string | null
  total: { percent: number; categories: unknown[]; uncategorised: unknown; warning: string | null }
  history: unknown[]
}

const apiGet = vi.fn(async () => stored)
const apiSend = vi.fn(async () => ({
  ...stored,
  categories: [
    { id: '1', label: 'Exercises', weight: 40 },
    { id: '2', label: 'Exam', weight: 60 },
  ],
  weights: 100,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [])),
}))

const { CourseGradebookPanel } = await import('../../src/components/CourseGradebookPanel')

beforeEach(() => {
  cleanup()
  apiGet.mockClear()
  apiSend.mockClear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
})

afterEach(() => {
  window.localStorage.clear()
  vi.clearAllMocks()
})

describe('the weights form after a save', () => {
  it('shows the stored weights the server answered with, not the typed ones', async () => {
    render(<CourseGradebookPanel courseId={1} />)
    await waitFor(() => expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(1))
    const inputs = screen.getAllByRole('spinbutton') as HTMLInputElement[]
    fireEvent.change(inputs[0]!, { target: { value: '120' } })
    fireEvent.change(inputs[1]!, { target: { value: '60' } })
    fireEvent.submit(screen.getAllByRole('button', { name: /save/i })[0]!.closest('form')!)
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    await waitFor(() => {
      const after = screen.getAllByRole('spinbutton') as HTMLInputElement[]
      expect(after.map((input) => input.value)).toEqual(['40', '60'])
    })
  })
})
