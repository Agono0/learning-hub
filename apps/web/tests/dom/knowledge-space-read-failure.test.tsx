/**
 * The knowledge-space studio's spaces read, when it fails (#5662 census).
 *
 * The read logged to the console and left an empty list, which is exactly what a studio with
 * nothing in it looks like: the person was told nothing at all. This harness mounts the studio
 * with a rejecting transport, which is the only place that failure exists.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

const get = vi.fn()
const send = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => get(...args),
  apiSend: (...args: unknown[]) => send(...args),
}))

import { KnowledgeSpaceStudio } from '../../src/components/KnowledgeSpaceStudio'

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  send.mockReset()
  send.mockResolvedValue({ success: false })
})
afterEach(cleanup)

describe('the knowledge-space studio', () => {
  it('says the spaces did not load instead of drawing an empty studio', async () => {
    get.mockRejectedValue(new Error('offline'))
    render(<KnowledgeSpaceStudio />)
    await act(async () => {
      await Promise.resolve()
    })

    const failure = screen.queryByTestId('localized-load-failure')
    expect(failure?.textContent ?? '').toMatch(/couldn't load the knowledge spaces/i)
  })

  it('draws no failure when the read answered with nothing', async () => {
    get.mockResolvedValue({ success: true, spaces: [] })
    render(<KnowledgeSpaceStudio />)
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
