/**
 * A lost thread is deleted in two steps, not one (PGS-311, #2473 C4).
 *
 * The panel's own empty state says a thread "is never deleted on its own", and
 * `DELETE /api/comments/:id` does not give it back. So the button names what will
 * happen before it happens, and the second press is the one that deletes.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { OrphanPanelRow } from '@/components/comments/OrphanReviewPanel'

import { OrphanReviewPanel } from '@/components/comments/OrphanReviewPanel'

const row: OrphanPanelRow = {
  threadId: 't1',
  pageId: 'p1',
  pageTitle: 'Field notes',
  view: {
    quote: 'the sentence the edit removed',
    actions: [],
  } as unknown as OrphanPanelRow['view'],
  candidates: [],
  selected: null,
}

afterEach(cleanup)

describe('OrphanReviewPanel delete', () => {
  it('asks before it deletes', () => {
    const onDelete = vi.fn()
    render(
      <OrphanReviewPanel
        orphans={[row]}
        onPick={() => {}}
        onReanchor={() => {}}
        onDelete={onDelete}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Delete thread/ }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Delete it for good/ })).toBeTruthy()
  })

  it('deletes on the second press', () => {
    const onDelete = vi.fn()
    render(
      <OrphanReviewPanel
        orphans={[row]}
        onPick={() => {}}
        onReanchor={() => {}}
        onDelete={onDelete}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Delete thread/ }))
    fireEvent.click(screen.getByRole('button', { name: /Delete it for good/ }))
    expect(onDelete).toHaveBeenCalledWith('t1')
  })

  it('lets the reader back out', () => {
    const onDelete = vi.fn()
    render(
      <OrphanReviewPanel
        orphans={[row]}
        onPick={() => {}}
        onReanchor={() => {}}
        onDelete={onDelete}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Delete thread/ }))
    fireEvent.click(screen.getByRole('button', { name: /Keep it/ }))
    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Delete thread/ })).toBeTruthy()
  })
})
