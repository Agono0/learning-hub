/**
 * Pen input beyond pressure, rendered (RV-5r, section 5 of #2065): the PDF reader draws at the width the
 * reader's pen declares, tilt widens a stroke, a palm is ignored while a pen draws, and the eraser end of a
 * stylus removes instead of adds. A DOM test with synthetic pointer events, not a hardware run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { InkPreset } from '@learning-hub/core/ink/presets'
import type { InkStroke } from '@learning-hub/core/ink'
import { VectorInkPad, tiltWidthFactor } from '../../src/ui/VectorInkPad'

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
import { PdfReader } from '../../src/ui/PdfReader'

const preset: InkPreset = {
  id: 'wide',
  name: 'Wide',
  tool: 'pen',
  pattern: 'solid',
  width: 9,
  colorSlots: ['#111111'],
  pressure: { enabled: false, floor: 0.4 },
  sort: 0,
}

beforeEach(() => {
  window.localStorage.clear()
  for (const k of Object.keys(routes)) delete routes[k]
  apiGet.mockClear()
  apiSend.mockClear()
})
afterEach(cleanup)

function mount(props: Partial<React.ComponentProps<typeof VectorInkPad>> = {}) {
  const onChange = vi.fn()
  const { container } = render(<VectorInkPad onChange={onChange} {...props} />)
  const svg = container.querySelector('svg[role="img"]') as SVGSVGElement
  svg.setPointerCapture = () => {}
  svg.releasePointerCapture = () => {}
  const last = () => {
    const calls = onChange.mock.calls
    return (calls.length ? calls[calls.length - 1]![0] : []) as InkStroke[]
  }
  return { svg, last, onChange }
}

type Ev = Record<string, unknown>
const ev = (i: number, extra: Ev = {}): Ev => ({
  pointerId: 1,
  pointerType: 'pen',
  pressure: 0.5,
  clientX: 10 + i * 40,
  clientY: 10 + i * 25,
  buttons: 1,
  ...extra,
})
function stroke(svg: Element, extra: Ev = {}) {
  fireEvent.pointerDown(svg, ev(0, extra))
  fireEvent.pointerMove(svg, ev(1, extra))
  fireEvent.pointerMove(svg, ev(2, extra))
  fireEvent.pointerUp(svg, { ...ev(2, extra), buttons: 0 })
}

describe('the first stroke uses the pen the reader picked', () => {
  it('draws at the preset width on a fresh pad', () => {
    const { svg, last } = mount({ presets: [preset] })
    stroke(svg)
    expect(last()[0]!.width).toBe(9)
    expect(last()[0]!.color).toBe('#111111')
  })

  it('follows presets that arrive after the first render', () => {
    const onChange = vi.fn()
    const { container, rerender } = render(<VectorInkPad onChange={onChange} presets={[]} />)
    rerender(<VectorInkPad onChange={onChange} presets={[preset]} />)
    const svg = container.querySelector('svg[role="img"]') as SVGSVGElement
    svg.setPointerCapture = () => {}
    svg.releasePointerCapture = () => {}
    stroke(svg)
    const calls = onChange.mock.calls
    expect((calls[calls.length - 1]![0] as InkStroke[])[0]!.width).toBe(9)
  })
})

describe('the PDF reader', () => {
  it('loads the reader presets and draws its first stroke at their width', async () => {
    routes['/api/reader/documents/7/position'] = {
      position: { page: 1, fraction: 0, pageCount: 1, mode: 'scroll' },
    }
    routes['/api/reader/documents/7/pages'] = {
      pages: [{ page: 1, text: 'Page one.', state: 'text', confidence: 1 }],
    }
    routes['/api/reader/documents/7/bookmarks'] = { bookmarks: [] }
    routes['/api/reader/highlights'] = { highlights: [] }
    routes['/api/reader/documents/7/outline'] = { outline: null }
    routes['/api/ink/pdf-page/7-1/strokes'] = { strokes: [] }
    routes['/api/ink/presets'] = { presets: [preset], stored: true }
    render(<PdfReader documentId={7} title="A chapter" />)
    await waitFor(() => expect(screen.getByTestId('reader-page-text')).toBeTruthy())
    await waitFor(() => expect(apiGet).toHaveBeenCalledWith('/api/ink/presets'))
    fireEvent.click(screen.getByTestId('reader-ink-toggle'))
    const layer = await screen.findByTestId('reader-ink-layer')
    const svg = layer.querySelector('svg[role="img"]') as SVGSVGElement
    svg.setPointerCapture = () => {}
    svg.releasePointerCapture = () => {}
    stroke(svg)
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    const put = apiSend.mock.calls.find((c) => c[0].includes('/strokes'))!
    const body = put[2] as { append: { payload: unknown }[] }
    // Width 9 from the reader's pen, not the built-in 3: it shows in the saved stroke (`w`).
    expect((body.append[0]!.payload as { w: number }).w).toBe(9)
  })
})

describe('pen tilt', () => {
  it('widens a stroke drawn with the pen laid over', () => {
    const upright = mount({ presets: [preset] })
    stroke(upright.svg, { tiltX: 0, tiltY: 0 })
    const w0 = upright.last()[0]!.width
    cleanup()
    const tilted = mount({ presets: [preset] })
    stroke(tilted.svg, { tiltX: 60, tiltY: 0 })
    const w1 = tilted.last()[0]!.width
    expect(w0).toBe(9)
    expect(w1).toBeCloseTo(9 * tiltWidthFactor(60), 5)
    expect(w1).toBeGreaterThan(w0)
  })

  it('does not change a mouse stroke', () => {
    const { svg, last } = mount({ presets: [preset] })
    stroke(svg, { pointerType: 'mouse', tiltX: 80, tiltY: 0 })
    expect(last()[0]!.width).toBe(9)
  })
})

describe('palm rejection', () => {
  it('ignores a touch that lands while the pen is drawing', () => {
    const { svg, last } = mount()
    fireEvent.pointerDown(svg, ev(0))
    fireEvent.pointerDown(
      svg,
      ev(0, { pointerId: 2, pointerType: 'touch', clientX: 500, clientY: 300 }),
    )
    fireEvent.pointerMove(
      svg,
      ev(1, { pointerId: 2, pointerType: 'touch', clientX: 520, clientY: 320 }),
    )
    fireEvent.pointerUp(svg, ev(1, { pointerId: 2, pointerType: 'touch', buttons: 0 }))
    fireEvent.pointerMove(svg, ev(1))
    fireEvent.pointerUp(svg, { ...ev(1), buttons: 0 })
    const strokes = last()
    expect(strokes).toHaveLength(1)
    expect(strokes[0]!.points.every((p) => p.x < 200)).toBe(true)
  })

  it('ignores a large-radius touch even with no pen down, and still takes a fingertip', () => {
    const { svg, last, onChange } = mount()
    stroke(svg, { pointerId: 3, pointerType: 'touch', width: 80, height: 80 })
    expect(onChange).not.toHaveBeenCalled()
    stroke(svg, { pointerId: 4, pointerType: 'touch', width: 12, height: 12 })
    expect(last()).toHaveLength(1)
  })
})

describe('the eraser end', () => {
  it('removes a stroke when button 5 is down, and hands the pen tool back', () => {
    const { svg, last } = mount()
    stroke(svg)
    expect(last()).toHaveLength(1)
    // Over the first stroke's start point.
    fireEvent.pointerDown(svg, ev(0, { button: 5, buttons: 32 }))
    fireEvent.pointerUp(svg, { ...ev(0), button: 5, buttons: 0 })
    expect(last()).toHaveLength(0)
    stroke(svg)
    expect(last()).toHaveLength(1)
  })

  it('also reads buttons bit 32', () => {
    const { svg, last } = mount()
    stroke(svg)
    fireEvent.pointerDown(svg, ev(0, { button: 0, buttons: 32 }))
    fireEvent.pointerUp(svg, { ...ev(0), buttons: 0 })
    expect(last()).toHaveLength(0)
  })
})
