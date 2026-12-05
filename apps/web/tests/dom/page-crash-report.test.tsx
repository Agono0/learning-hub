/**
 * A page that throws must reach the crash report, not just the console.
 *
 * `app/error.tsx` is the boundary that catches the common crash - any page or nested layout under
 * the root layout. On main it logged to the console and to `appLog.crash`, which is an in-memory
 * ring that dies with the tab and carries the error name only, and it never called `reportCrash`,
 * so a page crash was invisible to whoever maintains the app and the member was never offered the
 * report. The shell boundary (`GlobalErrorBoundary`) already had the seam; this holds the page
 * boundary to the same one, in both directions of `privacy.crash-reports.mode`.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { crashCopy } from '@learning-hub/core/crash-client'

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

import ErrorPage from '../../app/error'
import GlobalError from '../../app/global-error'
import { dismissPendingCrash, pendingCrash } from '@/lib/telemetry'

/** The crash mode is a per-device setting; the store reads it straight out of localStorage. */
function setMode(mode: 'review' | 'automatic' | 'off') {
  window.localStorage.setItem('privacy.crash-reports.mode', JSON.stringify(mode))
}

afterEach(() => {
  cleanup()
  dismissPendingCrash()
  window.localStorage.clear()
})

describe('a page crash', () => {
  it('parks a report and asks the member in review mode', async () => {
    setMode('review')
    render(<ErrorPage error={new Error('a page crashed while rendering')} reset={() => {}} />)

    // The prompt is the same one the shell boundary draws, so the words come from the same copy.
    await screen.findByText(crashCopy('en').title)
    expect(pendingCrash()?.input.component).toBe('app/error')
    expect(pendingCrash()?.input.errorMessage).toContain('a page crashed while rendering')
  })

  it('parks nothing and asks nothing when the mode is off', () => {
    setMode('off')
    render(<ErrorPage error={new Error('another page crashed while rendering')} reset={() => {}} />)

    // The recovery panel still renders - the member is not left with a blank page either way.
    expect(screen.getByText('Something went wrong')).toBeTruthy()
    expect(pendingCrash()).toBeNull()
    expect(screen.queryByText(crashCopy('en').title)).toBeNull()
  })

  it('parks a report from the last-resort boundary, which had no logging at all', async () => {
    setMode('review')
    render(<GlobalError error={new Error('the root layout crashed')} reset={() => {}} />)

    await waitFor(() => expect(pendingCrash()?.input.component).toBe('app/global-error'))
  })
})
