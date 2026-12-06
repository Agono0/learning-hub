/**
 * What the Max Focus history panel says when the read fails (#3424).
 *
 * On main the panel printed `(history.error as Error).message`, and the transport builds that
 * message out of the response body: the error field, else the message field, the detail appended,
 * a non-JSON body sliced to 300 characters, else `Request failed (<status>)`. So a reader whose
 * history did not load was shown a sentence about the transport - `Request failed (500)`,
 * `{"error":"db_unavailable"}` - on a page whose every other panel says a sentence in their own
 * language.
 *
 * The panel now goes through the same helper as the focus page's history panel, which is built from
 * the error's classification and never from its message, and which speaks the reader's language
 * when it is given a catalog key.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: transport.get }
})

import { MaxFocusSessionHistory } from '../../src/components/MaxFocusSessionHistory'
import { loadFailureText } from '../../src/lib/load-failure'

/** A message the transport would produce from a server that answered with a JSON error. */
const RAW = 'db_unavailable: the history table is not reachable (Request failed (503))'

function mount() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MaxFocusSessionHistory />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  transport.get.mockReset()
  transport.get.mockRejectedValue(new Error(RAW))
})

afterEach(cleanup)

const body = () => document.body.textContent ?? ''

describe('MaxFocusSessionHistory when the read fails', () => {
  it('says a sentence instead of printing the transport message', async () => {
    mount()
    const sentence = loadFailureText(new Error(RAW), 'failure.what.history')
    await waitFor(() => expect(body()).toContain(sentence))
    expect(body()).not.toContain('db_unavailable')
    expect(body()).not.toContain('Request failed (503)')
  })

  it('speaks Arabic on an Arabic page', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    mount()
    await waitFor(() => expect(body()).toMatch(/[\u0600-\u06FF]/))
    // Nothing of the raw reason survives, in either language.
    expect(body()).not.toContain('db_unavailable')
    expect(body()).not.toContain('Request failed (503)')
  })
})
