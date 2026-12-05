/**
 * The create-a-course form survives a tab switch and a reload; the generated prompt does not (#2602).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COURSE_FORM_DRAFT_KEY, parseFormDraft } from '../src/lib/course-form-draft'

const page = readFileSync(new URL('../app/courses/new/page.tsx', import.meta.url), 'utf8')

describe('the create-a-course form draft', () => {
  it('reads back every answer the form holds', () => {
    const form = {
      topic: 'Linear algebra',
      currentLevel: 'high school',
      goal: 'read papers',
      hoursPerWeek: 6,
      weeks: 8,
      language: 'English',
      style: 'worked examples',
      format: 'yaml',
      projects: false,
    }
    expect(parseFormDraft(JSON.stringify({ v: 1, form }))).toEqual(form)
  })

  it('keeps the fields it can trust and drops the ones it cannot', () => {
    const parsed = parseFormDraft(
      JSON.stringify({
        v: 1,
        form: { topic: 'Graphs', hoursPerWeek: -2, weeks: 'many', format: 'docx', projects: 'yes' },
      }),
    )
    expect(parsed).toEqual({ topic: 'Graphs' })
  })

  it('refuses another version, a form nobody typed in, and a broken record', () => {
    expect(parseFormDraft(null)).toBeNull()
    expect(parseFormDraft('')).toBeNull()
    expect(parseFormDraft(JSON.stringify({ v: 2, form: { topic: 'x' } }))).toBeNull()
    expect(parseFormDraft(JSON.stringify({ v: 1, form: { topic: '   ' } }))).toBeNull()
    expect(parseFormDraft(JSON.stringify({ v: 1, form: 'nope' }))).toBeNull()
    expect(parseFormDraft('not json')).toBeNull()
  })

  it('names its own key, so it cannot collide with the paste draft beside it', () => {
    expect(COURSE_FORM_DRAFT_KEY).toBe('lh.courses.new.form-draft.v1')
  })
})

describe('the create-a-course page', () => {
  it('reads the answers back on mount and stores every edit through one place', () => {
    expect(page).toContain('readFormDraft()')
    expect(page).toContain('writeFormDraft(next)')
    expect(page.split('writeFormDraft(').length - 1).toBe(1)
  })

  it('clears the answers once the prompt is built, and never stores the prompt itself', () => {
    expect(page).toContain('clearFormDraft()')
    expect(page).not.toContain('writeFormDraft(prompt')
    expect(page).not.toContain('setPrompt(readFormDraft')
  })
})
