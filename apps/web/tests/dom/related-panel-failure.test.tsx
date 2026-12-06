/**
 * A rejected related-items request and an index that has not seen the item are two different
 * answers. Both used to set `notFound`, so a dead connection told the person to go and build an
 * index they had already built. What this proves: the two paths end in two different states.
 * What it does not prove: styling.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const send = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', () => ({ apiSend: send }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

import { RelatedPanel } from '@/ui/RelatedPanel'

const INDEX_HINT = "Semantic index hasn't seen this item yet"
const FAILURE = 'Related items could not be loaded'

afterEach(() => {
  cleanup()
  send.mockReset()
})

describe('related items', () => {
  it('says the index has not seen the item when the server answers found:false', async () => {
    send.mockResolvedValue({ ok: true, found: false, hits: [] })
    render(<RelatedPanel kind="note" refId={1} />)
    await waitFor(() => expect(screen.getByText(new RegExp(INDEX_HINT))).toBeTruthy())
    expect(screen.queryByText(new RegExp(FAILURE))).toBeNull()
  })

  it('says the request failed when the server never answered', async () => {
    send.mockRejectedValue(new Error('Failed to fetch'))
    render(<RelatedPanel kind="note" refId={1} />)
    await waitFor(() => expect(screen.getByText(new RegExp(FAILURE))).toBeTruthy())
    expect(screen.queryByText(new RegExp(INDEX_HINT))).toBeNull()
  })
})
