/**
 * Anki export carries a formula as a formula.
 *
 * Anki's MathJax reads `\(…\)` and `\[…\]`; it does not read `$…$`. A deck exported before this
 * arrived on the other side with the delimiters as five literal characters on the card, so the learner
 * saw `$x^2$` in Anki and a typeset formula in the hub — the same card, two different answers to
 * "does this app understand maths".
 */
import { describe, expect, it } from 'vitest'
import { formatAnkiTxt } from '../src/anki-export'

const lines = (text: string) => text.split('\n')
const dataLines = (text: string) => lines(text).filter((line) => !line.startsWith('#'))

describe('formatAnkiTxt and maths', () => {
  it('rewrites an inline formula to the delimiters Anki reads, in both faces', () => {
    const text = formatAnkiTxt({
      name: 'Calculus',
      cards: [
        {
          type: 'basic',
          content: { basic: { front: 'What is $\\frac{d}{dx}x^2$?', back: '$2x$' } },
        },
      ],
    })
    const [row] = dataLines(text)
    expect(row).toBe('What is \\(\\frac{d}{dx}x^2\\)?\t\\(2x\\)')
  })

  it('rewrites a display formula', () => {
    const text = formatAnkiTxt({
      name: 'Physics',
      cards: [{ type: 'basic', content: { basic: { front: 'Energy?', back: '$$E = mc^2$$' } } }],
    })
    expect(dataLines(text)[0]).toBe('Energy?\t\\[E = mc^2\\]')
  })

  it('keeps the cloze markers while rewriting the formula inside the line', () => {
    const text = formatAnkiTxt({
      name: 'Geometry',
      cards: [
        {
          type: 'cloze',
          content: {
            cloze: {
              text: 'The area is $\\pi r^2$ for {{c1::radius}} $r$',
              answers: ['r'],
              mode: 'basic',
            },
          },
        },
      ],
    })
    expect(dataLines(text)[0]).toBe('The area is \\(\\pi r^2\\) for {{c1::radius}} \\(r\\)')
  })

  it('writes money as money', () => {
    const text = formatAnkiTxt({
      name: 'Economics',
      cards: [
        {
          type: 'basic',
          content: { basic: { front: 'It costs $5 and the other $10', back: 'cheaper' } },
        },
      ],
    })
    expect(dataLines(text)[0]).toBe('It costs $5 and the other $10\tcheaper')
  })

  it('leaves a card with no formula byte-identical to the text it was given', () => {
    const text = formatAnkiTxt({
      name: 'Plain',
      cards: [
        { type: 'basic', content: { basic: { front: 'Capital of France?', back: 'Paris' } } },
      ],
    })
    expect(dataLines(text)[0]).toBe('Capital of France?\tParis')
    expect(lines(text).slice(0, 3)).toEqual(['#separator:tab', '#html:true', '#deck:Plain'])
  })

  it('keeps the tags column in place when a formula sits in the text', () => {
    const text = formatAnkiTxt({
      name: 'Tagged',
      cards: [
        {
          type: 'basic',
          content: { basic: { front: '$a^2$', back: '$b^2$' } },
          tags: ['algebra'],
        },
      ],
    })
    expect(lines(text)[3]).toBe('#tags column:3')
    expect(dataLines(text)[0]).toBe('\\(a^2\\)\t\\(b^2\\)\talgebra')
  })
})
