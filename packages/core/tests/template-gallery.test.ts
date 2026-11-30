/**
 * Template gallery (spec 04 PGS-124, PGS-006 rules 2 and 4, PGS-123 rules 1 and 5): categories split
 * from one field, Arabic folding in the search, a personal template above a built in one at equal
 * score, a preview that keeps placeholders, and a form that drops a remembered value it cannot use.
 */
import { describe, expect, it } from 'vitest'
import {
  PERSONAL_CATEGORY,
  categoryCounts,
  emptyRequiredFields,
  formComplete,
  formValues,
  searchTemplates,
  templateCategories,
  templatePreview,
  variableFields,
  type GalleryTemplate,
} from '../src/templates/gallery'

const template = (over: Partial<GalleryTemplate> = {}): GalleryTemplate => ({
  id: 'tpl-1',
  title: 'Course notes',
  body: '## {{course}}\n\nWeek {{week}}',
  category: 'courses',
  ...over,
})

describe('categories', () => {
  it('splits one field into the categories a template belongs to', () => {
    expect(templateCategories('Study, exam-prep ,study')).toEqual(['study', 'exam-prep'])
  })

  it('falls back to the personal category when the field is empty', () => {
    expect(templateCategories(undefined)).toEqual([PERSONAL_CATEGORY])
    expect(templateCategories('   ')).toEqual([PERSONAL_CATEGORY])
  })

  it('counts each category, and counts a template in both of its categories', () => {
    const counts = categoryCounts([
      template({ id: 'a', category: 'study,reading' }),
      template({ id: 'b', category: 'study' }),
      template({ id: 'c', category: undefined }),
    ])
    expect(counts.study).toBe(2)
    expect(counts.reading).toBe(1)
    expect(counts[PERSONAL_CATEGORY]).toBe(1)
    expect(counts.planning).toBe(0)
  })
})

describe('preview', () => {
  it('keeps a placeholder visible instead of filling it', () => {
    expect(templatePreview('Hello {{name}}')).toBe('Hello {{name}}')
  })

  it('skips blank lines and stops at the line limit', () => {
    expect(templatePreview('a\n\n\nb\nc', { lines: 2 })).toBe('a\nb')
  })

  it('cuts a long line with three dots', () => {
    const preview = templatePreview('x'.repeat(40), { width: 10 })
    expect(preview).toBe('xxxxxxx...')
    expect(preview.length).toBe(10)
  })
})

describe('search', () => {
  it('ranks a title that starts with the query above one that only contains it', () => {
    const cards = searchTemplates([
      template({ id: 'contains', title: 'My course notes' }),
      template({ id: 'starts', title: 'Course notes' }),
    ])
    expect(cards.map((card) => card.id)).toEqual(['starts', 'contains'])
  })

  it('puts a personal template above a built in one at equal score', () => {
    const cards = searchTemplates([
      template({ id: 'built', title: 'Reading log', builtIn: true }),
      template({ id: 'mine', title: 'Reading log', builtIn: false }),
    ])
    expect(cards.map((card) => card.id)).toEqual(['mine', 'built'])
  })

  it('matches Arabic written with marks when the query has none', () => {
    const cards = searchTemplates(
      [template({ id: 'ar', title: 'خطة دِرَاسَة الأسبوع', category: 'study' })],
      {
        query: 'دراسة',
      },
    )
    expect(cards.map((card) => card.id)).toEqual(['ar'])
  })

  it('matches a description or a category, and keeps the grid to the chosen category', () => {
    const templates = [
      template({ id: 'desc', title: 'Weekly plan', description: 'a planner for exam prep' }),
      template({ id: 'cat', title: 'Weekly plan', category: 'reading' }),
    ]
    expect(searchTemplates(templates, { query: 'planner' }).map((card) => card.id)).toEqual([
      'desc',
    ])
    expect(searchTemplates(templates, { category: 'reading' }).map((card) => card.id)).toEqual([
      'cat',
    ])
    expect(searchTemplates(templates, { category: 'planning' })).toEqual([])
  })

  it('carries a broken pack reason onto the card so the use action can be disabled', () => {
    const cards = searchTemplates([template({ broken: 'the pack contains a script' })])
    expect(cards[0].disabledReason).toBe('the pack contains a script')
    expect(searchTemplates([template()])[0].disabledReason).toBeNull()
  })
})

describe('variable form', () => {
  const variables = [
    { name: 'course', type: 'text' as const, prompt: 'Course name', required: true },
    { name: 'start', type: 'date' as const, default: '2026-01-05' },
    { name: 'tutor', type: 'person' as const },
  ]

  it('uses the prompt as the label and the type as the editor', () => {
    const fields = variableFields(variables)
    expect(fields[0].label).toBe('Course name')
    expect(fields[1].editor).toBe('date')
    expect(fields[2].editor).toBe('person')
    expect(fields[1].value).toBe('2026-01-05')
  })

  it('prefers a remembered value over the default', () => {
    const fields = variableFields(variables, { course: 'Algebra', start: '2026-02-01' })
    expect(fields[0].value).toBe('Algebra')
    expect(fields[1].value).toBe('2026-02-01')
  })

  it('drops a remembered value the caller says is no longer usable', () => {
    const fields = variableFields(
      variables,
      { tutor: 'person-9' },
      (variable, value) => variable.type !== 'person' || value !== 'person-9',
    )
    expect(fields[2].value).toBe('')
  })

  it('blocks creation on an empty required field and names it', () => {
    const fields = variableFields(variables)
    expect(formComplete(fields)).toBe(false)
    expect(emptyRequiredFields(fields)).toEqual(['course'])
    const filled = fields.map((field) =>
      field.name === 'course' ? { ...field, value: 'Algebra' } : field,
    )
    expect(formComplete(filled)).toBe(true)
    expect(emptyRequiredFields(filled)).toEqual([])
    expect(formValues(filled)).toEqual({ course: 'Algebra', start: '2026-01-05', tutor: '' })
  })
})
