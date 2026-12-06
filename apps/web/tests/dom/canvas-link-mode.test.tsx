/**
 * /canvas link mode: "Connect two items" writes an edge between the two cards the reader picks, and
 * a canvas that already holds an edge which never joined two cards loads without it.
 *
 * Before this, arming link mode stored the sentinel 'pending' and the first card click wrote it as
 * the edge's source: every edge the page could make ran from "pending" to a real card, the second
 * pick never happened, and the API wrote the row verbatim. The API now refuses such an edge, so the
 * page also drops one on load rather than handing the reader a save that cannot succeed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { canvases, sends } = vi.hoisted(() => ({
  sends: [] as unknown[][],
  canvases: [
    {
      id: 1,
      title: 'Test canvas',
      items: [
        { id: 'it-1', kind: 'note' as const, text: 'first card', x: 100, y: 100, w: 200 },
        { id: 'it-2', kind: 'note' as const, text: 'second card', x: 400, y: 100, w: 200 },
      ],
      edges: [] as unknown[],
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      // A row written before the fix: one real edge, one whose source is the old sentinel.
      id: 2,
      title: 'Legacy canvas',
      items: [
        { id: 'it-1', kind: 'note' as const, text: 'first card', x: 100, y: 100, w: 200 },
        { id: 'it-2', kind: 'note' as const, text: 'second card', x: 400, y: 100, w: 200 },
      ],
      edges: [
        { id: 'e-real', from: 'it-1', to: 'it-2' },
        { id: 'e-bad', from: 'pending', to: 'it-1' },
      ],
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.resolve({ canvases })),
  apiSend: vi.fn((...args: unknown[]) => {
    sends.push(args)
    return Promise.resolve({})
  }),
}))

import CanvasPage from '../../app/canvas/page'

afterEach(() => {
  cleanup()
  sends.length = 0
})

/** Open one of the canvases the mocked transport returns; cards are the textareas' parent divs. */
async function openCanvas(title = 'Test canvas') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CanvasPage />
    </QueryClientProvider>,
  )
  const option = await screen.findByRole('option', { name: title })
  const select = option.closest('select') as HTMLSelectElement
  fireEvent.change(select, { target: { value: (option as HTMLOptionElement).value } })
  const first = (await screen.findByDisplayValue('first card')).parentElement as HTMLElement
  const second = (await screen.findByDisplayValue('second card')).parentElement as HTMLElement
  return { first, second, client, board: first.parentElement?.parentElement as HTMLElement }
}

const savedEdges = () =>
  (sends[0]?.[2] as { edges: { id: string; from: string; to: string }[] }).edges

describe('/canvas link mode', () => {
  it('writes an edge between the two cards the reader picks', async () => {
    const { first, second } = await openCanvas()
    fireEvent.click(screen.getByRole('button', { name: /Connect two items/i }))
    fireEvent.click(first)
    fireEvent.click(second)

    // The panel names both cards, not "?" for an endpoint it cannot resolve.
    expect(screen.getByText('first card → second card')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }))
    await vi.waitFor(() => expect(sends.length).toBe(1))
    const edges = savedEdges()
    expect(edges).toHaveLength(1)
    expect(edges[0].from).toBe('it-1')
    expect(edges[0].to).toBe('it-2')
    // Both endpoints name a card that is in the same payload.
    const ids = (sends[0][2] as { items: { id: string }[] }).items.map((item) => item.id)
    expect(ids).toContain(edges[0].from)
    expect(ids).toContain(edges[0].to)
  })

  it('writes nothing when Escape leaves link mode', async () => {
    const { first, second, board } = await openCanvas()
    fireEvent.click(screen.getByRole('button', { name: /Connect two items/i }))
    fireEvent.click(first)
    fireEvent.keyDown(board, { key: 'Escape' })
    expect(screen.getByRole('button', { name: /Connect two items/i })).toBeTruthy()
    fireEvent.click(second)

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }))
    await vi.waitFor(() => expect(sends.length).toBe(1))
    expect(savedEdges()).toEqual([])
  })

  it('writes nothing when the source card is picked twice', async () => {
    const { first } = await openCanvas()
    fireEvent.click(screen.getByRole('button', { name: /Connect two items/i }))
    fireEvent.click(first)
    fireEvent.click(first)

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }))
    await vi.waitFor(() => expect(sends.length).toBe(1))
    expect(savedEdges()).toEqual([])
  })

  it('drops an edge that never joined two cards when the canvas loads, and saves the rest', async () => {
    await openCanvas('Legacy canvas')

    // One edge survives; the 'pending' one is gone before it reaches state.
    expect(screen.getByText(/Edges \(1\)/)).toBeTruthy()
    expect(screen.getByText('first card → second card')).toBeTruthy()
    expect(screen.queryByText(/\?/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }))
    await vi.waitFor(() => expect(sends.length).toBe(1))
    // This payload is what the API's endpoint check accepts: both endpoints are in items.
    expect(savedEdges()).toEqual([{ id: 'e-real', from: 'it-1', to: 'it-2' }])
  })
})

describe('unsaved canvas edits (#3196 lead 6)', () => {
  it('keeps edited text when the same canvas is refetched and shows its unsaved state', async () => {
    const { client } = await openCanvas()
    fireEvent.change(screen.getByDisplayValue('first card'), {
      target: { value: 'Unsaved local edit' },
    })
    expect(screen.getByText(/Unsaved changes/i)).toBeTruthy()
    await act(async () => {
      client.setQueryData(['canvases'], {
        canvases: canvases.map((row) => ({
          ...row,
          updatedAt: '2026-02-01T00:00:00.000Z',
          items: row.items.map((item) => ({ ...item })),
        })),
      })
    })
    expect(screen.getByDisplayValue('Unsaved local edit')).toBeTruthy()
    expect(screen.queryByDisplayValue('first card')).toBeNull()
    expect(screen.getByText(/Unsaved changes/i)).toBeTruthy()
  })
})
