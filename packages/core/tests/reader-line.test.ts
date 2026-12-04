import { describe, expect, it } from 'vitest'
import {
  chapterPlainText,
  linesOf,
  renderChapter,
  renderLine,
  runsAreLossless,
} from '../src/reading/reader-line'
import { mixedParagraphFixture } from '../src/reading/bidi'
import { chapterNotes } from '../src/reading/epub-links'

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
    const markdown = ['# الفصل الأول', '', 'يشرح الكتاب 12 فكرة في Anki.', '', '- نقطة أولى'].join(
      '\n',
    )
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

describe('a chapter that carries notes', () => {
  const chapter = [
    'The café has not changed in thirty years.[^n1] Its chairs are the same.[^n1]',
    '',
    'A third thing happened, and it is not annotated.[^n2]',
    '',
    '[^n1]: The café was called Hamdy.',
    'It opened in 1994.',
    '[^n2]: A note nobody points at is still a note.',
  ].join('\n')

  it('does not print a reference into the sentence', () => {
    const lines = linesOf(chapter)
    expect(lines[0].text).toBe('The café has not changed in thirty years. Its chairs are the same.')
    expect(lines[2].text).toBe('A third thing happened, and it is not annotated.')
    expect(lines.map((line) => line.text).join('\n')).not.toContain('[^')
  })

  it('does not print a definition as a body paragraph, including its wrapped line', () => {
    const lines = linesOf(chapter)
    const printed = lines.map((line) => line.text).join('\n')
    expect(printed).not.toContain('[^')
    expect(printed).not.toContain('The café was called Hamdy.')
    expect(printed).not.toContain('It opened in 1994.')
  })

  it('still lists every note under the chapter, referenced twice or never', () => {
    const notes = chapterNotes(chapter)
    expect(notes.map((note) => note.id)).toEqual(['n1', 'n2'])
    expect(notes[0].text).toBe('The café was called Hamdy. It opened in 1994.')
    expect(notes[1].text).toBe('A note nobody points at is still a note.')
  })

  it('keeps the runs lossless after the substitution', () => {
    for (const line of renderChapter(chapter, 'ltr')) {
      expect(runsAreLossless(line)).toBe(true)
    }
  })
})
