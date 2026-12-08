/**
 * The trend panel when two sittings can be compared but neither carries a score.
 *
 * `comparable` and a delta are different questions: two paper sittings make a trend comparable,
 * while the change between them needs two scored fractions, and a sitting that is still open has
 * none. The panel used to render the change unconditionally under the comparable guard, so this
 * case had no answer to show. It answers with the same mark the section rows use for a change they
 * cannot compute.
 *
 * What this proves: the overall line shows the missing-change mark when there is no delta, and the
 * change itself when there is one. What it does not prove: any styling. This is a DOM render.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { TrendPanel } from '@/components/exam-profiles/ExamAttemptInsights'
import type { AttemptTrend, TrendPoint } from '@learning-hub/core/exam-profiles/trend'

afterEach(cleanup)

type T = Parameters<typeof TrendPanel>[0]['t']

/** The keys the panel asks for, with the values it passes, so the assertions read the same. */
const t = ((key: string, vars?: Record<string, unknown>) =>
  vars ? `${key} ${JSON.stringify(vars)}` : key) as unknown as T

const point = (attemptId: number, fraction: number | null): TrendPoint => ({
  attemptId,
  startedAt: `2026-01-0${attemptId}T10:00:00.000Z`,
  fraction,
  passed: fraction === null ? null : fraction >= 0.5,
  sections: {},
  medianMs: null,
  changedAnswers: 0,
  drill: false,
})

const trend = (overallDelta: number | null, fractions: (number | null)[]): AttemptTrend => ({
  points: fractions.map((fraction, i) => point(i + 1, fraction)),
  sections: [],
  overallDelta,
  comparable: true,
  drillsExcluded: 0,
  timedPoints: 0,
})

describe('the overall change line', () => {
  it('shows the missing-change mark when two sittings carry no delta', () => {
    // The older sitting is scored and the newer one is still open, so there is nothing to compare.
    render(<TrendPanel trend={trend(null, [0.4, null])} t={t} arabicUi={false} />)
    expect(screen.getByTestId('exam-trend-overall').textContent).toBe('exam.insights.trendNoDelta')
  })

  it('shows the change when there is one', () => {
    render(<TrendPanel trend={trend(0.05, [0.4, 0.45])} t={t} arabicUi={false} />)
    const line = screen.getByTestId('exam-trend-overall').textContent ?? ''
    expect(line).toContain('exam.insights.trendDelta')
    expect(line).toContain('"value":5')
  })
})
