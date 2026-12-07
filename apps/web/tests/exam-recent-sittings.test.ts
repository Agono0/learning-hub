/**
 * The sitting screen's way back into a review.
 *
 * Before this, /exam-sim/sitting with no `?attempt=` printed "that sitting was
 * not found" and nothing else, so a learner who had just finished a paper had no
 * path to its review unless they went through history or caught the resume
 * banner. The screen now lists the sittings that still have a review and links
 * into it. These tests hold the two halves: which sittings count as reviewable
 * (a closed one with a score, never a `started` event) and what the screen shows
 * when there are none.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const HISTORY = {
  timeline: [
    {
      month: '2026-12',
      events: [
        { attemptId: 7, kind: 'started', day: '2026-12-03', fraction: null },
        { attemptId: 9, kind: 'submitted', day: '2026-12-02', fraction: 0.67 },
      ],
    },
    {
      month: '2026-11',
      events: [
        { attemptId: 5, kind: 'expired', day: '2026-11-20', fraction: 0.5 },
        { attemptId: 4, kind: 'submitted', day: '2026-11-18', fraction: null },
      ],
    },
  ],
}

vi.mock('next/link', () => ({
  default: (props: { href?: string; children?: React.ReactNode }) =>
    React.createElement('a', { href: props.href }, props.children),
}))
vi.mock('@tanstack/react-query', () => ({
  // One `useQuery` answering every call is what made this file red: the screen asks for the
  // history and, separately, for the attempt at `/api/exam-attempts?id=`, so a single payload
  // landed in the attempt query's `data` and the render read `.attempt` off the history object.
  // Each key is answered explicitly and an unknown one throws, so the next query someone adds to
  // the component fails here with its own name instead of quietly receiving the history.
  useQuery: (options: { queryKey?: unknown[] }) => {
    const key = JSON.stringify(options?.queryKey ?? [])
    if (key.startsWith('["exam-attempt"')) return { data: null, isLoading: false, error: null }
    if (key.startsWith('["exam-recent-sittings"'))
      return { data: HISTORY, isLoading: false, error: null }
    throw new Error(`unmocked query key: ${key}`)
  },
  useQueryClient: () => ({ invalidateQueries: () => {} }),
  useMutation: () => ({ mutate: () => {}, isPending: false }),
}))
vi.mock('@/lib/transport', () => ({ apiGet: async () => ({}), apiSend: async () => ({}) }))
// useStoredSetting returns the value itself, not a [value, setter] pair: the
// component passes it straight into createTranslator, so a tuple here hands the
// translator an array and the render dies in localeChain with
// "tag.split is not a function" - a red that looks like a component defect.
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...actual,
    useStoredSetting: () => 'en',
    // format.ts reads the locale through the non-hook read; on an empty device that is the default.
    readStoredSetting: (id: string) => actual.readStoredSetting(id),
  }
})

import { ExamSittingStudio, reviewableSittings } from '@/components/exam-profiles/ExamSittingStudio'

describe('reviewableSittings', () => {
  it('keeps closed sittings that have a score, newest first', () => {
    expect(reviewableSittings(HISTORY).map((s) => s.attemptId)).toEqual([9, 5])
  })

  it('never offers a started sitting or one with no score', () => {
    const ids = reviewableSittings(HISTORY).map((s) => s.attemptId)
    expect(ids).not.toContain(7)
    expect(ids).not.toContain(4)
  })

  it('caps the list so the screen stays a screen', () => {
    const many = {
      timeline: [
        {
          month: '2026-12',
          events: Array.from({ length: 9 }, (_, i) => ({
            attemptId: 100 + i,
            kind: 'submitted',
            day: `2026-12-0${i + 1}`,
            fraction: 0.5,
          })),
        },
      ],
    }
    expect(reviewableSittings(many)).toHaveLength(5)
    expect(reviewableSittings(many)[0]!.attemptId).toBe(108)
  })

  // The cases above hand the screen a timeline that is already newest-first,
  // because that is what the history endpoint returns - which pins the filter,
  // the cap and the order of what it was given, not the ordering itself. These
  // two shuffle the input so the screen has to do the sorting: same rule, and
  // now the fixture cannot make it true.
  it('sorts by day itself when the months arrive out of order', () => {
    const shuffled = {
      timeline: [
        {
          month: '2026-10',
          events: [{ attemptId: 3, kind: 'submitted', day: '2026-10-04', fraction: 0.4 }],
        },
        {
          month: '2026-12',
          events: [
            { attemptId: 8, kind: 'submitted', day: '2026-12-01', fraction: 0.8 },
            { attemptId: 6, kind: 'expired', day: '2026-11-30', fraction: 0.6 },
          ],
        },
        {
          month: '2026-11',
          events: [
            { attemptId: 5, kind: 'submitted', day: '2026-11-02', fraction: 0.5 },
            { attemptId: 2, kind: 'started', day: '2026-11-28', fraction: null },
          ],
        },
      ],
    }
    expect(reviewableSittings(shuffled).map((s) => s.attemptId)).toEqual([8, 6, 5, 3])
  })

  it('breaks a same-day tie by the later sitting, whatever order it arrived in', () => {
    const sameDay = {
      timeline: [
        {
          month: '2026-12',
          events: [
            { attemptId: 11, kind: 'submitted', day: '2026-12-02', fraction: 0.5 },
            { attemptId: 14, kind: 'submitted', day: '2026-12-02', fraction: 0.7 },
            { attemptId: 12, kind: 'submitted', day: '2026-12-02', fraction: 0.6 },
          ],
        },
      ],
    }
    expect(reviewableSittings(sameDay).map((s) => s.attemptId)).toEqual([14, 12, 11])
  })

  it('caps the newest five after sorting, not the first five it was handed', () => {
    const oldestFirst = {
      timeline: [
        {
          month: '2026-07',
          events: Array.from({ length: 7 }, (_, i) => ({
            attemptId: 100 + i,
            kind: 'submitted',
            day: `2026-07-0${i + 1}`,
            fraction: 0.5,
          })),
        },
        {
          month: '2026-06',
          events: [{ attemptId: 90, kind: 'submitted', day: '2026-06-15', fraction: 0.9 }],
        },
      ],
    }
    expect(reviewableSittings(oldestFirst).map((s) => s.attemptId)).toEqual([
      106, 105, 104, 103, 102,
    ])
  })

  it('has nothing to offer when there is no history', () => {
    expect(reviewableSittings(undefined)).toEqual([])
  })
})

describe('the bare sitting screen', () => {
  it('lists the reviewable sittings with their score and a link into the review', () => {
    const html = renderToStaticMarkup(React.createElement(ExamSittingStudio, { attemptId: null }))
    expect(html).toContain('Your recent sittings')
    expect(html).toContain('href="/exam-sim/sitting?attempt=9"')
    expect(html).toContain('href="/exam-sim/sitting?attempt=5"')
    expect(html).toContain('Review sitting 9')
    expect(html).toContain('67%')
    expect(html).not.toContain('attempt=7')
    expect(html.indexOf('attempt=9')).toBeLessThan(html.indexOf('attempt=5'))
  })
})
