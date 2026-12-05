import { describe, expect, it } from 'vitest'
import { isEmptyPropertyValue, mergeTemplateProperties } from '../src/pages/template-apply'

describe('mergeTemplateProperties (spec 04 PGS-262 rule 4)', () => {
  it('an empty property takes the template value and a filled one is kept', () => {
    const r = mergeTemplateProperties(
      { status: '', course: 'Biology', tags: [] },
      { status: 'draft', course: 'Chemistry', tags: ['a'], week: 3 },
    )
    expect(r.set).toEqual({ status: 'draft', tags: ['a'], week: 3 })
    expect(r.kept).toEqual(['course'])
  })
  it('records what each written property held so one undo can restore it', () => {
    const r = mergeTemplateProperties({ status: '  ' }, { status: 'draft', week: 3 })
    expect(r.previous).toEqual({ status: '  ', week: null })
  })
  it('ignores an empty template value', () => {
    const r = mergeTemplateProperties({}, { status: '', tags: [], note: null })
    expect(r.set).toEqual({})
    expect(r.kept).toEqual([])
  })
  it('treats 0 and false as filled', () => {
    expect(isEmptyPropertyValue(0)).toBe(false)
    expect(isEmptyPropertyValue(false)).toBe(false)
    expect(isEmptyPropertyValue('x')).toBe(false)
  })
})

describe('undo and write-through strings', () => {
  it('exist in English and Arabic', async () => {
    const { en } = await import('../src/i18n/catalogs/lanes/a3-pages-workspace')
    const { ar } = await import('../src/i18n/catalogs/lanes/a3-pages-workspace.ar')
    for (const key of ['pagesWs.apply.undo', 'pagesWs.apply.undone']) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
  })
})
