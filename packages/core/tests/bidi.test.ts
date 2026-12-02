import { describe, expect, it } from 'vitest'
import {
  bidiRuns,
  isDigit,
  isStrongLtr,
  isStrongRtl,
  logicalSelection,
  mixedParagraphFixture,
  paragraphDirection,
  paragraphs,
} from '../src/reading/bidi'

describe('paragraph direction (VRT-001)', () => {
  it('takes the direction from the first strong character, not from the first character', () => {
    expect(paragraphDirection('الفصل الأول')).toBe('rtl')
    expect(paragraphDirection('12 الفصل')).toBe('rtl')
    expect(paragraphDirection('Page 12 الفصل')).toBe('ltr')
    expect(paragraphDirection('الفصل chapter')).toBe('rtl')
  })

  it('gives a paragraph with no strong character the document direction instead of a default', () => {
    expect(paragraphDirection('123 — 45', 'rtl')).toBe('rtl')
    expect(paragraphDirection('123 — 45', 'ltr')).toBe('ltr')
    expect(paragraphDirection('', 'rtl')).toBe('rtl')
  })

  it('gives every line its own direction and keeps the offset of each one', () => {
    const text = 'الفصل الأول\nChapter one\n12'
    const lines = paragraphs(text, 'ltr')
    expect(lines.map((line) => line.direction)).toEqual(['rtl', 'ltr', 'ltr'])
    expect(text.slice(lines[1]!.start)).toBe('Chapter one\n12')
  })
})

describe('runs (VRT-001 rules 3 and 4)', () => {
  it('keeps a number inside Arabic as a left to right run so the digits are never reversed', () => {
    const text = 'الفصل 3 من 12 chapters'
    const numbers = bidiRuns(text)
      .filter((run) => run.kind === 'number')
      .map((run) => text.slice(run.start, run.end))
    expect(numbers).toEqual(['3', '12'])
  })

  it('marks the Latin word left to right inside a right to left paragraph', () => {
    const text = 'الفصل chapter من'
    const latin = bidiRuns(text).filter((run) => run.direction === 'ltr' && run.kind === 'strong')
    expect(latin).toHaveLength(1)
    expect(text.slice(latin[0]!.start, latin[0]!.end)).toBe('chapter')
  })

  it('covers the whole paragraph with runs that do not overlap', () => {
    const text = 'ثم 2026 page. الكتاب'
    const runs = bidiRuns(text)
    expect(runs[0]!.start).toBe(0)
    expect(runs[runs.length - 1]!.end).toBe(text.length)
    for (let i = 1; i < runs.length; i += 1) expect(runs[i]!.start).toBe(runs[i - 1]!.end)
  })

  it('reads a paragraph that opens with Latin as left to right, with the Arabic as its own run', () => {
    const text = 'Chapter 1: الفصل'
    const runs = bidiRuns(text)
    expect(runs[0]!.level).toBe(2)
    expect(runs.some((run) => run.level === 1)).toBe(true)
  })

  it('classifies scripts and digits the way the runs need', () => {
    expect(isStrongRtl('ع')).toBe(true)
    expect(isStrongRtl('א')).toBe(true)
    expect(isStrongLtr('A')).toBe(true)
    expect(isDigit('٤')).toBe(true)
    expect(isDigit('4')).toBe(true)
    expect(isDigit(' ')).toBe(false)
  })
})

describe('logical selection (VRT-001 rule 5)', () => {
  it('gives the same selection whichever end the reader dragged from', () => {
    const text = 'الفصل chapter'
    const forward = logicalSelection(text, 0, 5)
    const backward = logicalSelection(text, 5, 0)
    expect(backward).toEqual(forward)
    expect(forward.text).toBe('الفصل')
  })

  it('clamps an offset past the end instead of returning a broken slice', () => {
    expect(logicalSelection('abc', -5, 99).text).toBe('abc')
  })
})

describe('the thirty paragraph fixture', () => {
  const fixture = mixedParagraphFixture()

  it('is thirty paragraphs', () => {
    expect(fixture).toHaveLength(30)
  })

  it('keeps the digits of every paragraph in their source order', () => {
    for (const paragraph of fixture) {
      const fromRuns = bidiRuns(paragraph)
        .filter((run) => run.kind === 'number')
        .map((run) => paragraph.slice(run.start, run.end))
        .join('')
      const fromSource = (paragraph.match(/[0-9\u0660-\u0669]+/g) ?? []).join('')
      expect(fromRuns).toBe(fromSource)
    }
  })

  it('gives every paragraph a direction and a full set of runs', () => {
    for (const paragraph of fixture) {
      expect(['rtl', 'ltr']).toContain(paragraphDirection(paragraph))
      const runs = bidiRuns(paragraph)
      expect(runs[runs.length - 1]!.end).toBe(paragraph.length)
    }
  })
})
