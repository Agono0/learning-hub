import { describe, expect, it } from 'vitest'
import {
  CODE_MAX_CHARS,
  clampCode,
  codeAtLimit,
  codeCopyText,
  codeLimitNotice,
  codePrintLines,
  codeText,
  codeView,
  pasteCode,
} from '../src/blocks/code'

const snippet = 'function add(a, b) {\n\treturn a + b\n}'

describe('a block that holds a short piece of code (DSG-14400)', () => {
  it('keeps every space and tab as typed', () => {
    expect(codeText(snippet)).toBe(snippet)
    expect(codeText('    four spaces')).toBe('    four spaces')
    expect(codeText('  trailing  ')).toBe('  trailing  ')
  })

  it('draws in a fixed width face at the page size, never the page style', () => {
    const view = codeView({ text: snippet })
    expect(view.font).toBe('mono')
    expect(view.sizeStep).toBe('body')
  })

  it('cuts a long line instead of wrapping it', () => {
    expect(codeView({ text: snippet }).wrap).toBe(false)
  })

  it('never colours the text and never guesses a language', () => {
    const view = codeView({ text: snippet })
    expect(view.colouring).toBe(false)
    expect(view.language).toBeNull()
  })

  it('always draws left to right, even on an Arabic page', () => {
    expect(codeView({ text: snippet }).dir).toBe('ltr')
  })

  it('never changes a quote or a bracket', () => {
    const quotes = `const s = "a" + 'b' + \`c\` + [1, 2]`
    expect(codeText(quotes)).toBe(quotes)
  })

  it('says nothing about an empty block', () => {
    expect(codeView({ text: '' }).notice).toBeNull()
    expect(codeView({ text: '' }).text).toBeNull()
  })
})

describe('code a user copies out of a block (DSG-14401)', () => {
  it('copies the whole text as plain text with nothing added', () => {
    expect(codeCopyText(snippet)).toBe(snippet)
    expect(codeCopyText(null)).toBe('')
  })

  it('copies the whole line even when it is cut on screen', () => {
    const long = `const value = "${'x'.repeat(300)}"`
    expect(codeCopyText(long)).toBe(long)
  })
})

describe('a code block in a printout (DSG-14402)', () => {
  it('keeps the lines in their order, once each', () => {
    expect(codePrintLines(snippet)).toEqual(['function add(a, b) {', '\treturn a + b', '}'])
    expect(codePrintLines(null)).toEqual([])
  })

  it('prints no copy control', () => {
    expect(codeView({ text: snippet }).printCopyControl).toBe(false)
  })
})

describe('a code block the user pastes into (DSG-14403)', () => {
  it('drops invisible marks and keeps tabs', () => {
    expect(pasteCode('a\u200Bb\u00ADc')).toBe('abc')
    expect(pasteCode('a\tb')).toBe('a\tb')
    expect(pasteCode('line one\r\nline two')).toBe('line one\nline two')
  })

  it('stops at the limit and says so in one line', () => {
    const long = 'x'.repeat(CODE_MAX_CHARS + 40)
    expect(clampCode(long)).toHaveLength(CODE_MAX_CHARS)
    expect(codeAtLimit(long)).toBe(true)
    expect(codeLimitNotice(long)).toBe('designer.code.limit')
    expect(codeLimitNotice('short')).toBeNull()
  })
})

describe('what a code block never does (DSG-14404)', () => {
  it('never runs the text and never offers to', () => {
    expect(codeView({ text: 'rm -rf /' }).run).toBe(false)
  })
})
