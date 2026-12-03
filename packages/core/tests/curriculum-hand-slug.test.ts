import { describe, expect, it } from 'vitest'
import {
  checkHandSlug,
  freeSlug,
  HAND_SLUG_MAX,
  normalizeHandSlug,
  slugRenameWarning,
} from '../src/curriculum/authoring'

const none = new Set<string>()

describe('LMS-302 hand slug', () => {
  it('normalizes spaces, case and stray hyphens', () => {
    expect(normalizeHandSlug('  Intro  To_SQL -- Joins ')).toBe('intro-to-sql-joins')
  })

  it('accepts a free well-formed slug unchanged', () => {
    const r = checkHandSlug('joins-101', 'Joins', none)
    expect(r).toMatchObject({ ok: true, slug: 'joins-101' })
    expect(r.problem).toBeUndefined()
  })

  it('refuses a taken slug and suggests the next free one', () => {
    const r = checkHandSlug('basics', 'Basics', new Set(['basics', 'basics-2']))
    expect(r).toMatchObject({
      ok: false,
      problem: 'taken',
      suggestion: 'basics-3',
      slug: 'basics-3',
    })
  })

  it('an empty field suggests a slug from the title', () => {
    const r = checkHandSlug('   ', 'Intro to SQL: Joins!', none)
    expect(r).toMatchObject({ ok: false, problem: 'empty', slug: 'intro-to-sql-joins' })
  })

  it('an Arabic hand slug is refused and a stable code from the title is suggested', () => {
    const r = checkHandSlug('مقدمة', 'مقدمة في قواعد البيانات', none)
    expect(r.problem).toBe('not-ascii')
    expect(r.slug).toMatch(/^s-[a-z0-9]+$/)
    expect(checkHandSlug('مقدمة', 'مقدمة في قواعد البيانات', none).slug).toBe(r.slug)
  })

  it('an Arabic title with an empty field also gets the stable code', () => {
    const r = checkHandSlug('', 'جداول', none)
    expect(r.slug).toMatch(/^s-[a-z0-9]+$/)
  })

  it('cuts a slug over the limit and keeps it free', () => {
    const typed = 'a'.repeat(40) + '-' + 'b'.repeat(40)
    const r = checkHandSlug(typed, 'x', none)
    expect(r.problem).toBe('too-long')
    expect(r.suggestion!.length).toBeLessThanOrEqual(HAND_SLUG_MAX)
    expect(r.suggestion!.endsWith('-')).toBe(false)
  })

  it('repairs a bad shape', () => {
    const r = checkHandSlug('a!b#c', 'Title', none)
    expect(r).toMatchObject({ ok: false, problem: 'bad-shape', slug: 'a-b-c' })
  })

  it('a bad shape with nothing usable falls back to the title', () => {
    const r = checkHandSlug('!!!', 'Sorting results', none)
    expect(r.slug).toBe('sorting-results')
  })

  it('freeSlug counts up from 2', () => {
    expect(freeSlug('x', new Set(['x']))).toBe('x-2')
    expect(freeSlug('x', none)).toBe('x')
  })

  it('warns once on a rename and says whether learners lose progress', () => {
    expect(slugRenameWarning({ from: 'a', to: 'a' }, true)).toBeNull()
    expect(slugRenameWarning({ from: 'a', to: 'b' }, true)).toContain('will not carry')
    expect(slugRenameWarning({ from: 'a', to: 'b' }, false)).toContain('No learner')
  })
})
