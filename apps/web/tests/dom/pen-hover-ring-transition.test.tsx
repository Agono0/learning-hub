/**
 * The pen hover ring animates its own geometry and nothing else.
 *
 * It carried `transition-all`, so every property on the circle - including the
 * layout properties the browser only happens to interpolate here - was in the
 * transition, and the sheet felt heavy on a phone. The ring moves by cx, cy and
 * r, so those three are the transition. This test renders the sheet, hovers the
 * test pad with a pen, and reads the class the ring actually gets.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

;(globalThis as unknown as { React: typeof React }).React = React

import { DEFAULT_PEN_EXTRAS } from '@learning-hub/core/ink/pen-settings'
import type { PenSettings } from '@learning-hub/core/ink/pen-settings'
import { PenSettingsSheet } from '../../src/components/reading/PenSettingsSheet'

const settings: PenSettings = { ...DEFAULT_PEN_EXTRAS, deviceId: 'test-device' }
const t = (key: string) => key

afterEach(cleanup)

function hoverWithPen() {
  const pad = screen.getByTestId('pen-test-pad')
  fireEvent.pointerMove(pad, {
    pointerType: 'pen',
    buttons: 0,
    clientX: 40,
    clientY: 30,
    pressure: 0,
  })
  return screen.getByTestId('pen-hover-ring')
}

describe('the pen hover ring', () => {
  it('transitions its geometry, not every property', () => {
    render(<PenSettingsSheet open onClose={vi.fn()} settings={settings} onChange={vi.fn()} t={t} />)
    const ring = hoverWithPen()
    const cls = ring.getAttribute('class') ?? ''
    expect(cls).toContain('transition-[cx,cy,r]')
    expect(cls).not.toContain('transition-all')
  })

  it('still gets a ring to animate at all', () => {
    render(<PenSettingsSheet open onClose={vi.fn()} settings={settings} onChange={vi.fn()} t={t} />)
    const ring = hoverWithPen()
    // The ring is positioned by the three properties the transition names.
    expect(ring.getAttribute('cx')).toBe('40')
    expect(ring.getAttribute('cy')).toBe('30')
    expect(Number(ring.getAttribute('r'))).toBeGreaterThan(0)
  })
})
