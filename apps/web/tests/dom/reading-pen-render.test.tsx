/**
 * Pen input on the ink surface, rendered (RV-5a, section 5 of #2065).
 *
 * `VectorInkPad` is the annotation surface the reader draws on. It reads `pointerType` and `pressure`
 * from the pointer events: a pen that reports a real pressure (not 0, not the 0.5 a mouse reports)
 * marks the pad as a stylus, the stroke keeps each point's pressure, and a pressure-enabled preset
 * scales the committed width by the mean pressure (`widthAtPressure`). This dispatches those events
 * with `pointerType: "pen"` and asserts the committed stroke. It is a DOM test, not a hardware run:
 * tilt, hover distance, palm rejection and the digitizer's real event rate are not exercised.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { widthAtPressure, type InkPreset } from '@learning-hub/core/ink/presets'
import type { InkStroke } from '@learning-hub/core/ink'
import { en as en_pen } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-pen'
import { VectorInkPad } from '../../src/ui/VectorInkPad'

/**
 * The width the pad draws with before a preset is picked (its own default, `state.width`). The preset
 * below declares 4, but the pad only applies a preset's width when the reader picks it, so the first
 * stroke on a freshly mounted pad is 3 wide. That is recorded in section-5-renders.md as an
 * observation; this test pins the behaviour as it is.
 */
const BASE_WIDTH = 3
const PRESET_WIDTH = 4
const FLOOR = 0.2
const preset: InkPreset = {
  id: 'rv5a-pen',
  name: en_pen['pen.smooth.pen'],
  tool: 'pen',
  pattern: 'solid',
  width: PRESET_WIDTH,
  colorSlots: ['#111111'],
  pressure: { enabled: true, floor: FLOOR },
  sort: 0,
}

afterEach(cleanup)

/** Draw one stroke of three moves and return what the pad committed. */
function draw(pointerType: string, pressures: [number, number, number, number]): InkStroke {
  const onChange = vi.fn()
  const { container } = render(<VectorInkPad presets={[preset]} onChange={onChange} />)
  const svg = container.querySelector('svg[role="img"]') as SVGSVGElement
  // happy-dom has no pointer capture, which the pad calls on down and up.
  svg.setPointerCapture = () => {}
  svg.releasePointerCapture = () => {}
  const at = (i: number, pressure: number) => ({
    pointerType,
    pointerId: 1,
    pressure,
    clientX: 10 + i * 40,
    clientY: 10 + i * 25,
    buttons: 1,
  })
  fireEvent.pointerDown(svg, at(0, pressures[0]))
  fireEvent.pointerMove(svg, at(1, pressures[1]))
  fireEvent.pointerMove(svg, at(2, pressures[2]))
  fireEvent.pointerMove(svg, at(3, pressures[3]))
  fireEvent.pointerUp(svg, { ...at(3, 0), buttons: 0 })
  const calls = onChange.mock.calls
  const strokes = calls[calls.length - 1]![0] as InkStroke[]
  expect(strokes).toHaveLength(1)
  return strokes[0]!
}

describe('a pen on the ink pad', () => {
  it('keeps each point pressure and scales the stroke width by the mean pressure', () => {
    const stroke = draw('pen', [0.9, 0.9, 0.9, 0.9])
    expect(stroke.points.length).toBeGreaterThanOrEqual(2)
    expect(stroke.points.every((p) => p.p === 0.9)).toBe(true)
    expect(stroke.width).toBeCloseTo(widthAtPressure({ ...preset, width: BASE_WIDTH }, 0.9), 5)
    expect(stroke.width).toBeLessThan(BASE_WIDTH)
  })

  it('draws a heavier line for a harder press than a lighter one', () => {
    const light = draw('pen', [0.2, 0.2, 0.2, 0.2])
    const hard = draw('pen', [1, 1, 1, 1])
    expect(hard.width).toBeGreaterThan(light.width)
    expect(hard.width).toBeCloseTo(BASE_WIDTH, 5)
  })

  it('treats a pen that reports no pressure like a mouse: 0.5 per point, base width', () => {
    const stroke = draw('pen', [0, 0, 0, 0])
    expect(stroke.points.every((p) => p.p === 0.5)).toBe(true)
    expect(stroke.width).toBe(BASE_WIDTH)
  })

  it('does not scale a mouse stroke, even for a pressure-enabled preset', () => {
    const stroke = draw('mouse', [0.5, 0.5, 0.5, 0.5])
    expect(stroke.width).toBe(BASE_WIDTH)
  })
})
