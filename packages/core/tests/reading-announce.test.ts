/** Formula and code announcements (spec 18/07 RAX-009). */
import { describe, expect, it } from 'vitest'
import {
  codeAnnouncement,
  codeLabel,
  formulaAnnouncement,
  formulaLabel,
} from '../src/reading/announce'

describe('formulas', () => {
  it('speaks the readable form and keeps the raw expression', () => {
    expect(
      formulaAnnouncement('a squared plus b squared equals c squared', 'a^2 + b^2 = c^2'),
    ).toEqual({
      spoken: 'a squared plus b squared equals c squared',
      raw: 'a^2 + b^2 = c^2',
    })
  })

  it('falls back to the raw expression when there is no readable form', () => {
    expect(formulaAnnouncement('  ', 'x = 1').spoken).toBe('x = 1')
  })

  it('carries both forms in one label, and only one when they are the same', () => {
    expect(formulaLabel('a squared', 'a^2')).toBe('a squared (a^2)')
    expect(formulaLabel('x = 1', 'x = 1')).toBe('x = 1')
  })
})

describe('code', () => {
  it('announces the language and keeps indentation', () => {
    const code = 'def f():\n\treturn 1\n'
    const announced = codeAnnouncement(code, 'Python')
    expect(announced.language).toBe('python')
    expect(announced.text).toBe('def f():\n    return 1')
    expect(announced.lineCount).toBe(2)
  })

  it('names an unlabelled block as text', () => {
    expect(codeAnnouncement('x', null).language).toBe('text')
  })

  it('counts lines in the label', () => {
    expect(codeLabel('a\nb', 'ts')).toBe('ts, 2 lines')
    expect(codeLabel('a', 'ts')).toBe('ts, 1 line')
    expect(codeLabel('', 'ts')).toBe('ts, empty')
  })
})
