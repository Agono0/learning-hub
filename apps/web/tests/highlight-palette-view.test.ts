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
import { DEFAULT_HIGHLIGHT_PALETTE } from '@learning-hub/core/annotations/palette'

const names = { yellow: 'Yellow', green: 'Green', blue: 'Blue', pink: 'Pink' } as const

const html = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(HighlightPalette, {
      colors: DEFAULT_HIGHLIGHT_PALETTE,
      names,
      sectionLabel: 'Highlight colours',
      description: 'Each colour can mean something of your own.',
      meaningHint: 'what does it mean?',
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
    expect(html({ colors })).toContain('Green: definition')
  })

  it('paints each swatch with its own colour and hides it from a screen reader', () => {
    const out = html()
    expect(out).toContain('#fdf6b2')
    expect(out).toContain('aria-hidden')
  })

  it('takes the legend landmark and its words from the caller, so they can be translated (AMB-4)', () => {
    const out = html({
      sectionLabel: 'ألوان التظليل',
      description: 'لكل لون معنى خاص بك.',
      meaningHint: 'ماذا يعني؟',
    })
    expect(out).toContain('aria-label="ألوان التظليل"')
    expect(out).toContain('لكل لون معنى خاص بك.')
    expect(out).toContain('Yellow: ماذا يعني؟')
    // The English literal the component used to own is gone from its own output.
    expect(out).not.toContain('Highlight colours')
  })

  it('shows a refusal when a colour was not accepted', () => {
    expect(html()).not.toContain('too dark')
    expect(html({ refusal: 'That colour is too dark to read text on.' })).toContain('too dark')
  })
})
