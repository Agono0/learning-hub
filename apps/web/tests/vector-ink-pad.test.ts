import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { VectorInkPad, inkToSvg } from '../src/ui/VectorInkPad'

/** Server render of the vector ink pad: toolbar names, empty state and read-only mode (spec 18/01). */
describe('VectorInkPad', () => {
  it('renders a named toolbar and the empty state', () => {
    const html = renderToStaticMarkup(React.createElement(VectorInkPad, {}))
    for (const name of ['Pen', 'Highlighter', 'Undo', 'Redo', 'Select and move']) {
      expect(html).toContain(`aria-label="${name}"`)
    }
    expect(html).toContain('Empty ink page')
    expect(html).toContain('Start writing')
  })

  it('hides the toolbar when read only', () => {
    const html = renderToStaticMarkup(React.createElement(VectorInkPad, { readOnly: true }))
    expect(html).not.toContain('Ink tools')
    expect(html).toContain('Nothing drawn')
  })

  it('exports an svg document', () => {
    expect(inkToSvg([])).toContain('<svg')
  })

  it('uses rose, not red, for danger', () => {
    const html = renderToStaticMarkup(React.createElement(VectorInkPad, {}))
    expect(html).not.toMatch(/\bred-\d/)
  })
})
