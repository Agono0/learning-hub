/**
 * COL-010: a remote op that lands on a divider row must persist, not throw.
 *
 * The row ref table holds whatever element a row rendered: a textarea for a text row, a focusable div
 * for a divider. The remote-text path used to read `value` and `selectionStart` off that element and
 * call `setSelectionRange` on it, so a remote edit arriving on a divider row threw inside the handler
 * and the merged text was neither written nor persisted - the author kept their own copy, the other
 * person never received the edit, and nothing raised. This mounts the real editor with a divider row
 * and delivers the op through the session's own remote-text channel, so the path under test is
 * BlockEditor's handler and not a copy of it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'

const paragraph = {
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
}

const divider = {
  id: 'd1',
  pageId: 'p1',
  parentId: null,
  type: 'divider',
  text: [],
  props: {},
  position: 'W',
  createdAt: 2,
  updatedAt: 2,
  deletedAt: null,
}

const blocks = [paragraph, divider]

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
const { sendBlockOps } = await import('@/lib/blocks-api')

afterEach(() => {
  cleanup()
  vi.mocked(sendBlockOps).mockClear()
})

describe('a remote edit arriving on a divider row', () => {
  it('persists the merged text instead of throwing on the row element', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(container.querySelector('[role="separator"]')).not.toBeNull())
    await waitFor(() => expect(deliver).not.toBeNull())

    // The divider is on screen but has no text field, so the op has nowhere to be typed and has to
    // be saved straight away. Before the fix this call threw and nothing was saved.
    act(() => deliver?.({ blockId: 'd1', text: 'words for a divider' }))

    await waitFor(() => expect(sendBlockOps).toHaveBeenCalled())
    const ops = vi.mocked(sendBlockOps).mock.calls[0]![2] as {
      kind: string
      id: string
      text: unknown
    }[]
    expect(ops).toHaveLength(1)
    expect(ops[0]!.kind).toBe('update')
    expect(ops[0]!.id).toBe('d1')
    expect(JSON.stringify(ops[0]!.text)).toContain('words for a divider')
  })

  it('still writes a remote edit into a text row', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())
    const field = container.querySelector('textarea') as HTMLTextAreaElement

    act(() => deliver?.({ blockId: 'b1', text: 'remote words' }))
    await waitFor(() => expect(field.value).toBe('remote words'))
  })
})
