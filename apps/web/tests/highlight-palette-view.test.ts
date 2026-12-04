/**
 * The highlight legend (spec 18.03, ANN-004).
 *
 * The legend's job is that colour is never the only carrier: each swatch is labelled by name and, when the
 * reader gave one, by its meaning. The cases check exactly that plus the refusal line.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { HighlightPalette } from '../src/components/reading/HighlightPalette'
// The surface registers its lanes before it renders; the legend reads the catalog, so this test does too.
import '../src/components/reading/reading-lane-catalogs'
import { DEFAULT_HIGHLIGHT_PALETTE } from '@learning-hub/core/annotations/palette'
import { en as paletteEn } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5y-reading'

// The legend's words come from the lane catalog, so this test asserts with the strings the surface
// actually renders rather than copies of them.
const names = {
  yellow: paletteEn['s5rv5y.palette.slotYellow'],
  green: paletteEn['s5rv5y.palette.slotGreen'],
  blue: paletteEn['s5rv5y.palette.slotBlue'],
  pink: paletteEn['s5rv5y.palette.slotPink'],
} as const

const html = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(HighlightPalette, {
      colors: DEFAULT_HIGHLIGHT_PALETTE,
      names,
      onMeaning: () => {},
      ...over,
    }),
  )

describe('HighlightPalette', () => {
  it('shows one labelled input per colour', () => {
    const out = html()
    for (const name of Object.values(names)) expect(out).toContain(`${name}: what does it mean?`)
  })

  it('names a colour by its meaning when the reader gave one', () => {
    const colors = DEFAULT_HIGHLIGHT_PALETTE.map((c) =>
      c.slot === 'green' ? { ...c, meaning: 'definition' } : c,
    )
    expect(html({ colors })).toContain(`${names.green}: definition`)
  })

  it('paints each swatch with its own colour and hides it from a screen reader', () => {
    const out = html()
    expect(out).toContain('#fdf6b2')
    expect(out).toContain('aria-hidden')
  })

  it('reads the legend landmark and its caption from the catalog, not from literals (AMB-4)', () => {
    const out = html()
    expect(out).toContain(`aria-label="${paletteEn['s5rv5y.palette.label']}"`)
    expect(out).toContain(paletteEn['s5rv5y.palette.caption'])
  })

  it('shows a refusal when a colour was not accepted', () => {
    expect(html()).not.toContain('too dark')
    expect(html({ refusal: 'That colour is too dark to read text on.' })).toContain('too dark')
  })
})
