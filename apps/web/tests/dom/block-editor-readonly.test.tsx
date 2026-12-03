/**
 * COL-010 rule 3: a client that is read-only cannot send operations.
 *
 * The rule has a server half (the ops route answers 403) and a client half: a viewer's rows must not
 * accept typing, because the words would be a local edit the save then refuses. This drives the real
 * editor through its real data path - the blocks arrive from fetchPageBlocks, not from a prop - and
 * checks the field itself, since undo and redo being disabled is not the same as the field refusing
 * input.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

vi.mock('@/lib/blocks-api', () => {
  const runs = [{ text: 'hello' }]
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
  return {
    fetchPageBlocks: vi.fn(async () => blocks),
    sendBlockOps: vi.fn(async () => blocks),
  }
})

const { BlockEditor } = await import('../../src/components/pages/blocks/BlockEditor')

afterEach(cleanup)

const field = async (container: HTMLElement): Promise<HTMLTextAreaElement> => {
  await waitFor(() => expect(container.querySelector('textarea')).not.toBeNull())
  return container.querySelector('textarea') as HTMLTextAreaElement
}

describe('a read-only page in the block editor', () => {
  it('renders the row field read-only when the caller may not write', async () => {
    const { container } = render(
      <BlockEditor pageId="p1" workspaceId="w1" readOnly />,
    )
    expect((await field(container)).readOnly).toBe(true)
  })

  it('leaves the row editable when the caller may write', async () => {
    const { container } = render(<BlockEditor pageId="p1" workspaceId="w1" />)
    expect((await field(container)).readOnly).toBe(false)
  })
})
