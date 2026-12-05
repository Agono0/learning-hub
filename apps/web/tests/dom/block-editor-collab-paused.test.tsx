/**
 * COL-010 rule 8: co-editing is off for a page whose history is being restored, with a stated reason.
 *
 * The switch is the workspace's, so the page cannot turn it off; it holds the session off for the
 * restore and says why. This drives the editor itself: the workspace live flag reads as ON, and the
 * only difference between the two cases is the pause, so a passing pair proves the pause is what stops
 * the session rather than the flag happening to be off.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const blocks = [
  {
    id: 'b1',
    pageId: 'p1',
    parentId: null,
    type: 'paragraph',
    text: [{ t: 'hello' }],
    props: {},
    position: 'V',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  },
]

vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: vi.fn(async () => blocks),
  sendBlockOps: vi.fn(async () => blocks),
}))

/** The workspace switch reads as on, so the pause is the only thing that can turn the session off. */
vi.mock('@/components/collab/collab-client', () => ({
  fetchLive: vi.fn(async () => ({ live: true })),
  putLive: vi.fn(async (_w: string, live: boolean) => ({ live })),
}))

let sessionEnabled: boolean | null = null
let cursorsEnabled: boolean | null = null

vi.mock('@/components/collab/useCollabSession', () => ({
  useCollabSession: (opts: { enabled?: boolean }) => {
    sessionEnabled = opts.enabled ?? null
    return { status: 'on', localEdit: () => {} }
  },
}))

vi.mock('@/components/collab/useRemoteCursors', () => ({
  useRemoteCursors: (opts: { enabled?: boolean }) => {
    cursorsEnabled = opts.enabled ?? null
    return { cursors: [], self: 'me' }
  },
}))

const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')

afterEach(cleanup)

describe('a page whose history is being restored', () => {
  it('runs the live session while nothing is being restored', async () => {
    render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(sessionEnabled).toBe(true))
    expect(cursorsEnabled).toBe(true)
  })

  it('stops the session and the cursor channel while the restore is in flight', async () => {
    render(<BlockEditor pageId="p1" workspaceId="w1" collabPaused />)
    await waitFor(() => expect(sessionEnabled).toBe(false))
    expect(cursorsEnabled).toBe(false)
  })
})
