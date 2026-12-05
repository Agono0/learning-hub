/**
 * The snippet is marked from the engine's ranges, never by looking for the words again
 * (QRY-005 rule 6): the component slices the text, so the mark covers exactly what matched and a
 * range that does not fit is skipped rather than patched up.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Marked, matchCountLabel } from '@/components/SearchMarks'

const render = (text: string, ranges?: { start: number; end: number }[]) =>
  renderToStaticMarkup(createElement(Marked, { text, ranges }))

describe('Marked', () => {
  it('wraps exactly the ranges it was given', () => {
    expect(
      render('the plan and the plan', [
        { start: 4, end: 8 },
        { start: 17, end: 21 },
      ]),
    ).toBe(
      'the <mark class="search-mark">plan</mark> and the <mark class="search-mark">plan</mark>',
    )
  })

  it('marks nothing when the engine sent no ranges', () => {
    expect(render('a title only hit', [])).toBe('a title only hit')
    expect(render('a title only hit')).toBe('a title only hit')
  })

  it('skips a range that does not fit the text instead of inventing one', () => {
    expect(render('short', [{ start: 2, end: 99 }])).toBe('short')
    expect(render('short', [{ start: 3, end: 1 }])).toBe('short')
  })

  it('keeps Arabic text and its direction marks in place', () => {
    const text = '\u062E\u0637\u0629 \u0627\u0644\u0631\u0628\u0639'
    const html = render(text, [{ start: 4, end: 9 }])
    expect(html).toBe(
      '\u062E\u0637\u0629 <mark class="search-mark">\u0627\u0644\u0631\u0628\u0639</mark>',
    )
  })
})

describe('the match count', () => {
  it('says how many matches only when there is more than one', () => {
    expect(matchCountLabel(3)).toBe('3 matches')
    expect(matchCountLabel(1)).toBeNull()
    expect(matchCountLabel(0)).toBeNull()
    expect(matchCountLabel(undefined)).toBeNull()
  })
})
