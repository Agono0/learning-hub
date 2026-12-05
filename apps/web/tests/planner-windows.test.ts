/**
 * Exam windows on the planner (spec 08.05, AMB-506), as plain node tests.
 *
 * These cover the rules the editor and the badge share: what a window made from an exam looks like,
 * what a typed window must be before it can be saved, how a saved window replaces an earlier one, and
 * which blocks count as exam material today. No storage is involved beyond the shapes here.
 */
import { describe, expect, it } from 'vitest'
import {
  dropWindow,
  examCourseIds,
  examWindowId,
  upsertWindow,
  validateWindowInput,
  windowFromInput,
  windowFromPace,
  windowItems,
} from '@/lib/planner-windows'

const pace = { courseId: 7, examTitle: 'Linear algebra', examDate: '2026-06-10' }

describe('a window made from an exam', () => {
  it('runs from today to the exam date and names the exam', () => {
    const window = windowFromPace(pace, '2026-05-20')
    expect(window).toEqual({
      id: 'exam-7-2026-06-10',
      name: 'Linear algebra',
      from: '2026-05-20',
      to: '2026-06-10',
      examId: '7',
    })
  })

  it('does not start before today when the exam is already past', () => {
    const window = windowFromPace(pace, '2026-06-12')
    expect(window.from).toBe('2026-06-10')
    expect(window.to).toBe('2026-06-10')
  })

  it('gives the same exam the same id, so starting it twice does not stack a copy', () => {
    expect(examWindowId(7, '2026-06-10')).toBe(windowFromPace(pace, '2026-05-20').id)
  })
})

describe('a typed window', () => {
  it('is refused with the field that needs fixing', () => {
    expect(validateWindowInput({ name: '  ', from: '2026-06-01', to: '2026-06-10' })).toBe('name')
    expect(validateWindowInput({ name: 'Finals', from: 'June', to: '2026-06-10' })).toBe('from')
    expect(validateWindowInput({ name: 'Finals', from: '2026-06-01', to: '10/06/2026' })).toBe('to')
    expect(validateWindowInput({ name: 'Finals', from: '2026-06-10', to: '2026-06-01' })).toBe(
      'order',
    )
    expect(validateWindowInput({ name: 'Finals', from: '2026-06-01', to: '2026-06-10' })).toBeNull()
  })

  it('saves with a trimmed name and an id its own dates and name give it', () => {
    const window = windowFromInput({ name: '  Finals  ', from: '2026-06-01', to: '2026-06-10' })
    expect(window.name).toBe('Finals')
    expect(window.id).toBe(
      windowFromInput({ name: 'Finals', from: '2026-06-01', to: '2026-06-10' }).id,
    )
  })
})

describe('saving and removing', () => {
  const first = { id: 'a', name: 'Midterms', from: '2026-04-10', to: '2026-04-16' }
  const second = { id: 'b', name: 'Finals', from: '2026-06-01', to: '2026-06-10' }

  it('replaces a window with the same id instead of adding a second copy', () => {
    const saved = upsertWindow([first], { ...first, to: '2026-04-18' })
    expect(saved).toHaveLength(1)
    expect(saved[0]?.to).toBe('2026-04-18')
  })

  it('keeps windows in start order', () => {
    expect(upsertWindow([second], first).map((w) => w.id)).toEqual(['a', 'b'])
  })

  it('removes one and leaves the rest', () => {
    expect(dropWindow([first, second], 'a')).toEqual([second])
  })
})

describe('which blocks serve the exam today', () => {
  const windows = [
    {
      id: 'exam-7-2026-06-10',
      name: 'Linear algebra',
      from: '2026-06-01',
      to: '2026-06-10',
      examId: '7',
    },
  ]

  it('takes the course from the window when it names one', () => {
    expect([...examCourseIds(windows, '2026-06-05', [pace])]).toEqual([7])
  })

  it('counts nothing when the window does not cover today', () => {
    expect([...examCourseIds(windows, '2026-06-11', [pace])]).toEqual([])
  })

  it('falls back to the pace row when the window was typed by hand', () => {
    const typed = [{ id: 'w1', name: 'Linear algebra', from: '2026-06-01', to: '2026-06-10' }]
    expect([...examCourseIds(typed, '2026-06-05', [pace])]).toEqual([7])
  })

  it('marks a block as exam material only when its course is the exam course', () => {
    const items = windowItems(
      [
        { id: 1, minutes: 60, courseId: 7 },
        { id: 2, minutes: 30, courseId: 9 },
        { id: 3, minutes: 20 },
      ],
      new Set([7]),
    )
    expect(items).toEqual([
      { id: '1', minutes: 60, examMaterial: true },
      { id: '2', minutes: 30, examMaterial: false },
      { id: '3', minutes: 20, examMaterial: false },
    ])
  })
})
