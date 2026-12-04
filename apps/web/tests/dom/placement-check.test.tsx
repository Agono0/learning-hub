/**
 * The placement check screen (LMS-081): it says what it is and that it is optional, shows the
 * questions, sends answers to the one route, shows a result with no grade, and a skip saves nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn()
const apiSend = vi.fn()
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...args),
    apiSend: (...args: unknown[]) => apiSend(...args),
  }
})

import { PlacementCheck, answerFor } from '../../src/components/PlacementCheck'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${JSON.stringify(params)}` : key

const offer = (over: Record<string, unknown> = {}) => ({
  items: [
    { key: 'q-001', type: 'mcq', prompt: 'First?', options: ['a', 'b'] },
    { key: 'q-002', type: 'truefalse', prompt: 'Second?', options: [] },
    { key: 'q-003', type: 'multi', prompt: 'Third?', options: ['x', 'y', 'z'] },
  ],
  minutes: 2,
  retake: { allowed: true, opensAt: null },
  latest: null,
  firstLesson: { id: 11, title: 'Hello' },
  notes: ['placementCheck.note.rough', 'placementCheck.note.adjusts', 'placementCheck.note.opens'],
  ...over,
})

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
})
afterEach(cleanup)

describe('answerFor', () => {
  const item = (type: 'mcq' | 'multi' | 'truefalse') => ({
    key: 'k',
    type,
    prompt: '',
    options: [],
  })
  it('shapes each answer the way the grader expects and refuses an empty pick', () => {
    expect(answerFor(item('mcq'), 1)).toEqual({ choice: 1 })
    expect(answerFor(item('truefalse'), false)).toEqual({ value: false })
    expect(answerFor(item('multi'), [0, 2])).toEqual({ choices: [0, 2] })
    expect(answerFor(item('multi'), [])).toBeNull()
    expect(answerFor(item('mcq'), undefined)).toBeNull()
  })
})

describe('PlacementCheck', () => {
  it('states the length and that skipping saves nothing, before any question', async () => {
    apiGet.mockResolvedValue(offer())
    render(<PlacementCheck courseId={7} t={t} />)
    await screen.findByText('placement.title')
    expect(screen.getByText('placementCheck.meta:{"count":3,"minutes":2}')).toBeTruthy()
    expect(screen.getByText('placementCheck.skipNote')).toBeTruthy()
    expect(screen.queryByText('First?')).toBeNull()
    expect(apiGet).toHaveBeenCalledWith('/api/onboarding/placement', { courseId: 7 })
  })

  it('skipping sends a skip, shows the first lesson and no result', async () => {
    apiGet.mockResolvedValue(offer())
    apiSend.mockResolvedValue({ skipped: true, firstLesson: { id: 11, title: 'Hello' } })
    render(<PlacementCheck courseId={7} t={t} />)
    fireEvent.click(await screen.findByText('placement.skip'))
    await screen.findByText('placementCheck.skipped.title')
    expect(apiSend).toHaveBeenCalledWith('/api/onboarding/placement', 'POST', {
      courseId: 7,
      skip: true,
    })
    expect(screen.getByText('placementCheck.skipped.start:{"lesson":"Hello"}')).toBeTruthy()
    expect(screen.queryByText(/placement\.result/)).toBeNull()
  })

  it('refuses to finish with nothing answered, then sends the answers and shows a result with no grade', async () => {
    apiGet.mockResolvedValue(offer())
    apiSend.mockResolvedValue({
      result: {
        id: 1,
        correctCount: 2,
        itemCount: 3,
        placedUnit: { id: 5, slug: 'loops', title: 'Loops' },
        perUnit: [{ unit: 'loops', asked: 3, right: 2, shown: true }],
        createdAt: 1,
      },
    })
    render(<PlacementCheck courseId={7} t={t} />)
    fireEvent.click(await screen.findByText('placement.start'))
    await screen.findByText('First?')
    fireEvent.click(screen.getByText('placementCheck.submit'))
    await screen.findByText('placementCheck.answerOne')
    expect(apiSend).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText('b'))
    fireEvent.click(screen.getByLabelText('placementCheck.true'))
    fireEvent.click(screen.getByLabelText('x'))
    fireEvent.click(screen.getByLabelText('z'))
    fireEvent.click(screen.getByText('placementCheck.submit'))
    await screen.findByText('placement.result.title:{"unit":"Loops"}')
    expect(apiSend).toHaveBeenCalledWith('/api/onboarding/placement', 'POST', {
      courseId: 7,
      answers: {
        'q-001': { choice: 1 },
        'q-002': { value: true },
        'q-003': { choices: [0, 2] },
      },
    })
    expect(screen.getByText('placementCheck.result.count:{"right":2,"total":3}')).toBeTruthy()
    for (const note of offer().notes) expect(screen.getByText(note)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/grade|score|%/i)
  })

  it('offers no retake inside the window and says when it opens', async () => {
    apiGet.mockResolvedValue(
      offer({
        retake: { allowed: false, opensAt: Date.UTC(2026, 11, 20) },
        latest: {
          id: 1,
          correctCount: 1,
          itemCount: 3,
          placedUnit: { id: 5, slug: 'loops', title: 'Loops' },
          perUnit: [],
          createdAt: Date.UTC(2026, 11, 13),
        },
      }),
    )
    render(<PlacementCheck courseId={7} t={t} />)
    await screen.findByText('placement.retake:{"date":"2026-12-20"}')
    expect(screen.queryByText('placement.start')).toBeNull()
    expect(screen.queryByText('placementCheck.retake.button')).toBeNull()
    expect(screen.getByText('placement.skip')).toBeTruthy()
  })

  it('says so when the course has no check', async () => {
    const { HubApiError } = await import('../../src/lib/transport')
    apiGet.mockRejectedValue(new HubApiError(404, 'x', undefined, 'no_check'))
    render(<PlacementCheck courseId={7} t={t} />)
    await waitFor(() => expect(screen.getByText('placement.noBank')).toBeTruthy())
  })
})
