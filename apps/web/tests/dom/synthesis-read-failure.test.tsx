/**
 * A synthesis read that failed is not a graph with no pairs (#2854).
 *
 * The panel set an error string and left the rows empty, so a failed read drew "the suggestions
 * could not be read" and, directly under it, "no pair from different topics shares neighbours
 * right now" - a claim about the person's graph made from a request that never came back. The
 * guard draws the failure with a retry, and the empty sentence only for a read that answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { SynthesisPanel } from '@/components/pages/SynthesisPanel'

let fail = false
let body: unknown = { rows: [], total: 0 }

beforeEach(() => {
  fail = false
  body = { rows: [], total: 0 }
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      fail
        ? new Response(JSON.stringify({ error: 'boom' }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          })
        : new Response(JSON.stringify(body), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const t = (key: string) => key

describe('SynthesisPanel', () => {
  it('says the read failed, and does not also say there are no pairs', async () => {
    fail = true
    render(<SynthesisPanel workspaceId="ws-1" t={t} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('synthesis.empty')).toBeNull()
  })

  it('keeps the empty sentence for a read that answered with nothing', async () => {
    render(<SynthesisPanel workspaceId="ws-1" t={t} />)
    await screen.findByText('synthesis.empty')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
