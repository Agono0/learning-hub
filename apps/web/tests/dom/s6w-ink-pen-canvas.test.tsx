/**
 * ZNE-007 read by the real region layer (section 6 slice S6-W; INK zones decision in PR #2088):
 * grid snap on a drag, palm rejection around a pen, and the handle size.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RegionPenPrefs } from '@learning-hub/core/zones/index'

vi.mock('@/lib/transport', () => ({
  HubApiError: class extends Error {},
  apiGet: async () => ({ regions: [] }),
  apiSend: async () => ({ ok: true }),
}))

import { RegionLayer, useInkRegions } from '../../src/components/ink/InkRegions'

const t = (key: string) => key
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

function Harness({ pen }: { pen: RegionPenPrefs }) {
  const state = useInkRegions({
    ownerType: 'page',
    ownerId: 'ink-main',
    getStrokes: () => [],
    pageSize: { width: 1000, height: 640 },
    pen,
    t,
  })
  return (
    <div>
      <button onClick={() => state.setMode('mark')}>mark</button>
      <RegionLayer state={state} t={t} highlightId={null} />
    </div>
  )
}

function pointer(el: Element, type: string, x: number, y: number, kind = 'mouse', width = 0) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const fields = { clientX: x, clientY: y, pointerId: 1, pointerType: kind, width, height: width }
  for (const [k, v] of Object.entries(fields))
    Object.defineProperty(event, k, { value: v, configurable: true })
  act(() => {
    el.dispatchEvent(event)
  })
}

function mount(pen: RegionPenPrefs) {
  render(<Harness pen={pen} />)
  fireEvent.click(screen.getByText('mark'))
  const layer = screen.getByTestId('ink-region-layer')
  Object.defineProperty(layer, 'getBoundingClientRect', { value: () => BOX })
  return layer
}

afterEach(() => cleanup())

describe('ZNE-007 on the region layer', () => {
  it('snaps a marked rectangle to the grid', () => {
    const layer = mount({ handle: 'normal', grid: 'coarse', palm: true })
    pointer(layer, 'pointerdown', 120, 140)
    pointer(layer, 'pointermove', 460, 330)
    const style = screen.getByTestId('ink-region-draft').getAttribute('style') ?? ''
    expect(style).toContain('left: 10%')
    expect(style).toContain('top: 20%')
    expect(style).toContain('width: 35%')
  })

  it('leaves the rectangle free with the grid off', () => {
    const layer = mount({ handle: 'normal', grid: 'off', palm: true })
    pointer(layer, 'pointerdown', 120, 128)
    pointer(layer, 'pointermove', 460, 330)
    expect(screen.getByTestId('ink-region-draft').getAttribute('style')).toContain('left: 12%')
  })

  it('ignores a resting palm while the pen is down, and a wide touch on its own', () => {
    const layer = mount({ handle: 'normal', grid: 'off', palm: true })
    pointer(layer, 'pointerdown', 100, 100, 'pen')
    pointer(layer, 'pointerdown', 700, 500, 'touch')
    pointer(layer, 'pointermove', 700, 500, 'touch')
    pointer(layer, 'pointermove', 300, 300, 'pen')
    const style = screen.getByTestId('ink-region-draft').getAttribute('style') ?? ''
    expect(style).toContain('left: 10%')
    pointer(layer, 'pointerup', 300, 300, 'pen')
    cleanup()
    const layer2 = mount({ handle: 'normal', grid: 'off', palm: true })
    pointer(layer2, 'pointerdown', 100, 100, 'touch', 80)
    pointer(layer2, 'pointermove', 300, 300, 'touch', 80)
    expect(screen.queryByTestId('ink-region-draft')).toBeNull()
  })

  it('lets the touch through when palm rejection is off', () => {
    const layer = mount({ handle: 'normal', grid: 'off', palm: false })
    pointer(layer, 'pointerdown', 100, 100, 'touch', 80)
    pointer(layer, 'pointermove', 300, 300, 'touch', 80)
    expect(screen.getByTestId('ink-region-draft')).toBeTruthy()
  })
})
