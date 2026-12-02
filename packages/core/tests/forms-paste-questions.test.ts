/**
 * Pasting a question list into the builder (QIM-001/QIM-002, spec 14.120).
 *
 * The preview is the product, so these cases are about what the preview shows:
 * a conservative guess marked as a guess, the lines that were dropped counted,
 * and the field limit cutting the paste rather than letting it half-succeed.
 */
import { describe, expect, it } from 'vitest'
import { pasteSummary, proposeFieldsFromPaste } from '../src/forms'

describe('the conservative guess (QIM-001 rule 2)', () => {
  it('proposes short text for a question, and says the type was guessed', () => {
    const out = proposeFieldsFromPaste('What is your name?')
    expect(out.proposals).toEqual([
      { title: 'What is your name?', type: 'text', options: [], guessed: true, line: 1 },
    ])
  })

  it('proposes a dropdown when a colon is followed by a real list', () => {
    const out = proposeFieldsFromPaste('Pick a colour: red, green, blue')
    expect(out.proposals[0].type).toBe('select')
    expect(out.proposals[0].options).toEqual(['red', 'green', 'blue'])
    expect(out.proposals[0].title).toBe('Pick a colour')
    expect(out.proposals[0].guessed).toBe(false)
  })

  it('treats one item after a colon as text, because a colon is ordinary punctuation', () => {
    const out = proposeFieldsFromPaste('Note: bring a pen?')
    expect(out.proposals[0].type).toBe('text')
  })

  it('reads an Arabic list with its own comma', () => {
    const out = proposeFieldsFromPaste('اختر اللون: أحمر، أخضر، أزرق')
    expect(out.proposals[0].type).toBe('select')
    expect(out.proposals[0].options).toEqual(['أحمر', 'أخضر', 'أزرق'])
    // The Arabic title keeps its direction in the preview.
    expect(out.proposals[0].title).toBe('اختر اللون')
  })
})

describe('what the paste reports (rules 3 and 4)', () => {
  it('counts the lines it dropped instead of dropping them silently', () => {
    const out = proposeFieldsFromPaste('Name?\n\n...\nEmail?\n')
    expect(out.proposals).toHaveLength(2)
    // The blank line inside the block and the punctuation-only line are both
    // reported; the trailing newline is not a lost question.
    expect(out.dropped).toBe(2)
    expect(out.droppedLines).toEqual([2, 3])
  })

  it('does not count the trailing newline of a paste as a lost question', () => {
    expect(proposeFieldsFromPaste('Name?\n').dropped).toBe(0)
  })

  it('adds up to the field limit and says how many lines were left out', () => {
    const out = proposeFieldsFromPaste('A?\nB?\nC?\nD?', { remaining: 2 })
    expect(out.proposals.map((p) => p.title)).toEqual(['A?', 'B?'])
    expect(out.overflow).toBe(2)
  })

  it('proposes nothing at all when the form has no room left', () => {
    const out = proposeFieldsFromPaste('A?\nB?', { remaining: 0 })
    expect(out.proposals).toEqual([])
    expect(out.overflow).toBe(2)
  })
})

describe('the preview summary', () => {
  it('carries the counts the preview sentence needs', () => {
    const out = proposeFieldsFromPaste('Name?\nColour: red, blue\n\n', { remaining: 1 })
    expect(pasteSummary(out)).toEqual({ proposed: 1, dropped: 1, overflow: 1, guessed: 1 })
  })
})
