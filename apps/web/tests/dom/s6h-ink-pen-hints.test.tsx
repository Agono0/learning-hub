/**
 * The pen (HNG-001..003), driven by simulated pointer events.
 *
 * A pen shapes the line and a mouse does not; a hovering pen previews the tool and a mouse never
 * does; a hold turns a stroke into a shape and undo puts the drawn stroke back. Those three rules
 * were written in core and had no screen until this pad read them.
 */
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { VectorInkPad } from '../../src/ui/VectorInkPad'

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

interface PointerInit {
  x: number
  y: number
  t: number
  pressure?: number
  pointerType?: 'pen' | 'touch' | 'mouse'
}

/** The pad's drawing surface, with a real box so page coordinates are predictable. */
function surface(): SVGSVGElement {
  const svg = document.querySelector('svg[role="img"]') as SVGSVGElement
  Object.defineProperty(svg, 'getBoundingClientRect', { value: () => BOX })
  return svg
}

/**
 * A simulated pointer event. A plain `Event` carries the pointer fields a `PointerEvent` would,
 * because that is all the pad reads: `pointerType`, `pressure`, `clientX/Y` and the time stamp the
 * hold rule measures.
 */
function fire(el: Element, type: string, init: PointerInit): void {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const fields: Record<string, unknown> = {
    clientX: init.x,
    clientY: init.y,
    pressure: init.pressure ?? 0.5,
    pointerType: init.pointerType ?? 'pen',
    pointerId: 1,
    isPrimary: true,
    timeStamp: init.t,
  }
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(event, key, { value, configurable: true })
  }
  el.dispatchEvent(event)
}

function liveWidth(): number {
  const path = document.querySelector('[data-testid="ink-live-stroke"]')
  return Number(path?.getAttribute('data-width') ?? 'NaN')
}

function strokeCount(): number {
  return document.querySelectorAll('svg[role="img"] path:not([data-testid])').length
}

function pressUndo(times: number): void {
  for (let i = 0; i < times; i += 1) {
    const undo = document.querySelector('[aria-label="Undo"]') as HTMLButtonElement
    act(() => {
      undo.click()
    })
  }
}

afterEach(cleanup)

describe('the pen', () => {
  it('shapes the line with a pen and keeps the constant width with a mouse', () => {
    render(<VectorInkPad />)
    const svg = surface()

    // Two acts: the first pointer tells the pad a pen is in use, and the second one draws with it.
    act(() => {
      fire(svg, 'pointerdown', { x: 100, y: 100, pressure: 0.95, t: 1000 })
    })
    act(() => {
      fire(svg, 'pointermove', { x: 200, y: 100, pressure: 0.95, t: 1016 })
    })
    const heavy = liveWidth()
    act(() => {
      fire(svg, 'pointerup', { x: 200, y: 100, pressure: 0.95, t: 1032 })
    })

    act(() => {
      fire(svg, 'pointerdown', { x: 100, y: 200, pressure: 0.5, pointerType: 'mouse', t: 2000 })
    })
    const mouse = liveWidth()
    act(() => {
      fire(svg, 'pointerup', { x: 100, y: 200, pressure: 0.5, pointerType: 'mouse', t: 2016 })
    })

    act(() => {
      fire(svg, 'pointerdown', { x: 100, y: 300, pressure: 0.05, t: 3000 })
    })
    act(() => {
      fire(svg, 'pointermove', { x: 200, y: 300, pressure: 0.05, t: 3016 })
    })
    const light = liveWidth()

    expect(heavy).toBeGreaterThan(mouse)
    expect(light).toBeLessThan(mouse)
    expect(Number.isFinite(mouse)).toBe(true)
  })

  it('previews the tool where a pen hovers, and never for a mouse', () => {
    render(<VectorInkPad />)
    const svg = surface()

    act(() => {
      fire(svg, 'pointermove', { x: 300, y: 300, t: 1000 })
    })
    expect(document.querySelector('[data-testid="ink-hover-preview"]')).not.toBeNull()

    act(() => {
      fire(svg, 'pointermove', { x: 320, y: 300, pointerType: 'mouse', t: 1010 })
    })
    expect(document.querySelector('[data-testid="ink-hover-preview"]')).toBeNull()
  })

  it('leaves the preview off when the reader turned it off', () => {
    render(<VectorInkPad hoverPreviewEnabled={false} />)
    const svg = surface()
    act(() => {
      fire(svg, 'pointermove', { x: 300, y: 300, t: 1000 })
    })
    expect(document.querySelector('[data-testid="ink-hover-preview"]')).toBeNull()
  })

  it('snaps a held stroke to a line, and undo puts the drawn stroke back', () => {
    render(<VectorInkPad />)
    const svg = surface()

    act(() => {
      fire(svg, 'pointerdown', { x: 100, y: 320, pressure: 0.6, t: 1000 })
      fire(svg, 'pointermove', { x: 200, y: 322, pressure: 0.6, t: 1100 })
      fire(svg, 'pointermove', { x: 300, y: 318, pressure: 0.6, t: 1200 })
      fire(svg, 'pointermove', { x: 400, y: 320, pressure: 0.6, t: 1300 })
      // The pen stays still for a second before it lifts: that hold is the snap.
      fire(svg, 'pointerup', { x: 400, y: 320, pressure: 0.6, t: 2000 })
    })

    expect(strokeCount()).toBe(1)
    expect(document.querySelector('[data-testid="ink-announce"]')?.textContent).not.toBe('')

    // One undo takes the snap back to the freehand stroke, and the stroke is still there.
    pressUndo(1)
    expect(strokeCount()).toBe(1)
    pressUndo(1)
    expect(strokeCount()).toBe(0)
  })

  it('does not snap a quick stroke', () => {
    render(<VectorInkPad />)
    const svg = surface()
    act(() => {
      fire(svg, 'pointerdown', { x: 100, y: 320, pressure: 0.6, t: 1000 })
      fire(svg, 'pointermove', { x: 250, y: 322, pressure: 0.6, t: 1030 })
      fire(svg, 'pointerup', { x: 400, y: 320, pressure: 0.6, t: 1060 })
    })
    expect(strokeCount()).toBe(1)
    expect(document.querySelector('[data-testid="ink-announce"]')?.textContent).toBe('')
  })
})
