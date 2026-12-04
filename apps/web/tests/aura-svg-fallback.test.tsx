import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AuraSvg, type AuraShape } from '@/components/ui/card-aura'

const SHAPES: AuraShape[] = ['loop', 'blob', 'ribbon', 'swirl', 'heart', 'capsule', 'cloud']

/** With no stylesheet, an aura must stay small, hidden from assistive tech and never black. */
describe('AuraSvg without CSS', () => {
  it.each(SHAPES)('%s has explicit size, a cap, aria-hidden and fallback stop colours', (shape) => {
    const html = renderToStaticMarkup(<AuraSvg shape={shape} />)
    expect(html).toMatch(/<svg[^>]*width="200"/)
    expect(html).toMatch(/<svg[^>]*height="200"/)
    expect(html).toMatch(/<svg[^>]*max-width:100%/)
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/)
    const stops = html.match(/<stop\b[^>]*>/g) ?? []
    expect(stops.length).toBeGreaterThan(0)
    for (const stop of stops) expect(stop).toMatch(/stop-color="#/)
  })
})
