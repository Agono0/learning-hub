/**
 * `RelatedPanel` renders two different situations: a request that never answered, and an index that
 * has not seen the item. Both used to render the second sentence, which sends the reader to Settings
 * to build an index that may already exist (#5053). These tests hold the two apart.
 */
import React from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const apiSend = vi.fn()

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiSend: (...args: unknown[]) => apiSend(...args) }
})
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

import { RelatedPanel } from '../../src/ui/RelatedPanel'

afterEach(() => {
  cleanup()
  apiSend.mockReset()
})

describe('RelatedPanel', () => {
  it('says the read failed when the request rejects, and does not claim the index is empty', async () => {
    apiSend.mockRejectedValueOnce(new Error('offline'))
    render(<RelatedPanel kind="note" refId={1} />)
    await waitFor(() => expect(screen.getByText(/The search did not finish/)).toBeTruthy())
    expect(screen.queryByText(/has not seen this item yet/)).toBeNull()
  })

  it('keeps the index hint for a real found: false', async () => {
    apiSend.mockResolvedValueOnce({ ok: true, found: false, hits: [] })
    render(<RelatedPanel kind="note" refId={1} />)
    await waitFor(() => expect(screen.getByText(/has not seen this item yet/)).toBeTruthy())
    expect(screen.queryByText(/The search did not finish/)).toBeNull()
  })
})
