/**
 * Ink regions on the ink page (spec 18.55, section 6 slice S6-Q; decision recorded in PR #2088).
 *
 * The transport is replaced with an in-memory server that applies the same rules as the route, so the screen is
 * driven end to end: mark by dragging, name, move and resize by keyboard, Escape puts it back, relabel, change
 * type, filter, search, delete and undo, suggestions off until asked, and an Arabic label.
 */
import type { Body } from '../helpers/json'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Region } from '@learning-hub/core/zones/index'

const server = vi.hoisted(() => ({
  regions: [] as Region[],
  calls: [] as { method: string; path: string; body?: unknown }[],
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
    apiGet: async () => ({ regions: server.regions.map((r) => ({ ...r })) }),
    apiSend: async (path: string, method: string, body?: Body) => {
      server.calls.push({ method, path, body })
      if (method === 'PUT') {
        const r = body?.region
        if (!r.label.trim()) throw new HubApiError(400, 'x', undefined, 'label_required')
        const region: Region = {
          id: r.id,
          page: body?.page,
          label: r.label.trim(),
          kind: r.kind ?? 'text',
          rect: r.rect,
          text: r.text ?? '',
          noteIds: [],
        }
        server.regions = server.regions.some((x) => x.id === r.id)
          ? server.regions.map((x) => (x.id === r.id ? region : x))
          : [...server.regions, region]
        return { ok: true, region }
      }
      if (method === 'DELETE') {
        const id = new URL(`http://x${path}`).searchParams.get('id')
        const region = server.regions.find((x) => x.id === id)!
        server.regions = server.regions.filter((x) => x.id !== id)
        return { ok: true, region }
      }
      const region = { ...(server as unknown as { removed: Region }).removed } as Region
      server.regions = [...server.regions, region]
      return { ok: true, region }
    },
  }
})

import { RegionLayer, RegionsPanel, useInkRegions } from '../../src/components/ink/InkRegions'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

const BOX = {
  left: 0,
  top: 0,
  width: 1000,
  height: 640,
  right: 1000,
  bottom: 640,
  x: 0,
  y: 0,
  toJSON: () => ({}),
}

function Harness({ strokes = [] as { points: { x: number; y: number }[] }[] }) {
  const state = useInkRegions({
    ownerType: 'page',
    ownerId: 'ink-main',
    getStrokes: () => strokes,
    pageSize: { width: 1000, height: 640 },
    t,
  })
  return (
    <div>
      <div style={{ position: 'relative' }} data-testid="page">
        <RegionLayer state={state} t={t} highlightId={null} />
      </div>
      <RegionsPanel state={state} t={t} />
    </div>
  )
}

function pointer(el: Element, type: string, x: number, y: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  for (const [k, v] of Object.entries({
    clientX: x,
    clientY: y,
    pointerId: 1,
    pointerType: 'mouse',
  }))
    Object.defineProperty(event, k, { value: v, configurable: true })
  act(() => {
    el.dispatchEvent(event)
  })
}

async function mount(initial: Region[] = [], strokes?: { points: { x: number; y: number }[] }[]) {
  server.regions = initial
  server.calls = []
  render(<Harness strokes={strokes} />)
  await waitFor(() => expect(screen.getByTestId('ink-regions-panel')).toBeTruthy())
  const layer = screen.getByTestId('ink-region-layer')
  Object.defineProperty(layer, 'getBoundingClientRect', { value: () => BOX })
  return layer
}

const seed = (over: Partial<Region> = {}): Region => ({
  id: 'seed',
  page: 0,
  label: 'Diagram',
  kind: 'diagram',
  rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 },
  text: '',
  noteIds: [],
  ...over,
})

beforeEach(() => vi.useRealTimers())
afterEach(() => cleanup())

describe('marking (ZNE-001)', () => {
  it('writing mode lets every pointer through, mark mode captures it', async () => {
    const layer = await mount()
    expect(layer.className).toContain('pointer-events-none')
    fireEvent.click(screen.getByText('l6.ink.regions.mode.mark'))
    expect(layer.className).toContain('pointer-events-auto')
  })

  it('a drag draws a rectangle in page fractions, a name is required, then it is saved and editable', async () => {
    const layer = await mount()
    fireEvent.click(screen.getByText('l6.ink.regions.mode.mark'))
    pointer(layer, 'pointerdown', 100, 128)
    pointer(layer, 'pointermove', 400, 192)
    pointer(layer, 'pointerup', 400, 192)
    expect(screen.getByTestId('ink-region-draft')).toBeTruthy()
    fireEvent.click(screen.getByText('l6.ink.regions.save'))
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('l6.ink.regions.labelRequired'),
    )
    expect(server.calls).toHaveLength(0)
    fireEvent.change(screen.getByLabelText(/l6\.ink\.regions\.label/), {
      target: { value: 'Diagram' },
    })
    fireEvent.click(screen.getByText('l6.ink.regions.save'))
    await waitFor(() => expect(server.regions).toHaveLength(1))
    const saved = server.regions[0]!
    expect(saved.rect.x).toBeCloseTo(0.1, 6)
    expect(saved.rect.y).toBeCloseTo(0.2, 6)
    expect(saved.rect.w).toBeCloseTo(0.3, 6)
    expect(saved.rect.h).toBeCloseTo(0.1, 6)
    await waitFor(() => expect(screen.getByTestId('ink-region')).toBeTruthy())
    expect(layer.getAttribute('data-mode')).toBe('edit')
  })

  it('a click with no drag marks nothing', async () => {
    const layer = await mount()
    fireEvent.click(screen.getByText('l6.ink.regions.mode.mark'))
    pointer(layer, 'pointerdown', 100, 128)
    pointer(layer, 'pointerup', 100, 128)
    expect(screen.queryByTestId('ink-region-draft')).toBeNull()
    expect(screen.queryByText('l6.ink.regions.save')).toBeNull()
  })
})

describe('colour plus pattern, icon and words (ZNE-001 rule 2, ZNE-002 rule 2)', () => {
  it('a region carries its pattern, a coloured outline, its name and its type in words', async () => {
    await mount([
      seed(),
      seed({ id: 's2', label: 'Proof', kind: 'math', rect: { x: 0.5, y: 0.5, w: 0.2, h: 0.2 } }),
    ])
    const boxes = await screen.findAllByTestId('ink-region')
    expect(boxes.map((b) => b.getAttribute('data-pattern'))).toEqual(['dashed', 'dotted'])
    expect(boxes[0]!.getAttribute('aria-label')).toBe('Diagram, l6.ink.regions.kind.diagram')
    expect(
      boxes[0]!
        .querySelector('[data-testid="ink-region-outline"] rect')
        ?.getAttribute('stroke-dasharray'),
    ).toBe('8 6')
    expect(boxes[0]!.style.left).toBe('10%')
    expect(boxes[0]!.style.width).toBe('30%')
  })
})

describe('keyboard alternative (ZNE-001 rule 5, ZNE-008 rule 4)', () => {
  it('arrow moves by 0.01, Shift plus arrow resizes by 0.01, and the change is saved', async () => {
    await mount([seed()])
    fireEvent.click(screen.getByText('l6.ink.regions.mode.edit'))
    const box = await screen.findByTestId('ink-region')
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    expect(box.style.left).toBe('11%')
    fireEvent.keyDown(box, { key: 'ArrowDown', shiftKey: true })
    expect(box.style.height).toBe('11%')
    await waitFor(() => expect(server.calls.some((c) => c.method === 'PUT')).toBe(true), {
      timeout: 2000,
    })
    const put = server.calls.at(-1)!.body as Body
    expect(put.region.rect.x).toBeCloseTo(0.11, 6)
    expect(put.region.rect.h).toBeCloseTo(0.11, 6)
  })

  it('Escape puts the old rectangle back and saves nothing', async () => {
    await mount([seed()])
    fireEvent.click(screen.getByText('l6.ink.regions.mode.edit'))
    const box = await screen.findByTestId('ink-region')
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    expect(box.style.left).toBe('12%')
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(box.style.left).toBe('10%')
    await new Promise((r) => setTimeout(r, 600))
    expect(server.calls).toHaveLength(0)
  })

  it('a region is focusable only while editing, and Delete removes it', async () => {
    await mount([seed()])
    const box = await screen.findByTestId('ink-region')
    expect(box.getAttribute('tabindex')).toBe('-1')
    fireEvent.click(screen.getByText('l6.ink.regions.mode.edit'))
    expect(box.getAttribute('tabindex')).toBe('0')
    fireEvent.keyDown(box, { key: 'Delete' })
    await waitFor(() => expect(screen.queryByTestId('ink-region')).toBeNull())
  })
})

describe('pointer move and resize (ZNE-001 rule 3, ZNE-008 rule 3)', () => {
  it('dragging past the edge clamps the origin and keeps the size', async () => {
    await mount([seed({ rect: { x: 0.6, y: 0.2, w: 0.3, h: 0.1 } })])
    fireEvent.click(screen.getByText('l6.ink.regions.mode.edit'))
    const box = await screen.findByTestId('ink-region')
    pointer(box, 'pointerdown', 700, 150)
    pointer(box, 'pointermove', 1000, 150)
    expect(box.style.left).toBe('70%')
    expect(box.style.width).toBe('30%')
    pointer(box, 'pointerup', 1000, 150)
    await waitFor(() => expect(server.calls.some((c) => c.method === 'PUT')).toBe(true), {
      timeout: 2000,
    })
  })

  it('the corner handle resizes from the far corner', async () => {
    await mount([seed()])
    fireEvent.click(screen.getByText('l6.ink.regions.mode.edit'))
    const box = await screen.findByTestId('ink-region')
    pointer(box, 'pointerdown', 400, 192)
    const handle = await screen.findByTestId('ink-region-handle')
    pointer(handle, 'pointerdown', 400, 192)
    pointer(handle, 'pointermove', 500, 256)
    expect(box.style.left).toBe('10%')
    expect(box.style.width).toBe('40%')
    expect(parseFloat(box.style.height)).toBeCloseTo(20, 6)
  })
})

describe('the list: relabel, type, filter, search, count (ZNE-002, ZNE-003)', () => {
  const regions = [
    seed(),
    seed({ id: 's2', label: 'خُلاصة الدرس', kind: 'text', page: 1, text: 'مراجعة' }),
    seed({ id: 's3', label: 'Cell figure', kind: 'figure', page: 2 }),
  ]

  it('relabels on blur and refuses a blank name', async () => {
    await mount([seed()])
    const field = (
      await screen.findAllByLabelText(/l6\.ink\.regions\.label/)
    )[0] as HTMLInputElement
    fireEvent.change(field, { target: { value: 'Membrane' } })
    fireEvent.blur(field)
    await waitFor(() => expect(server.regions[0]!.label).toBe('Membrane'))
    const again = (
      await screen.findAllByLabelText(/l6\.ink\.regions\.label/)
    )[0] as HTMLInputElement
    fireEvent.change(again, { target: { value: '  ' } })
    fireEvent.blur(again)
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('l6.ink.regions.labelRequired'),
    )
    expect(server.regions[0]!.label).toBe('Membrane')
  })

  it('changes the type and keeps everything else', async () => {
    await mount([seed()])
    const select = (await screen.findAllByLabelText(/l6\.ink\.regions\.kind/)).find(
      (el) => el.tagName === 'SELECT',
    ) as HTMLSelectElement
    fireEvent.change(select, { target: { value: 'math' } })
    await waitFor(() =>
      expect(server.regions[0]).toMatchObject({ kind: 'math', label: 'Diagram', id: 'seed' }),
    )
  })

  it('filters by type and counts what it shows', async () => {
    await mount(regions)
    await screen.findAllByTestId('ink-region-row')
    expect(screen.getByText(/"shown":3,"total":3/)).toBeTruthy()
    const filter = screen.getByLabelText('l6.ink.regions.filter') as HTMLSelectElement
    fireEvent.change(filter, { target: { value: 'figure' } })
    expect(screen.getAllByTestId('ink-region-row')).toHaveLength(1)
    expect(screen.getAllByTestId('ink-region')).toHaveLength(1)
    expect(screen.getByText(/"shown":1,"total":3/)).toBeTruthy()
  })

  it('finds by label and by text, with the Arabic fold, and says where it matched', async () => {
    await mount(regions)
    await screen.findAllByTestId('ink-region-row')
    const search = screen.getByLabelText('l6.ink.regions.search')
    fireEvent.change(search, { target: { value: 'diag' } })
    expect(screen.getAllByTestId('ink-region-row')).toHaveLength(1)
    fireEvent.change(search, { target: { value: 'خلاصه' } })
    expect(screen.getAllByTestId('ink-region-row')).toHaveLength(1)
    fireEvent.change(search, { target: { value: 'مراجعه' } })
    expect(screen.getByText(/l6\.ink\.regions\.matchedText/)).toBeTruthy()
  })

  it('shows an Arabic label as written, in its own direction', async () => {
    await mount(regions)
    const box = (await screen.findAllByTestId('ink-region')).find(
      (b) => b.getAttribute('data-region-id') === 's2',
    )!
    expect(box.getAttribute('aria-label')).toContain('خُلاصة الدرس')
    expect(box.querySelector('span[dir="auto"]')?.textContent).toBe('خُلاصة الدرس')
  })

  it('Show on page selects the region and switches to editing', async () => {
    await mount([seed()])
    fireEvent.click(await screen.findByText('l6.ink.regions.jump'))
    expect(screen.getByTestId('ink-region').getAttribute('tabindex')).toBe('0')
  })
})

describe('delete and undo (ZNE-008 rule 7)', () => {
  it('delete then undo brings the same id and label back', async () => {
    await mount([seed()])
    ;(server as unknown as { removed: Region }).removed = seed()
    fireEvent.click(await screen.findByLabelText(/l6\.ink\.regions\.delete/))
    await waitFor(() => expect(server.regions).toHaveLength(0))
    fireEvent.click(await screen.findByText('l6.ink.regions.undo'))
    await waitFor(() => expect(server.regions).toMatchObject([{ id: 'seed', label: 'Diagram' }]))
    expect(await screen.findByTestId('ink-region')).toBeTruthy()
  })
})

describe('export (ZNE-004, ZNE-008 rule 6)', () => {
  it('exports a list with the page a reader counts from, in page, y, x order', async () => {
    const urls: Blob[] = []
    const create = vi.fn((b: Blob) => (urls.push(b), 'blob:x'))
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
    HTMLAnchorElement.prototype.click = vi.fn()
    await mount([
      seed({ id: 'a', page: 2, label: 'Later' }),
      seed({ id: 'b', page: 0, label: 'First' }),
    ])
    await screen.findAllByTestId('ink-region-row')
    fireEvent.click(screen.getByText('l6.ink.regions.exportText'))
    expect(await urls[0]!.text()).toBe('Page 1: First\nPage 3: Later')
  })
})

describe('suggestions (ZNE-006)', () => {
  const strokes = [
    {
      points: [
        { x: 100, y: 64 },
        { x: 200, y: 70 },
      ],
    },
    {
      points: [
        { x: 110, y: 80 },
        { x: 190, y: 90 },
      ],
    },
  ]
  it('are off until the reader turns them on, are only offered, and need a name to become a region', async () => {
    await mount([], strokes)
    expect(screen.queryByText('l6.ink.regions.suggestRun')).toBeNull()
    fireEvent.click(screen.getByLabelText('l6.ink.regions.suggestOn'))
    fireEvent.click(screen.getByText('l6.ink.regions.suggestRun'))
    expect(await screen.findByTestId('ink-region-suggestion')).toBeTruthy()
    expect(server.calls).toHaveLength(0)
    fireEvent.click(screen.getByText('l6.ink.regions.accept'))
    expect(screen.queryByTestId('ink-region-suggestion')).toBeNull()
    expect(screen.getByTestId('ink-region-draft')).toBeTruthy()
    expect(server.calls).toHaveLength(0)
  })

  it('discard drops one, and turning the switch off clears them', async () => {
    await mount([], strokes)
    const on = screen.getByLabelText('l6.ink.regions.suggestOn')
    fireEvent.click(on)
    fireEvent.click(screen.getByText('l6.ink.regions.suggestRun'))
    fireEvent.click(await screen.findByText('l6.ink.regions.discard'))
    expect(screen.queryByTestId('ink-region-suggestion')).toBeNull()
    fireEvent.click(screen.getByText('l6.ink.regions.suggestRun'))
    await screen.findByTestId('ink-region-suggestion')
    fireEvent.click(on)
    expect(screen.queryByTestId('ink-region-suggestion')).toBeNull()
  })
})
