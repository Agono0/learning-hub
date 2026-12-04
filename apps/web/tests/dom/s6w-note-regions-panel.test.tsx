/** The note side of the region link (ZNE-005, S6-W): lists linked regions and unlinks one. */
import type { Body } from '../helpers/json'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const calls: { method: string; path: string; body?: Body }[] = []
let regions = [
  {
    id: 'a',
    page: 0,
    label: 'Cell',
    kind: 'diagram',
    rect: { x: 0, y: 0, w: 0.1, h: 0.1 },
    text: '',
    noteIds: ['5'],
  },
  {
    id: 'b',
    page: 2,
    label: 'خلية',
    kind: 'text',
    rect: { x: 0, y: 0, w: 0.1, h: 0.1 },
    text: '',
    noteIds: ['5'],
  },
]

vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string, query?: Body) => {
    calls.push({ method: 'GET', path, body: query })
    return { regions: regions.map((r) => ({ ...r })) }
  },
  apiSend: async (path: string, method: string, body?: Body) => {
    calls.push({ method, path, body })
    regions = regions.filter((r) => r.id !== body?.id)
    return { ok: true }
  },
}))

import { NoteRegionsPanel } from '../../src/components/ink/NoteRegionsPanel'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

afterEach(() => cleanup())

describe('NoteRegionsPanel', () => {
  it('asks for the regions of the note and links each to the ink screen', async () => {
    render(<NoteRegionsPanel noteId={5} t={t} />)
    const rows = await screen.findAllByTestId('note-region')
    expect(rows).toHaveLength(2)
    expect(calls[0]).toMatchObject({ method: 'GET', body: { note: '5' } })
    expect(screen.getByText('Cell').getAttribute('href')).toBe('/ink?region=a')
  })

  it('unlinks a region and removes its row', async () => {
    render(<NoteRegionsPanel noteId={5} t={t} />)
    await screen.findAllByTestId('note-region')
    fireEvent.click(screen.getAllByRole('button')[0]!)
    await waitFor(() => expect(screen.getAllByTestId('note-region')).toHaveLength(1))
    expect(calls.at(-1)).toMatchObject({
      method: 'POST',
      body: { action: 'unlink', id: 'a', noteId: '5', page: 0 },
    })
  })
})
