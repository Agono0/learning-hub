/**
 * Notation in plain-text card fields: the tokenizer every card surface shares.
 *
 * The cases that matter are the ones a learner hits by accident — a price in dollars, a `$` left
 * unclosed mid-sentence, a formula typed inside an Arabic sentence — because a card face is short and
 * a wrong guess is louder there than in a page of prose.
 */
import { describe, expect, it } from 'vitest'
import { hasMath, plainMathText, splitMath, toAnkiMath } from '../src/notation'

const kinds = (text: string) => splitMath(text).map((segment) => segment.kind)

describe('splitMath', () => {
  it('leaves text with no formula as one literal segment', () => {
    expect(splitMath('The mitochondria is the powerhouse')).toEqual([
      { kind: 'text', value: 'The mitochondria is the powerhouse' },
    ])
  })

  it('reads an inline formula and keeps the words around it', () => {
    expect(splitMath("the derivative $f'(x) = 2x$ of the curve")).toEqual([
      { kind: 'text', value: 'the derivative ' },
      { kind: 'inline', value: "f'(x) = 2x" },
      { kind: 'text', value: ' of the curve' },
    ])
  })

  it('reads a display formula', () => {
    expect(splitMath('$$\\int_0^1 x\\,dx$$')).toEqual([
      { kind: 'display', value: '\\int_0^1 x\\,dx' },
    ])
  })

  it('reads the LaTeX delimiters an imported Anki deck carries', () => {
    expect(splitMath('area \\(\\pi r^2\\) and \\(E=mc^2\\)')).toEqual([
      { kind: 'text', value: 'area ' },
      { kind: 'inline', value: '\\pi r^2' },
      { kind: 'text', value: ' and ' },
      { kind: 'inline', value: 'E=mc^2' },
    ])
    expect(kinds('\\[a^2 + b^2 = c^2\\]')).toEqual(['display'])
  })

  it('keeps a price a price', () => {
    // Two dollar signs in one sentence are money far more often than they are maths.
    expect(kinds('it costs $5 and the other $10')).toEqual(['text'])
    expect(splitMath('it costs $5 and the other $10')[0]?.value).toBe(
      'it costs $5 and the other $10',
    )
  })

  it('treats an escaped dollar sign as a literal one', () => {
    expect(splitMath('a \\$5 note')).toEqual([{ kind: 'text', value: 'a $5 note' }])
  })

  it('refuses a delimiter that never closes, and one with a space where maths cannot start', () => {
    expect(kinds('half a formula $x^2')).toEqual(['text'])
    expect(kinds('a space $ x$ is not maths')).toEqual(['text'])
    expect(kinds('a space $x $ is not maths')).toEqual(['text'])
    expect(kinds('an empty pair $$')).toEqual(['text'])
  })

  it('keeps inline maths on one line', () => {
    // A `$` that spans a line break is almost always a learner who forgot to close it.
    expect(kinds('opened $x^2\nand never closed it')).toEqual(['text'])
  })

  it('lets a display formula span lines but not a paragraph break', () => {
    expect(kinds('$$\na + b\n$$')).toEqual(['display'])
    expect(kinds('$$\na + b\n\nc\n$$')).toEqual(['text'])
  })

  it('keeps a formula inside an Arabic sentence left to right', () => {
    expect(splitMath('احسب $x^2$ ثم اكتب الناتج')).toEqual([
      { kind: 'text', value: 'احسب ' },
      { kind: 'inline', value: 'x^2' },
      { kind: 'text', value: ' ثم اكتب الناتج' },
    ])
  })

  it('reads several formulas in one string', () => {
    expect(kinds('$a$ then $$b$$ then $c$')).toEqual([
      'inline',
      'text',
      'display',
      'text',
      'inline',
    ])
  })
})

describe('hasMath', () => {
  it('is false for plain words and true once a formula appears', () => {
    expect(hasMath('no formula here')).toBe(false)
    expect(hasMath('one $x$ is enough')).toBe(true)
  })
})

describe('toAnkiMath', () => {
  it('rewrites the delimiters Anki does not read to the ones it does', () => {
    expect(toAnkiMath('the slope is $m = 2$ here')).toBe('the slope is \\(m = 2\\) here')
    expect(toAnkiMath('$$\\sum_{i=1}^n i$$')).toBe('\\[\\sum_{i=1}^n i\\]')
  })

  it('leaves an already-Anki formula alone', () => {
    expect(toAnkiMath('already \\(x^2\\) fine')).toBe('already \\(x^2\\) fine')
  })

  it('writes a literal dollar sign as a dollar sign', () => {
    expect(toAnkiMath('costs \\$5')).toBe('costs $5')
    expect(toAnkiMath('costs $5 and $10')).toBe('costs $5 and $10')
  })
})

describe('plainMathText', () => {
  it('drops the delimiters so read-aloud does not say "dollar"', () => {
    expect(plainMathText('the area is $\\pi r^2$ exactly')).toBe('the area is \\pi r^2 exactly')
  })
})
