import { describe, expect, it } from 'vitest'
import {
  chapterPlainText,
  linesOf,
  renderChapter,
  renderLine,
  runsAreLossless,
} from '../src/reading/reader-line'
import { mixedParagraphFixture } from '../src/reading/bidi'

describe('linesOf', () => {
  it('separates headings from text and keeps the heading level', () => {
    const lines = linesOf('# Title\n\nbody\n\n## Sub')
    expect(lines.map((l) => l.kind)).toEqual(['heading', 'blank', 'text', 'blank', 'heading'])
    expect(lines[0]!.level).toBe(1)
    expect(lines[4]!.level).toBe(2)
  })

  it('drops list markers so the reader does not show markdown punctuation as text', () => {
    expect(linesOf('- first item')[0]!.text).toBe('first item')
    expect(linesOf('1. first item')[0]!.text).toBe('first item')
  })

  it('treats a whitespace-only line as blank', () => {
    expect(linesOf('   ')[0]!.kind).toBe('blank')
  })
})

describe('renderLine', () => {
  it('puts a number inside Arabic text in its own left-to-right run', () => {
    const line = renderLine({ text: 'الفصل 12 من الكتاب', kind: 'text', level: null }, 'rtl')
    const number = line.runs.find((run) => run.kind === 'number')
    expect(number?.text).toBe('12')
    expect(number?.dir).toBe('ltr')
  })

  it('keeps a Latin word left to right inside an Arabic line', () => {
    const line = renderLine({ text: 'ثم يشرح Anki بالتفصيل', kind: 'text', level: null }, 'rtl')
    expect(line.runs.some((run) => run.dir === 'ltr' && run.text.includes('Anki'))).toBe(true)
  })

  it('gives a line with no strong character the book direction', () => {
    const rtl = renderLine({ text: '123 — 456', kind: 'text', level: null }, 'rtl')
    expect(rtl.runs[0]!.dir).toBe('ltr') // a digit run is left to right even in an RTL book
    const punctuation = renderLine({ text: '— —', kind: 'text', level: null }, 'rtl')
    expect(punctuation.runs[0]!.dir).toBe('rtl')
  })

  it('has no runs for a blank line', () => {
    const blank = renderLine({ text: '', kind: 'blank', level: null }, 'rtl')
    expect(blank.runs).toEqual([])
  })

  it('reassembles every run into the line it came from', () => {
    for (const text of mixedParagraphFixture()) {
      const line = renderLine({ text, kind: 'text', level: null }, 'rtl')
      expect(runsAreLossless(line)).toBe(true)
    }
  })
})

describe('renderChapter', () => {
  it('renders a mixed chapter without losing a character', () => {
    const markdown = ['# الفصل الأول', '', 'يشرح الكتاب 12 فكرة في Anki.', '', '- نقطة أولى'].join('\n')
    const lines = renderChapter(markdown, 'rtl')
    expect(lines.every(runsAreLossless)).toBe(true)
    expect(lines.filter((l) => l.kind === 'heading')).toHaveLength(1)
  })

  it('keeps diacritics in the text it renders', () => {
    const line = renderLine({ text: 'مُحَمَّدٌ', kind: 'text', level: null }, 'rtl')
    expect(line.runs.map((r) => r.text).join('')).toBe('مُحَمَّدٌ')
  })
})

describe('chapterPlainText', () => {
  it('gives the book text without markdown markers', () => {
    expect(chapterPlainText('# Title\n\nbody')).toBe('Title\n\nbody')
  })
})
