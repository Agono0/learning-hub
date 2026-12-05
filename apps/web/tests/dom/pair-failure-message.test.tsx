/**
 * The pairing page after the fix: a lockout says how long the wait is, and the "you are paired"
 * line paints before the redirect that replaces the document.
 *
 * Both assertions fail on the old code. The 429 branch printed the same sentence whatever the route
 * sent, even though the route puts the wait in `Retry-After` and the transport parses it into
 * `retryAfterMs`; and `setDone(true)` sat one line above `window.location.assign('/')`, so the
 * `l5auth.done` status never reached a reader.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { HubApiError } from '../../src/lib/transport'
import { en as pairLaneEn } from '@learning-hub/core/i18n/catalogs/lanes/l5-owner-auth'
import { pairFailureMessage } from '../../src/lib/pair-failure'
import PairPage from '../../app/pair/page'

async function submitOnce() {
  render(<PairPage />)
  const [code] = screen.getAllByRole('textbox')
  fireEvent.change(code, { target: { value: 'ABCD123456' } })
  fireEvent.click(screen.getByRole('button'))
  return screen.findByRole('alert')
}

describe('the pairing page states the wait a lockout carries', () => {
  beforeEach(() => {
    cleanup()
    apiSend.mockReset()
  })

  it('shows the seconds the server sent with a 429', async () => {
    apiSend.mockRejectedValueOnce(
      new HubApiError(429, 'too many attempts', undefined, 'pair_locked', 45_000),
    )
    const alert = await submitOnce()
    expect(alert.textContent).toContain('45')
  })

  it('falls back to the plain lockout sentence when no wait was sent', async () => {
    apiSend.mockRejectedValueOnce(new HubApiError(429, 'too many attempts'))
    const alert = await submitOnce()
    expect(alert.textContent).toMatch(/Too many attempts/)
    expect(alert.textContent).not.toMatch(/\d/)
  })
})

describe('pairFailureMessage', () => {
  const t = (key: string, params?: Record<string, string | number>) =>
    params ? `${key}:${JSON.stringify(params)}` : key

  it('reads the wait off the failure, in whole seconds', () => {
    expect(pairFailureMessage({ status: 429, retryAfterMs: 45_000 }, t)).toBe(
      'l5auth.error.lockedWithWait:{"seconds":45}',
    )
    expect(pairFailureMessage({ status: 429, retryAfterMs: 1_500 }, t)).toBe(
      'l5auth.error.lockedWithWait:{"seconds":2}',
    )
  })

  it('keeps the other three refusals where they were', () => {
    expect(pairFailureMessage({ status: 429 }, t)).toBe('l5auth.error.locked')
    expect(pairFailureMessage({ status: 409 }, t)).toBe('l5auth.error.owner')
    expect(pairFailureMessage(new Error('offline'), t)).toBe('l5auth.error.network')
    expect(pairFailureMessage({ status: 400, code: 'pair_used' }, t)).toBe('l5auth.error.bad')
  })
})

describe('the success line is on screen when the load starts', () => {
  beforeEach(() => {
    cleanup()
    apiSend.mockReset()
  })

  it('paints the paired sentence before the redirect replaces the document', async () => {
    let statusAtNavigation: string | null = null
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {
      statusAtNavigation = document.querySelector('[role="status"]')?.textContent ?? null
    })
    try {
      apiSend.mockResolvedValueOnce({})
      render(<PairPage />)
      const [code] = screen.getAllByRole('textbox')
      fireEvent.change(code, { target: { value: 'ABCD123456' } })
      fireEvent.click(screen.getByRole('button'))

      await waitFor(() => expect(assign).toHaveBeenCalledWith('/'), { timeout: 5_000 })
      // The sentence comes from the lane catalog, not typed here.
      expect(statusAtNavigation).toContain(pairLaneEn['l5auth.done']!)
    } finally {
      assign.mockRestore()
    }
  })
})
