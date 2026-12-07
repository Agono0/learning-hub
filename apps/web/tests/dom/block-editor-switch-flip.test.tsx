/**
 * rules-of-hooks: the block editor's build switch (NEXT_PUBLIC_BLOCKS_EDITOR) used to gate an early
 * return that sat above ten hook calls. React counts hooks per render, so a render where the switch
 * read off and the next where it read on (or the reverse) threw "Rendered fewer hooks than expected"
 * and took the component down. The default state, switch on, never showed it.
 *
 * This renders the editor with the switch on, flips it off and re-renders the same mounted
 * component, then flips it back, and asserts it renders every time. It also pins what the switch now
 * controls: the live session stays off and the workspace flag is not read while the editor is off.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'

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

const fetchLive = vi.fn(async (_w: string) => ({ live: true }))
vi.mock('@/components/collab/collab-client', () => ({
  fetchLive: (w: string) => fetchLive(w),
  putLive: vi.fn(async (_w: string, live: boolean) => ({ live })),
}))

let sessionEnabled: boolean | null = null
vi.mock('@/components/collab/useCollabSession', () => ({
  useCollabSession: (opts: { enabled?: boolean }) => {
    sessionEnabled = opts.enabled ?? null
    return { status: 'on', localEdit: () => {} }
  },
}))
vi.mock('@/components/collab/useRemoteCursors', () => ({
  useRemoteCursors: () => ({ cursors: [], self: 'me', report: () => {} }),
}))

const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')

const KEY = 'NEXT_PUBLIC_BLOCKS_EDITOR'
const saved = process.env[KEY]

beforeEach(() => {
  fetchLive.mockClear()
  sessionEnabled = null
})
afterEach(() => {
  cleanup()
  if (saved === undefined) delete process.env[KEY]
  else process.env[KEY] = saved
})

describe('the block editor when its build switch flips between renders', () => {
  it('survives on -> off -> on without a hook-count error', async () => {
    delete process.env[KEY]
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container, rerender } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())

    process.env[KEY] = '0'
    expect(() => rerender(<BlockEditor pageId="p1" workspaceId="w1" revision={1} />)).not.toThrow()
    expect(container.querySelector('textarea')).toBeNull()
    expect(container.querySelector('[role="status"]')).not.toBeNull()

    delete process.env[KEY]
    expect(() => rerender(<BlockEditor pageId="p1" workspaceId="w1" revision={2} />)).not.toThrow()
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())

    const hookErrors = errors.mock.calls.filter((c) =>
      String(c[0]).match(/Rendered (fewer|more) hooks|change in the order of Hooks/),
    )
    expect(hookErrors).toEqual([])
    errors.mockRestore()
  })

  it('survives off -> on', async () => {
    process.env[KEY] = '0'
    const { container, rerender } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    expect(container.querySelector('[role="status"]')).not.toBeNull()

    delete process.env[KEY]
    expect(() => rerender(<BlockEditor pageId="p1" workspaceId="w1" revision={1} />)).not.toThrow()
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())
  })

  it('does not read the live flag or start a session while the editor is off', async () => {
    process.env[KEY] = '0'
    render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(fetchLive).not.toHaveBeenCalled()
    expect(sessionEnabled).toBe(false)
  })
})
