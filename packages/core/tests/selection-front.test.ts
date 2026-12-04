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

  it('says what counts as structure', () => {
    expect(selectionHasStructure(codeHtml)).toBe(true)
    expect(selectionHasStructure(tableHtml)).toBe(true)
    expect(selectionHasStructure('<p>just a paragraph</p>')).toBe(false)
    expect(selectionHasStructure(null)).toBe(false)
  })
})
