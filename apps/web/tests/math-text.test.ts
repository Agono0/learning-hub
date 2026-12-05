/**
 * Maths on a card face.
 *
 * Two properties are worth a test because both are invisible in a screenshot: the card never goes
 * blank while KaTeX loads (the server render, and a browser with the chunk blocked, must show the
 * learner's own words), and a formula is its own left-to-right box inside an Arabic card.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { MathText, mathSegmentHtml, type MathRenderer } from '../src/ui/MathText'

const katexRenderer = katex as unknown as MathRenderer

function render(text: string, renderer?: MathRenderer): string {
  return renderToStaticMarkup(
    React.createElement(MathText, { text, ...(renderer ? { renderer } : {}) }),
  )
}

describe('MathText before KaTeX arrives', () => {
  it('renders a card with no formula as its own text and loads nothing', () => {
    const html = render('Capital of France?')
    expect(html).toBe('<span>Capital of France?</span>')
  })

  it('renders the stored string unchanged, delimiters and all, so the card is never blank', () => {
    // This is also what the server render produces: KaTeX is imported on the client only.
    expect(render('What is $x^2$?')).toBe('<span>What is $x^2$?</span>')
  })
})

describe('MathText with a renderer', () => {
  it('typesets an inline formula and keeps the words around it', () => {
    const html = render('What is $x^2$?', katexRenderer)
    expect(html).toContain('What is ')
    expect(html).toContain('?')
    expect(html).toContain('data-math="inline"')
    expect(html).toContain('class="katex"')
    // The source is no longer on screen as literal text.
    expect(html).not.toContain('$x^2$')
  })

  it('gives a screen reader the MathML, not the stored source', () => {
    // KaTeX emits the formula twice: the visual HTML, which is aria-hidden, and the MathML, which
    // is what a screen reader announces. So assistive tech reads "x squared", never "$x^2$".
    const html = render('What is $x^2$?', katexRenderer)
    expect(html).toContain('katex-mathml')
    expect(html).toContain('aria-hidden="true"')
  })

  it('gives a display formula its own centred block', () => {
    const html = render('$$\\int_0^1 x\\,dx$$', katexRenderer)
    expect(html).toContain('data-math="display"')
    expect(html).toContain('math-display')
    expect(html).toContain('katex-display')
  })

  it('keeps a formula left to right inside an Arabic card', () => {
    const html = render('احسب $x^2$', katexRenderer)
    expect(html).toContain('dir="ltr"')
    expect(html).toContain('احسب')
  })

  it('still shows a formula KaTeX cannot parse, as the learner typed it', () => {
    const html = render('$\\notarealcommand{x}$', katexRenderer)
    // KaTeX renders an unknown command rather than throwing (throwOnError: false).
    expect(html).toContain('katex')
  })

  it('keeps a price literal', () => {
    expect(render('it costs $5 and the other $10', katexRenderer)).toBe(
      '<span>it costs $5 and the other $10</span>',
    )
  })
})

describe('mathSegmentHtml', () => {
  it('returns null instead of throwing when the renderer refuses', () => {
    const broken: MathRenderer = {
      renderToString: () => {
        throw new Error('no')
      },
    }
    expect(mathSegmentHtml(broken, 'x^2', false)).toBeNull()
  })
})
