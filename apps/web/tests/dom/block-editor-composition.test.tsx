/**
 * COL-010 rule 6: a block locked by an in-flight local composition buffers remote edits until
 * composition ends, then applies them in order.
 *
 * The existing gate test builds the gate itself and pushes into it, which proves the buffer works and
 * nothing about the editor. This drives the real editor: the session hook is the only thing replaced,
 * so the path under test is BlockEditor's own - its composition handlers, its gate, and the
 * receiveRemoteText it hands the session - and the field's value is read after each step.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'

const runs = [{ t: 'hello' }]
const blocks = [
  {
    id: 'b1',
    pageId: 'p1',
    parentId: null,
    type: 'paragraph',
    text: runs,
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

/** The session's remote-text channel, captured so the test can deliver a remote edit. */
let deliver: ((change: { blockId: string; text: string }) => void) | null = null

vi.mock('@/components/collab/useCollabSession', () => ({
  useCollabSession: (opts: { onRemoteText?: (c: { blockId: string; text: string }) => void }) => {
    deliver = opts.onRemoteText ?? null
    return { status: 'on', localEdit: () => {} }
  },
}))

const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')

afterEach(cleanup)

describe('a remote edit arriving mid-composition', () => {
  it('waits for composition to end, then lands', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())
    const field = container.querySelector('textarea') as HTMLTextAreaElement
    expect(field.value).toBe('hello')

    fireEvent.compositionStart(field)
    act(() => deliver?.({ blockId: 'b1', text: 'remote words' }))
    // Held: writing into the field now would cancel the composition and lose what is being typed.
    expect(field.value).toBe('hello')

    fireEvent.compositionEnd(field)
    await waitFor(() => expect(field.value).toBe('remote words'))
  })
})
