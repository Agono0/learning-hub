/**
 * A selection captured with its HTML (TXD-002 rule 9): a code selection keeps its lines, a table
 * keeps its columns, and the plain-text path keeps its 1000 character cap.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_CARD_FRONT,
  MAX_STRUCTURE_FRONT,
  selectionFront,
  selectionHasStructure,
} from '../src/capture/selection'

/** A string with an unpaired surrogate half, which is what a mid-pair cut leaves behind. */
function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1)
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true
      i += 1
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true
    }
  }
  return false
}

const codeHtml = '<pre><code>def f():\n    if x:\n        return 1\n    pass</code></pre>'
const tableHtml =
  '<table><thead><tr><th>Name</th><th>Age</th></tr></thead><tbody><tr><td>Ann</td><td>31</td></tr></tbody></table>'

describe('a structured selection becomes the card front', () => {
  it('keeps three code lines as three lines, with their indentation', () => {
    const selection = 'def f():\n    if x:\n        return 1'
    const { front, hasStructure } = selectionFront(selection, codeHtml)
    expect(hasStructure).toBe(true)
    const lines = front.split('\n').filter((line) => line.trim().length > 0)
    expect(lines.length).toBeGreaterThanOrEqual(3)
    expect(front).toContain('    if x:')
    expect(front).not.toContain('def f():    if x:')
  })

  it('keeps a table as a Markdown table', () => {
    const { front, hasStructure } = selectionFront('NameAge Ann31', tableHtml)
    expect(hasStructure).toBe(true)
    expect(front).toContain('| Name | Age |')
    expect(front).toContain('| Ann | 31 |')
  })

  it('collapses and caps the plain text when there is no structure', () => {
    const long = 'a  b\n\n c '.repeat(400)
    const { front, hasStructure } = selectionFront(long)
    expect(hasStructure).toBe(false)
    expect(front).not.toContain('\n')
    expect(front.length).toBeLessThanOrEqual(MAX_CARD_FRONT)
  })

  it('lets a structured front run past 1000 characters, up to 4000', () => {
    const body = Array.from({ length: 200 }, (_, i) => `    line ${i} = ${i}`).join('\n')
    const { front } = selectionFront('ignored', `<pre><code>${body}</code></pre>`)
    expect(front.length).toBeGreaterThan(MAX_CARD_FRONT)
    expect(front.length).toBeLessThanOrEqual(MAX_STRUCTURE_FRONT)
  })

  it('never cuts a character in half at either cap', () => {
    const plain = selectionFront('a' + '\u{1F642}'.repeat(600), null)
    expect(plain.front).toHaveLength(MAX_CARD_FRONT - 1)
    expect(hasLoneSurrogate(plain.front)).toBe(false)
    const structured = selectionFront(
      'ignored',
      `<pre><code>${'\u{1F642}'.repeat(2100)}</code></pre>`,
    )
    expect(structured.hasStructure).toBe(true)
    expect(structured.front.length).toBeLessThanOrEqual(MAX_STRUCTURE_FRONT)
    expect(hasLoneSurrogate(structured.front)).toBe(false)
  })

  it('says what counts as structure', () => {
    expect(selectionHasStructure(codeHtml)).toBe(true)
    expect(selectionHasStructure(tableHtml)).toBe(true)
    expect(selectionHasStructure('<p>just a paragraph</p>')).toBe(false)
    expect(selectionHasStructure(null)).toBe(false)
  })
})
