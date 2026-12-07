/**
 * An update queue that failed to read is not a marketplace with nothing to update (#2854).
 *
 * The read caught every rejection and wrote `[]` for both lists, and the view returns null when
 * both are empty, so a failed read drew nothing at all: no queue, no sentence, no way to ask
 * again. The guard draws the failure and offers the read again, and keeps the "nothing queued"
 * silence for a read that answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { UpdateQueuePanel } from '@/components/marketplace/UpdateQueuePanel'

let calls = 0

beforeEach(() => {
  calls = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      calls += 1
      return new Response(JSON.stringify({ error: 'boom' }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const t = (key: string) => key

describe('UpdateQueuePanel', () => {
  it('says the read failed instead of drawing nothing', async () => {
    const { container } = render(<UpdateQueuePanel t={t} />)
    await screen.findByTestId('localized-load-failure')
    expect(container.querySelector('[data-testid="update-queue"]')).toBeNull()
  })

  it('reads again when the retry is pressed', async () => {
    render(<UpdateQueuePanel t={t} />)
    await screen.findByTestId('localized-load-failure')
    const before = calls
    fireEvent.click(screen.getByRole('button'))
    await waitForCalls(before + 1)
    expect(calls).toBeGreaterThan(before)
  })
})

/** The retry runs the read again; nothing else has to be true for it to count. */
async function waitForCalls(target: number) {
  for (let i = 0; i < 60 && calls < target; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}
