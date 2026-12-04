/**
 * The pen path of the vector ink pad, driven with pointer events (RV5p): the first stroke of a fresh pad
 * uses the selected preset's width, a pen stroke is read by pressure, a hovering pen draws nothing, and the
 * reader's page draws and saves a pen stroke. Tilt, palm rejection and the eraser end are not built in the
 * pad (it reads only pointerType, pressure, position and time), so no test asserts them.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const routes: Record<string, unknown> = {}
const apiGet = vi.fn(async (path: string) => routes[path] ?? {})
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { defaultPresets } from '@learning-hub/core/ink/presets'
import { VectorInkPad } from '../../src/ui/VectorInkPad'
import { PdfReader } from '../../src/ui/PdfReader'

beforeEach(() => {
  window.localStorage.clear()
  for (const key of Object.keys(routes)) delete routes[key]
  Object.assign(SVGElement.prototype, {
    setPointerCapture: () => {},
    releasePointerCapture: () => {},
  })
})
afterEach(() => cleanup())

const pad = () => screen.getByRole('img') as unknown as SVGSVGElement
const widths = () =>
  Array.from(pad().querySelectorAll('path')).map((p) => Number(p.getAttribute('stroke-width')))

function draw(
  el: Element,
  init: Record<string, unknown> = { pointerType: 'pen', pressure: 0.5 },
) {
  fireEvent.pointerDown(el, { clientX: 10, clientY: 10, ...init })
  fireEvent.pointerMove(el, { clientX: 60, clientY: 40, ...init })
  fireEvent.pointerMove(el, { clientX: 120, clientY: 50, ...init })
  fireEvent.pointerUp(el, { clientX: 120, clientY: 50, ...init })
}

describe('the first stroke uses the selected preset', () => {
  it('draws at the default preset width on a fresh pad, as a later stroke does', () => {
    const preset = defaultPresets()[0]!
    render(<VectorInkPad presets={[preset]} />)
    draw(pad())
    draw(pad())
    expect(widths()).toEqual([preset.width, preset.width])
    expect(preset.width).not.toBe(3)
  })

  it('draws a custom preset color and width from the first stroke', () => {
    const preset = { ...defaultPresets()[0]!, width: 6, colorSlots: ['#10b981', '#f43f5e'] }
    render(<VectorInkPad presets={[preset]} />)
    draw(pad())
    const path = pad().querySelector('path')!
    expect(path.getAttribute('stroke')).toBe('#10b981')
    expect(Number(path.getAttribute('stroke-width'))).toBe(6)
  })

  it('takes presets that load after the first render when nothing is drawn yet', () => {
    const { rerender } = render(<VectorInkPad presets={[]} />)
    const loaded = { ...defaultPresets()[0]!, width: 8 }
    rerender(<VectorInkPad presets={[loaded]} />)
    draw(pad())
    expect(widths()).toEqual([8])
  })

  it('without presets keeps the plain pen width', () => {
    render(<VectorInkPad />)
    draw(pad())
    expect(widths()).toEqual([3])
  })
})

describe('pen input', () => {
  it('commits a pen stroke with its points and reports it once', () => {
    const onChange = vi.fn()
    render(<VectorInkPad onChange={onChange} />)
    draw(pad(), { pointerType: 'pen', pressure: 0.7 })
    const last = onChange.mock.calls.at(-1)![0]
    expect(last).toHaveLength(1)
    expect(last[0].points.length).toBeGreaterThanOrEqual(3)
    expect(last[0].points[0].p).toBe(0.7)
  })

  it('scales width by pressure when the preset asks for it and the pen reports it', () => {
    const preset = {
      ...defaultPresets()[0]!,
      pressure: { enabled: true, floor: 0.2 },
    }
    render(<VectorInkPad presets={[preset]} />)
    draw(pad(), { pointerType: 'pen', pressure: 0.9 })
    draw(pad(), { pointerType: 'pen', pressure: 0.2 })
    const [heavy, light] = widths() as [number, number]
    expect(heavy).toBeGreaterThan(light)
  })

  it('a hovering pen (no contact) draws nothing and changes nothing', () => {
    const onChange = vi.fn()
    render(<VectorInkPad onChange={onChange} />)
    fireEvent.pointerMove(pad(), {
      pointerType: 'pen',
      buttons: 0,
      pressure: 0,
      clientX: 30,
      clientY: 30,
    })
    fireEvent.pointerMove(pad(), {
      pointerType: 'pen',
      buttons: 0,
      pressure: 0,
      clientX: 80,
      clientY: 60,
    })
    expect(pad().querySelectorAll('path')).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a read-only pad ignores the pen', () => {
    render(<VectorInkPad readOnly />)
    draw(pad())
    expect(pad().querySelectorAll('path')).toHaveLength(0)
  })

  it('the pen draws with the stroke eraser tool as an eraser, removing the stroke it crosses', () => {
    render(<VectorInkPad />)
    draw(pad())
    expect(pad().querySelectorAll('path')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Erase whole stroke' }))
    fireEvent.pointerDown(pad(), { pointerType: 'pen', pressure: 0.5, clientX: 60, clientY: 40 })
    fireEvent.pointerUp(pad(), { pointerType: 'pen', clientX: 60, clientY: 40 })
    expect(pad().querySelectorAll('path')).toHaveLength(0)
  })
})

describe('the reader page pen path', () => {
  const DOC = 9
  it('opens the ink layer, draws a pen stroke and saves it to the page route', async () => {
    routes[`/api/reader/documents/${DOC}/position`] = {
      position: { page: 1, fraction: 0, pageCount: 1, mode: 'scroll' },
    }
    routes[`/api/reader/documents/${DOC}/pages`] = {
      pages: [{ page: 1, text: 'A page of words.', state: 'text', confidence: 1 }],
    }
    routes[`/api/reader/documents/${DOC}/bookmarks`] = { bookmarks: [] }
    routes['/api/reader/highlights'] = { highlights: [] }
    routes[`/api/reader/documents/${DOC}/outline`] = { outline: null }
    routes[`/api/ink/pdf-page/${DOC}-1/strokes`] = { strokes: [] }
    render(<PdfReader documentId={DOC} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))
    const layer = await screen.findByTestId('reader-ink-layer')
    const svg = layer.querySelector('svg[role="img"]')!
    draw(svg, { pointerType: 'pen', pressure: 0.6 })
    expect(svg.querySelectorAll('path')).toHaveLength(1)
    await waitFor(
      () => {
        const put = apiSend.mock.calls.find(
          (c) => c[0] === `/api/ink/pdf-page/${DOC}-1/strokes` && c[1] === 'PUT',
        )
        expect(put).toBeTruthy()
        expect((put![2] as { append: unknown[] }).append).toHaveLength(1)
      },
      { timeout: 6000 },
    )
  })
})
