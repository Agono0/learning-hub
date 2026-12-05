import { describe, expect, it } from 'vitest'
import {
  applyRefusal,
  applyTemplateBody,
  dedupeTemplateName,
  uniqueTemplateName,
} from '../src/pages/template-apply'

describe('apply refusals (PGS-262)', () => {
  it('refuses a locked page for both modes', () => {
    expect(applyRefusal('insert', { locked: true, markdown: '' })).toBe('locked')
    expect(applyRefusal('replace', { locked: true, markdown: '' })).toBe('locked')
  })
  it('offers replace only on a blank page', () => {
    expect(applyRefusal('replace', { locked: false, markdown: ' \n\n' })).toBeNull()
    expect(applyRefusal('replace', { locked: false, markdown: 'text' })).toBe('not-empty')
    expect(applyRefusal('insert', { locked: false, markdown: 'text' })).toBeNull()
  })
})

describe('applyTemplateBody', () => {
  const page = 'First\n\nSecond block\nstill second\n\nThird'
  it('inserts after the block holding the caret and keeps the rest', () => {
    const r = applyTemplateBody('insert', page, '## T\n', page.indexOf('Second') + 3)
    expect(r.markdown).toBe('First\n\nSecond block\nstill second\n\n## T\n\nThird')
    expect(r.markdown.slice(r.insertedAt)).toMatch(/^## T/)
  })
  it('appends with no caret or a caret past the end, and fills a blank page', () => {
    expect(applyTemplateBody('insert', 'A', 'B').markdown).toBe('A\n\nB\n')
    expect(applyTemplateBody('insert', 'A', 'B', 999).markdown).toBe('A\n\nB\n')
    expect(applyTemplateBody('insert', '\n', 'B').markdown).toBe('B\n')
  })
  it('replace takes the template whole', () => {
    expect(applyTemplateBody('replace', '', '\nHello\n\n').markdown).toBe('Hello\n')
  })
})

describe('template names (PGS-261)', () => {
  it('defaults to the title plus the word and suffixes a collision, case folded', () => {
    expect(uniqueTemplateName('Weekly', 'Template', [])).toBe('Weekly Template')
    expect(uniqueTemplateName('Weekly', 'Template', ['weekly template'])).toBe('Weekly Template 2')
    expect(uniqueTemplateName('Weekly', 'Template', ['Weekly Template', 'Weekly Template 2'])).toBe(
      'Weekly Template 3',
    )
    expect(uniqueTemplateName('  ', 'قالب', [])).toBe('قالب قالب')
  })
  it('suffixes a chosen name that is taken and leaves a free one alone', () => {
    expect(dedupeTemplateName('Plan', ['Plan'])).toBe('Plan 2')
    expect(dedupeTemplateName('Plan', ['Other'])).toBe('Plan')
  })
})
