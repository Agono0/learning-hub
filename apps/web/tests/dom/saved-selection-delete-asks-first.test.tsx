/**
 * A saved selection used to go on one click: the row's Delete button called the mutation directly
 * (#5067). It now asks first through the app's own confirm gate.
 *
 * This is the interaction, not the source shape: it renders the screen, presses the row button, and
 * checks that nothing is deleted until the question is answered yes - and that answering no leaves
 * the row alone.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { en as l11b } from '@learning-hub/core/i18n/catalogs/lanes/l11b-saved-selections'
import { LEGACY_EN as legacyEn } from '@learning-hub/core/i18n/catalogs/legacy-en'

/** The row button's label and the question's two answers, as the catalogs spell them. */
const DELETE = l11b['l11b.selection.delete']
const CANCEL = legacyEn['vault.files.cancel']

const ROW = {
  id: 7,
  name: 'Deck A',
  query: { q: 'tag:deck-a' },
  description: [{ key: 'l11b.selection.count', values: { n: 12 } }],
}

const { get, send } = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: send }))

import { SavedSelections } from '../../src/components/study-session/SavedSelections'

const deletes = () => send.mock.calls.filter((call) => call[1] === 'DELETE')

afterEach(cleanup)

describe('a saved selection asks before it goes (#5067)', () => {
  it('the row button opens a question and deletes nothing until it is answered', async () => {
    get.mockReset()
    send.mockReset()
    get.mockResolvedValue({ selections: [ROW] })
    send.mockResolvedValue({})

    render(<SavedSelections applied={null} />)
    const row = await screen.findByText(ROW.name)

    fireEvent.click(within(row.closest('li') as HTMLElement).getByRole('button', { name: DELETE }))

    const dialog = await screen.findByRole('alertdialog')
    expect(deletes()).toHaveLength(0)

    fireEvent.click(within(dialog).getByRole('button', { name: DELETE }))

    await waitFor(() => expect(deletes()).toHaveLength(1))
    expect(deletes()[0][0]).toBe(`/api/selections/${ROW.id}`)
  })

  it('answering no leaves the row in place', async () => {
    get.mockReset()
    send.mockReset()
    get.mockResolvedValue({ selections: [ROW] })
    send.mockResolvedValue({})

    render(<SavedSelections applied={null} />)
    const row = await screen.findByText(ROW.name)

    fireEvent.click(within(row.closest('li') as HTMLElement).getByRole('button', { name: DELETE }))
    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: CANCEL }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(deletes()).toHaveLength(0)
    expect(screen.getByText(ROW.name)).toBeTruthy()
  })
})
