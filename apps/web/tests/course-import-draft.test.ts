/**
 * The create-a-course paste survives a tab switch and a reload, and a rejected import is not silent
 * (#2602).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  COURSE_IMPORT_DRAFT_KEY,
  COURSE_IMPORT_DRAFT_MAX,
  parseImportDraft,
} from '../src/lib/course-import-draft'

const page = readFileSync(new URL('../app/courses/new/page.tsx', import.meta.url), 'utf8')

describe('the create-a-course paste draft', () => {
  it('reads back what it stored, with the file name it came from', () => {
    expect(
      parseImportDraft(JSON.stringify({ v: 1, text: '{"title":"X"}', filename: 'course.json' })),
    ).toEqual({ text: '{"title":"X"}', filename: 'course.json' })
  })

  it('keeps a paste that was typed rather than dropped', () => {
    expect(parseImportDraft(JSON.stringify({ v: 1, text: 'title: X' }))).toEqual({
      text: 'title: X',
    })
  })

  it('drops a file name that is not a name', () => {
    expect(parseImportDraft(JSON.stringify({ v: 1, text: 'a', filename: '   ' }))).toEqual({
      text: 'a',
    })
  })

  it('refuses another version, an empty paste, a broken record and one past the ceiling', () => {
    expect(parseImportDraft(null)).toBeNull()
    expect(parseImportDraft('')).toBeNull()
    expect(parseImportDraft(JSON.stringify({ v: 2, text: 'a' }))).toBeNull()
    expect(parseImportDraft(JSON.stringify({ v: 1, text: '   ' }))).toBeNull()
    expect(parseImportDraft('not json')).toBeNull()
    expect(
      parseImportDraft(JSON.stringify({ v: 1, text: 'x'.repeat(COURSE_IMPORT_DRAFT_MAX + 1) })),
    ).toBeNull()
  })

  it('names its own key, so it cannot collide with another page draft', () => {
    expect(COURSE_IMPORT_DRAFT_KEY).toBe('lh.courses.new.import-draft.v1')
  })
})

describe('the create-a-course page', () => {
  it('reads the paste back on mount, because a tab switch unmounts the panel', () => {
    expect(page).toContain('readImportDraft()')
    expect(page).toContain('useEffect(')
  })

  it('stores every edit through one place, and clears the slot when an import lands', () => {
    expect(page).toContain('writeImportDraft(next)')
    expect(page).toContain('clearImportDraft()')
    expect(page.split('writeImportDraft(').length - 1).toBe(1)
  })

  it('says so when an import was rejected instead of leaving the page unchanged', () => {
    expect(page).toContain('if (!r.ok)')
    expect(page).toContain('setRejected(true)')
    expect(page).toContain('The import was rejected and nothing was saved.')
    expect(page).toContain('{rejected && (')
  })
})
