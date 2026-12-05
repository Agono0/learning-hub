/**
 * A refused drop on the database board reports an error instead of losing the card.
 *
 * This renders the board, moves a card with its column picker (the same `move` path a drop takes),
 * makes the write reject, and checks that an alert appears and the card is still on the board.
 * It does not name the catalog key or the helper that words the failure, so a rewording or a
 * renamed key does not break it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DatabaseBoard } from '../../src/components/databases/DatabaseBoard'

const group = { id: 'status', name: 'Status', type: 'select', deletedAt: null }
const database = { properties: [group] }
const view = { config: { groupBy: 'status' } }
const card = { id: 'r1', pageId: 'p1', title: 'Fractions', values: { status: 'todo' } }
const result = {
  rows: [card],
  groups: [
    { key: 'todo', label: 'To do', rowIds: ['r1'] },
    { key: 'done', label: 'Done', rowIds: [] },
  ],
}

function renderBoard(edit: (rowId: string, propertyId: string, value: unknown) => Promise<void>) {
  return render(
    <DatabaseBoard
      database={database as never}
      view={view as never}
      result={result as never}
      edit={edit as never}
    />,
  )
}

afterEach(cleanup)

describe('database board drag', () => {
  it('reports a refused drop instead of losing the card', async () => {
    const edit = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    renderBoard(edit)
    expect(screen.queryByRole('alert')).toBeNull()

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'done' } })

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(edit).toHaveBeenCalledWith('r1', 'status', 'done')
    expect((screen.getByRole('alert').textContent ?? '').trim().length).toBeGreaterThan(0)
    expect(screen.getByText('Fractions')).toBeTruthy()
  })

  it('shows no alert when the move is accepted', async () => {
    const edit = vi.fn().mockResolvedValue(undefined)
    renderBoard(edit)

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'done' } })

    await waitFor(() => expect(edit).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
