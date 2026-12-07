/**
 * An audit summary that failed to read is not a screen with nothing on it (#2854).
 *
 * `refresh` caught every rejection, left `summary` null, and the component returned null for it -
 * so a failed read, a read still in flight, and a reader who may not see the panel were all the
 * same blank space, with no way to ask again. The guard draws the failure with a retry and keeps
 * the blank space for the read that has not answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { AuditIntegrityPanel } from '@/components/AuditIntegrityPanel'

let fail = false

beforeEach(() => {
  fail = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      const path = String(input)
      const body = path.includes('/filters')
        ? { filters: [] }
        : {
            retentionDays: 30,
            lastVerify: null,
            denials: { count: 0, capabilities: [], latestAt: null },
          }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const props = {
  workspaceId: 'ws-1',
  viewerId: 'm-1',
  filter: {},
  onApply: () => {},
}

describe('AuditIntegrityPanel', () => {
  it('says the read failed instead of drawing nothing', async () => {
    fail = true
    render(<AuditIntegrityPanel {...props} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry'] })).toBeTruthy()
  })

  it('draws the panel when the read answered', async () => {
    const { container } = render(<AuditIntegrityPanel {...props} />)
    await waitFor(() => expect(container.querySelector('section')).toBeTruthy())
    expect(container.querySelector('[data-testid="localized-load-failure"]')).toBeNull()
  })
})
