/**
 * A library read that failed is not a library with nothing to clear (#2995).
 *
 * `ReadingPrivacyPanel` caught the rejection from `/api/reading` and wrote `[]`, the same value a
 * successful read with no sources leaves, so the retention preview said a run would remove nothing
 * on a request that never came back. The guard keeps the two apart: the failure is drawn as a
 * failure with a retry, and the preview is kept for a read that answered.
 *
 * The panel only reads for itself when the page hands it no list, so the third case proves the
 * handed-over path still reads nothing at all.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { ReadingPrivacyPanel } from '@/components/reading/ReadingPrivacyPanel'

let fail = false
let calls: string[] = []

beforeEach(() => {
  fail = false
  calls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(typeof input === 'string' ? input : (input as Request).url)
      calls.push(url)
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ sources: [] }), {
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

describe('ReadingPrivacyPanel retention preview', () => {
  it('says the library read failed instead of saying a run would remove nothing', async () => {
    fail = true
    render(<ReadingPrivacyPanel />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('keeps the preview for a read that answered with no sources', async () => {
    render(<ReadingPrivacyPanel />)
    await screen.findByRole('status')
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('reads nothing when the page hands it the list', async () => {
    render(<ReadingPrivacyPanel sources={[]} />)
    await screen.findByRole('status')
    expect(calls.filter((url) => url.includes('/api/reading'))).toHaveLength(0)
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
