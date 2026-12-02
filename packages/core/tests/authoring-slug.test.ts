/** A course's slug: the rule, the refusals, and the import upsert key (LMS-164). */
import { describe, expect, it } from 'vitest'
import {
  RESERVED_SLUGS,
  SLUG_MAX_LENGTH,
  canChangeSlug,
  slugFromTitle,
  upsertTarget,
  validateSlug,
} from '@learning-hub/core/authoring/slug'

describe('the slug rule', () => {
  it('is lowercase, hyphenated and within the stated length', () => {
    expect(validateSlug('Bridge-Basics')).toEqual({ ok: true, slug: 'bridge-basics' })
    expect(validateSlug('a'.repeat(SLUG_MAX_LENGTH + 1))).toEqual({
      ok: false,
      error: { code: 'too_long', max: SLUG_MAX_LENGTH },
    })
    expect(validateSlug('two--hyphens')).toEqual({ ok: false, error: { code: 'bad_characters' } })
    expect(validateSlug('-leading')).toEqual({ ok: false, error: { code: 'bad_characters' } })
    expect(validateSlug('with space')).toEqual({ ok: false, error: { code: 'bad_characters' } })
    expect(validateSlug('   ')).toEqual({ ok: false, error: { code: 'empty' } })
  })

  it('refuses a path the app already answers on, and names it', () => {
    for (const reserved of RESERVED_SLUGS) {
      expect(validateSlug(reserved)).toEqual({
        ok: false,
        error: { code: 'reserved', slug: reserved },
      })
    }
  })

  it('derives a slug from a title by the same rule', () => {
    expect(slugFromTitle('Bridge: The Basics!')).toBe('bridge-the-basics')
    expect(validateSlug(slugFromTitle('Bridge: The Basics!')).ok).toBe(true)
  })
})

describe('changing a slug', () => {
  const draft = { id: 1, slug: 'old', published: false, learners: 0 }

  it('refuses a duplicate and names the course that holds it', () => {
    const result = canChangeSlug({
      nextSlug: 'taken',
      course: draft,
      taken: [{ slug: 'taken', courseId: 9 }],
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'duplicate', existingCourseId: 9 })
  })

  it('refuses a published course, whose slug is read-only', () => {
    const result = canChangeSlug({
      nextSlug: 'new',
      course: { ...draft, published: true },
      taken: [],
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'published_read_only' })
  })

  it('refuses a course with learners even when it is not published', () => {
    const result = canChangeSlug({ nextSlug: 'new', course: { ...draft, learners: 3 }, taken: [] })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toEqual({ code: 'has_learners', learners: 3 })
  })

  it('allows a draft with no learners, and says nothing changed when the slug is the same', () => {
    expect(canChangeSlug({ nextSlug: 'new', course: draft, taken: [] })).toEqual({
      ok: true,
      slug: 'new',
      changed: true,
    })
    expect(canChangeSlug({ nextSlug: 'old', course: draft, taken: [] })).toEqual({
      ok: true,
      slug: 'old',
      changed: false,
    })
  })

  it('does not treat the course itself as a duplicate of its own slug', () => {
    const result = canChangeSlug({
      nextSlug: 'old',
      course: draft,
      taken: [{ slug: 'old', courseId: 1 }],
    })
    expect(result.ok).toBe(true)
  })
})

describe('the import upsert key', () => {
  it('updates the same course when the document carries a slug that exists', () => {
    expect(upsertTarget('bridge-basics', [{ id: 4, slug: 'bridge-basics' }])).toEqual({
      action: 'update',
      courseId: 4,
    })
  })

  it('creates when the slug is new', () => {
    expect(upsertTarget('new-course', [{ id: 4, slug: 'bridge-basics' }])).toEqual({
      action: 'create',
    })
  })
})
