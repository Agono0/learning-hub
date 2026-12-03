/**
 * Source-contract test: study content is user-authored and may be Arabic, English or mixed, so
 * every card-face text block on the Review page must set `dir="auto"` (the browser then picks the
 * direction per block from its first strong character). This does NOT prove full RTL layout
 * (the surrounding chrome stays LTR); it only pins that card text is not forced LTR.
 *
 * Since a card's text can hold a formula, the words are drawn by `MathText`, which puts each formula
 * in its own `dir="ltr"` box. The direction contract therefore has two halves now: the block still
 * takes `dir="auto"` from the text, and the text is still the block's own child, not something
 * mounted elsewhere — a `dir="auto"` div that holds no text would satisfy the old assertion and fix
 * nothing.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../app/review/page.tsx'), 'utf8')

const flat = src.replace(/\s+/g, ' ')

/** A `dir="auto"` block whose own content is exactly `inner`. */
const dirAuto = (inner: string) => new RegExp(`<div dir="auto"[^>]*> ${inner} </div>`, 'g')

const occurrences = (pattern: RegExp) => [...flat.matchAll(pattern)].length

describe('review card faces use dir="auto"', () => {
  it('basic front and back, cloze text, typein and mcq questions', () => {
    // The basic front: its words, typeset for maths, inside the block that owns the direction.
    expect(occurrences(dirAuto('<MathText text=\\{front\\} />'))).toBe(1)
    // The revealed back.
    expect(occurrences(dirAuto('<MathText text=\\{content\\.basic\\.back\\} />'))).toBe(1)
    // The cloze line keeps its own block; its text and revealed answers go through MathText.
    expect(flat).toContain('<div dir="auto" className="text-xl leading-loose">')
    expect(flat).toContain('<MathText text={seg.text} />')
    expect(flat).toContain('<MathText text={seg.answer} />')
    // typein and mcq both draw their question inside a dir="auto" block.
    expect(occurrences(dirAuto('<MathText text=\\{question\\} />'))).toBe(2)
  })

  it('draws every card block through MathText, and MathText boxes a formula left to right', () => {
    // A `dir="auto"` block holding raw text would satisfy "the attribute is there" while a formula
    // on that face mirrored inside an Arabic card. So: every dir="auto" block on this page must
    // have MathText as its own child, and MathText must give each formula a dir="ltr" box.
    expect(occurrences(/<div dir="auto"/g)).toBe(5)
    // A raw expression as the block's first child is the regression: it puts `$x^2$` back on the
    // face and a formula back outside a dir="ltr" box.
    expect(flat).not.toMatch(/<div dir="auto"[^>]*> \{(?!\/)/)
    const mathText = readFileSync(join(__dirname, '../src/ui/MathText.tsx'), 'utf8')
    // The attribute line, not the doc comment that also says dir="ltr": an assertion a comment
    // can satisfy is not an assertion.
    expect(mathText).toMatch(/\n\s+dir="ltr"\n/)
  })
})
