/**
 * The keyboard reorder on /bookmarks (KNW-523 rule 6, spec 04.02 PGS-051 rule 3).
 *
 * Drag is not the only way to move a row any more: two arrows on every row step a bookmark up
 * or down inside its own section, and the group picker on the row changes its group. These
 * tests hold both controls to the payload the drop sends, so the keyboard path and the pointer
 * path cannot drift into two different writes, and they hold the step inside the section: the
 * first row has no up step and the last row has no down step, because a step that crossed the
 * edge would move the bookmark into another group without saying so.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async () => ({ ok: true }))

function bookmark(
  id: string,
  title: string,
  groupId: string | null,
  orderIndex: string,
): Record<string, unknown> {
  return {
    id,
    kind: 'url',
    target: `https://${id}.example`,
    title,
    groupId,
    orderIndex,
    broken: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

const response = () => ({
  ungrouped: [
    bookmark('bm-a1', 'Alpha', null, 'a1'),
    bookmark('bm-a2', 'Beta', null, 'a2'),
    bookmark('bm-a3', 'Gamma', null, 'a3'),
  ],
  groups: [
    {
      id: 'g1',
      name: 'Research',
      orderIndex: 'a1',
      bookmarks: [bookmark('bm-b1', 'Delta', 'g1', 'a1'), bookmark('bm-b2', 'Epsilon', 'g1', 'a2')],
    },
  ],
})

const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/tags')) return { tags: [] }
  if (path.startsWith('/api/pages')) return { pages: [] }
  return response()
})

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [])),
  }
})

import { Bookmarks } from '../../src/components/Bookmarks'

/** Every PATCH this render sent, as the path and the body the drop path also sends. */
function moves(): Array<{ path: string; body: unknown }> {
  return apiSend.mock.calls
    .filter((call) => (call as unknown[])[1] === 'PATCH')
    .map((call) => {
      const [path, , body] = call as unknown as [string, string, unknown]
      return { path, body }
    })
}

function rowOf(title: string): HTMLElement {
  const li = screen.getByText(title).closest('li')
  if (!li) throw new Error(`no row for ${title}`)
  return li as HTMLElement
}

async function openSurface() {
  render(<Bookmarks />)
  await screen.findByText('Alpha')
}

beforeEach(() => {
  apiSend.mockClear()
  apiGet.mockClear()
  window.localStorage.setItem('pages-active-workspace', 'ws1')
})

afterEach(cleanup)

describe('the bookmarks keyboard reorder', () => {
  it('sends, from the down arrow, the same PATCH the drop before a sibling sends', async () => {
    await openSurface()

    // The pointer path: drop Alpha onto Gamma, which lands Alpha before Gamma.
    fireEvent.dragStart(rowOf('Alpha'), { dataTransfer: { effectAllowed: 'move' } })
    fireEvent.dragOver(rowOf('Gamma'))
    fireEvent.drop(rowOf('Gamma'))
    await waitFor(() => expect(moves()).toHaveLength(1))
    const dropped = moves()[0]
    expect(dropped.path).toBe('/api/bookmarks/bm-a1?workspaceId=ws1')
    expect(dropped.body).toEqual({ groupId: null, beforeId: 'bm-a3' })

    apiSend.mockClear()

    // The keyboard path: the down arrow on the same row, which is the same one step.
    fireEvent.click(screen.getAllByRole('button', { name: 'Move down' })[0])
    await waitFor(() => expect(moves()).toHaveLength(1))
    expect(moves()[0].path).toBe(dropped.path)
    expect(moves()[0].body).toEqual(dropped.body)
  })

  it('steps a row up and down inside its section', async () => {
    await openSurface()

    // Down on the first row of the section lands it before the third: one sibling step.
    fireEvent.click(screen.getAllByRole('button', { name: 'Move down' })[0])
    await waitFor(() => expect(moves()).toHaveLength(1))
    expect(moves()[0].body).toEqual({ groupId: null, beforeId: 'bm-a3' })

    apiSend.mockClear()
    await screen.findByText('Alpha')
    fireEvent.click(screen.getAllByRole('button', { name: 'Move up' })[1])
    await waitFor(() => expect(moves()).toHaveLength(1))
    expect(moves()[0].body).toEqual({ groupId: null, beforeId: 'bm-a1' })

    // The last step of a section is the end of that section, which is the payload the drop on
    // the section itself sends: no `beforeId`, no group change.
    apiSend.mockClear()
    await screen.findByText('Alpha')
    fireEvent.click(screen.getAllByRole('button', { name: 'Move down' })[1])
    await waitFor(() => expect(moves()).toHaveLength(1))
    expect(moves()[0].body).toEqual({ groupId: null, beforeId: undefined })
  })

  it('has no step across a section edge, so an arrow never changes a group', async () => {
    await openSurface()

    const ups = screen.getAllByRole('button', { name: 'Move up' }) as HTMLButtonElement[]
    const downs = screen.getAllByRole('button', { name: 'Move down' }) as HTMLButtonElement[]
    // Five rows: Alpha, Beta, Gamma, Delta, Epsilon.
    expect(ups).toHaveLength(5)
    expect(downs).toHaveLength(5)

    expect(ups[0].disabled).toBe(true) // Alpha, first of the ungrouped section
    expect(downs[2].disabled).toBe(true) // Gamma, last of the ungrouped section
    expect(ups[3].disabled).toBe(true) // Delta, first of Research
    expect(downs[4].disabled).toBe(true) // Epsilon, last of Research
    expect(ups[1].disabled).toBe(false)
    expect(downs[1].disabled).toBe(false)

    fireEvent.click(downs[2])
    fireEvent.click(ups[3])
    await Promise.resolve()
    expect(moves()).toHaveLength(0)
  })

  it('changes a group only through the picker, with the payload the header drop sends', async () => {
    await openSurface()

    // The pointer path: drop Alpha on the Research header, which moves it into that group.
    const header = screen.getByRole('heading', { name: 'Research' }).parentElement as HTMLElement
    fireEvent.dragStart(rowOf('Alpha'), { dataTransfer: { effectAllowed: 'move' } })
    fireEvent.dragOver(header)
    fireEvent.drop(header)
    await waitFor(() => expect(moves()).toHaveLength(1))
    const dropped = moves()[0]
    expect(dropped.body).toEqual({ groupId: 'g1' })

    apiSend.mockClear()
    await screen.findByText('Alpha')

    // The keyboard path: the picker on the same row, which says the group change out loud.
    const pickers = screen.getAllByLabelText('Group', { selector: 'select' })
    fireEvent.change(pickers[0], { target: { value: 'g1' } })
    await waitFor(() => expect(moves()).toHaveLength(1))
    expect(moves()[0].path).toBe(dropped.path)
    expect(moves()[0].body).toEqual(dropped.body)
  })
})
