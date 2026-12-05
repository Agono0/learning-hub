/**
 * The study-session picker lists each chosen card by its front text, and that text is a plain
 * string, so a formula arrives as `$x^2$`. The review screen and the dashboard tile typeset it;
 * the picker must not be the one screen that shows the source.
 *
 * Source contract, like the other card-face tests: `SessionCard` is a list row rendered inside the
 * studio, and what is pinned here is that the label goes through MathText rather than as a bare
 * child. The typesetting itself is covered by math-text.test.ts against the real KaTeX.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../src/components/study-session/SessionCard.tsx'), 'utf8')
const flat = src.replace(/\s+/g, ' ')

describe('the study-session card label typesets a formula', () => {
  it('renders the label through MathText', () => {
    expect(flat).toContain('<MathText text={card.label} />')
  })

  it('does not render the label as a bare child', () => {
    expect(flat).not.toContain('break-words"> {card.label} <span')
  })
})
