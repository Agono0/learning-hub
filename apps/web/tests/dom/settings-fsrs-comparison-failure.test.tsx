/**
 * The fsrs comparison line went missing without a word.
 *
 * The section around it draws its heading, its intro and its personalization badge from the
 * settings read, so a failed `/api/fsrs/optimize` left a section that looked complete and silently
 * dropped the comparison it exists to show. Nothing on screen said the read had failed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { UseQueryResult } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as settingsLane } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

import { FsrsComparison, type FsrsStatus } from '@/components/settings/FsrsComparison'

function query(over: Partial<UseQueryResult<FsrsStatus>>) {
  return {
    isError: false,
    error: null,
    data: undefined,
    refetch: vi.fn(),
    ...over,
  } as unknown as UseQueryResult<FsrsStatus>
}

afterEach(cleanup)

describe('the fsrs comparison', () => {
  it('says it could not be read instead of drawing nothing', () => {
    render(
      <FsrsComparison query={query({ isError: true, error: new Error('Request failed (500)') })} />,
    )
    const failure = screen.getByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.fsrsComparison'])
  })

  it('re-reads when the retry is pressed', () => {
    const refetch = vi.fn()
    render(<FsrsComparison query={query({ isError: true, error: new Error('x'), refetch })} />)
    fireEvent.click(screen.getByRole('button'))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('draws the comparison when the read answers', () => {
    render(
      <FsrsComparison
        query={query({
          data: {
            active: { sampleCount: 12, logLoss: 0.31, rmse: 0.08 },
            baseline: { logLoss: 0.35 },
          },
        })}
      />,
    )
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.getByText('12')).toBeTruthy()
    expect(screen.getByText('0.3500')).toBeTruthy()
    // The extraction moved this out of the page for testability, so what the section draws on a
    // good read is pinned here: the same four labels, in the same order, with the same formatting.
    for (const key of [
      'settings.fsrs.metric.spacedTransitions',
      'settings.fsrs.metric.defaultLogLoss',
      'settings.fsrs.metric.activeLogLoss',
      'settings.fsrs.metric.calibrationRmse',
    ]) {
      expect(screen.getByText(settingsLane[key])).toBeTruthy()
    }
    expect(screen.getByText('0.3100')).toBeTruthy()
    expect(screen.getByText('8.00%')).toBeTruthy()
  })

  it('draws nothing when there is no comparison to show', () => {
    const { container } = render(<FsrsComparison query={query({ data: {} })} />)
    expect(container.innerHTML).toBe('')
  })
})
