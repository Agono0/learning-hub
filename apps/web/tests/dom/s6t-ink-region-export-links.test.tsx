/**
 * Ink regions screen: PNG export (ZNE-004) and note links (ZNE-005), section 6 slice S6-T.
 * Decision recorded in PR #2088: implement region marking per the zones note.
 * The transport and the canvas step are replaced; the screen, hook and panel run as they do in the app.
 */
import type { Body } from '../helpers/json'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Region } from '@learning-hub/core/zones/index'

const server = vi.hoisted(() => ({
  regions: [] as Region[],
  calls: [] as { method: string; path: string; body?: unknown }[],
  gets: [] as { path: string; query?: Record<string, unknown> }[],
  saved: [] as string[],
  failExport: false,
}))

vi.mock('@/lib/ink-region-png', () => ({
  svgToPngBlob: async () => new Blob(['png']),
  saveBlob: (name: string) => {
    server.saved.push(name)
  },
}))

vi.mock('@/lib/transport', () => {
  class HubApiError extends Error {
    status: number
    code?: string
    constructor(status: number, message: string, _d?: unknown, code?: string) {
      super(message)
      this.status = status
      this.code = code
    }
  }
  return {
    HubApiError,
    apiGet: async (path: string, query?: Record<string, unknown>) => {
      server.gets.push({ path, query })
      if (path === '/api/notes')
        return {
          notes: [
            { id: 7, title: 'Membrane' },
            { id: 8, title: 'Osmosis' },
          ],
        }
      if (query?.export) {
        if (server.failExport) throw new Error('boom')
        const list = query.id ? server.regions.filter((r) => r.id === query.id) : server.regions
        return {
          images: list.map((r, i) => ({
            id: r.id,
            filename: `region-0${i + 1}-${r.label}.png`,
            svg: '<svg/>',
            width: 10,
            height: 10,
          })),
          skipped: [],
        }
      }
      return { regions: server.regions.map((r) => ({ ...r })) }
    },
    apiSend: async (path: string, method: string, body?: Body) => {
      server.calls.push({ method, path, body })
      if (method === 'POST') {
        if (body?.noteId === '9') throw new HubApiError(400, 'x', undefined, 'note_limit')
        const r = server.regions.find((x) => x.id === body?.id)!
        const noteIds =
          body?.action === 'link'
            ? [...new Set([...r.noteIds, body?.noteId])]
            : r.noteIds.filter((n) => n !== body?.noteId)
        const next = { ...r, noteIds }
        server.regions = server.regions.map((x) => (x.id === r.id ? next : x))
        return { ok: true, region: next }
      }
      return { ok: true }
    },
  }
})

import { RegionsPanel, useInkRegions } from '../../src/components/ink/InkRegions'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

function Harness() {
  const state = useInkRegions({
    ownerType: 'page',
    ownerId: 'ink-main',
    getStrokes: () => [],
    pageSize: { width: 1000, height: 640 },
    t,
  })
  return (
    <div>
      {state.error && <p role="alert">{state.error}</p>}
      <RegionsPanel state={state} t={t} />
    </div>
  )
}

const seed = (id: string, label: string, noteIds: string[] = []): Region => ({
  id,
  page: 0,
  label,
  kind: 'diagram',
  rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
  text: '',
  noteIds,
})

async function mount(initial: Region[]) {
  server.regions = initial
  server.calls = []
  server.gets = []
  server.saved = []
  server.failExport = false
  render(<Harness />)
  await waitFor(() => expect(screen.queryAllByTestId('ink-region-row').length).toBe(initial.length))
  await screen.findByTestId('ink-regions-panel')
}

beforeEach(() => vi.useRealTimers())
afterEach(() => cleanup())

describe('PNG export (ZNE-004)', () => {
  it('saves one region as one PNG, asking the route for that region only', async () => {
    await mount([seed('a', 'Cell'), seed('b', 'Nucleus')])
    fireEvent.click(screen.getAllByText('l6.ink.regions.exportPng')[1]!)
    await waitFor(() => expect(server.saved).toEqual(['region-01-Nucleus.png']))
    expect(server.gets.at(-1)).toMatchObject({ query: { export: 1, id: 'b', page: 0 } })
  })

  it('saves every region from the batch button, one file each', async () => {
    await mount([seed('a', 'Cell'), seed('b', 'Nucleus')])
    fireEvent.click(screen.getByText('l6.ink.regions.exportAllPng'))
    await waitFor(() =>
      expect(server.saved).toEqual(['region-01-Cell.png', 'region-02-Nucleus.png']),
    )
  })

  it('shows a failure instead of saving nothing silently', async () => {
    await mount([seed('a', 'Cell')])
    server.failExport = true
    fireEvent.click(screen.getByText('l6.ink.regions.exportAllPng'))
    expect((await screen.findAllByRole('alert'))[0]!.textContent).toBe('l6.ink.regions.exportError')
    expect(server.saved).toEqual([])
  })

  it('has no batch button with no regions', async () => {
    await mount([])
    expect(
      (screen.getByText('l6.ink.regions.exportAllPng').closest('button') as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })
})

describe('note links (ZNE-005)', () => {
  it('lists linked notes by title and removes one', async () => {
    await mount([seed('a', 'Cell', ['7'])])
    const chip = await screen.findByTestId('ink-region-note')
    await waitFor(() => expect(chip.textContent).toContain('Membrane'))
    fireEvent.click(chip.querySelector('button')!)
    await waitFor(() => expect(screen.queryByTestId('ink-region-note')).toBeNull())
    expect(server.calls.at(-1)).toMatchObject({
      method: 'POST',
      body: { action: 'unlink', id: 'a', noteId: '7', page: 0 },
    })
  })

  it('picks a note and links it, leaving out notes already linked', async () => {
    await mount([seed('a', 'Cell', ['7'])])
    fireEvent.click(screen.getByText('l6.ink.regions.linkNote'))
    const select = (await screen.findByLabelText('l6.ink.regions.notePick')) as HTMLSelectElement
    await waitFor(() => expect([...select.options].map((o) => o.value)).toEqual(['', '8']))
    fireEvent.change(select, { target: { value: '8' } })
    fireEvent.click(screen.getByText('l6.ink.regions.noteAdd'))
    await waitFor(() => expect(screen.getAllByTestId('ink-region-note')).toHaveLength(2))
    expect(server.calls.at(-1)).toMatchObject({ body: { action: 'link', id: 'a', noteId: '8' } })
  })

  it('says so when the route refuses the link', async () => {
    await mount([seed('a', 'Cell')])
    fireEvent.click(screen.getByText('l6.ink.regions.linkNote'))
    const select = (await screen.findByLabelText('l6.ink.regions.notePick')) as HTMLSelectElement
    await waitFor(() => expect(select.options.length).toBeGreaterThan(1))
    // The mock refuses note 9 as the route does at the limit: add that option by hand.
    const extra = document.createElement('option')
    extra.value = '9'
    select.appendChild(extra)
    fireEvent.change(select, { target: { value: '9' } })
    fireEvent.click(screen.getByText('l6.ink.regions.noteAdd'))
    expect((await screen.findAllByRole('alert'))[0]!.textContent).toBe('l6.ink.regions.noteLimit')
  })
})
