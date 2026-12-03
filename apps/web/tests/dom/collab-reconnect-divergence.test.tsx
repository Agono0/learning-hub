/**
 * COL-010 rule 7, the last link: the page's session reports what a reconnect found, and the hook that
 * owns the session publishes that counter to the store the status line reads.
 *
 * The session's own behaviour - replaying the server log, taking the server state when the two
 * disagree, counting the divergence - is proved against a real fake server in
 * packages/core/tests/collab-session.test.ts. What is proved here is that `useCollabSession` does not
 * drop the report on its way to the surface: a failed sync, then a sync whose report carries a
 * divergence, and the store holds it afterwards while a later quiet sync does not clear it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'

type SyncAnswer = { report: unknown; changed: never[] } | Error

const answers: SyncAnswer[] = []

vi.mock('../../src/components/collab/collab-client', () => ({
  newReplicaId: () => 'R1',
  opsTransport: () => ({
    push: async () => {},
    pull: async () => ({ ops: [], nextAfter: 0, hasMore: false }),
  }),
  seedPage: async () => {},
}))

vi.mock('../../src/components/collab/live-text', () => ({
  LiveText: class {
    readonly session = { doc: null, lastSeq: 0, queued: 0, divergenceCount: 0 }
    localEdit(): void {}
    async sync(): Promise<unknown> {
      const next = answers.length > 0 ? answers.shift()! : lastAnswer
      lastAnswer = next
      if (next instanceof Error) throw next
      return next
    }
  },
}))

const { useCollabSession } = await import('../../src/components/collab/useCollabSession')
const { pageStatusKey, readCollabStatus } = await import(
  '../../src/components/collab/collab-status-store'
)

function Probe() {
  useCollabSession({ workspaceId: 'w9', pageId: 'p9', enabled: true, onRemoteText: () => {} })
  return null
}

const key = pageStatusKey('w9', 'p9')

const report = (divergence: unknown) => ({
  report: { pushed: 0, pulled: 0, pending: 0, divergence },
  changed: [],
})

/** The last answer given, so a sync after the queue empties repeats it instead of returning nothing. */
let lastAnswer: SyncAnswer = report(null)

describe('a reconnect divergence reaches the status line', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    answers.length = 0
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('publishes the counter and keeps it through a quiet sync after it', async () => {
    answers.push(report(null))
    render(<Probe />)
    // Mount: seed, then the first sync.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(readCollabStatus(key).divergence).toBeNull()

    // A sync fails, and the one after it is the reconnect that found a divergence.
    answers.push(new Error('offline'), report({ diverged: true, counter: 1 }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600)
    })
    expect(readCollabStatus(key).status).toBe('failed')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600)
    })
    expect(readCollabStatus(key).divergence).toEqual({ diverged: true, counter: 1 })

    // A quiet sync afterwards carries the counter forward instead of clearing it.
    answers.push(report(null))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1600)
    })
    expect(readCollabStatus(key).divergence).toEqual({ diverged: true, counter: 1 })
  })
})
