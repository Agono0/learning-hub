import { describe, expect, it } from 'vitest'
import {
  applyDanglingFix,
  danglingFixPreview,
  danglingRefCount,
  danglingSkillRefEntries,
  danglingSkillRefs,
} from '../src/curriculum/authoring/dangling'

const draft = () => ({
  title: 'Fractions',
  skills: [{ slug: 'add', title: 'Add', requires: ['place-value'] }, { slug: 'compare' }],
  modules: [{ slug: 'm1', lessons: [{ slug: 'l1', skills: ['add', 'number-line'] }] }],
  projects: [{ slug: 'p1', skills: ['rounding'] }],
})

describe('dangling reference entries (LMS-270)', () => {
  it('lists every reference nothing defines, with the owner and the relation', () => {
    const entries = danglingSkillRefEntries(draft())
    expect(entries.map((e) => e.text)).toEqual(danglingSkillRefs(draft()))
    expect(entries).toHaveLength(3)
    expect(entries[0]).toMatchObject({
      owner: 'skill',
      ownerSlug: 'add',
      relation: 'requires',
      missingSlug: 'place-value',
    })
    expect(entries[1]).toMatchObject({
      owner: 'lesson',
      ownerSlug: 'l1',
      missingSlug: 'number-line',
    })
    expect(entries[2]).toMatchObject({ owner: 'project', ownerSlug: 'p1', missingSlug: 'rounding' })
  })

  it('counts them exactly for the course card', () => {
    expect(danglingRefCount(draft())).toBe(3)
    expect(danglingRefCount({ skills: [{ slug: 'a' }] })).toBe(0)
  })

  it('shows what each fix would change before the author picks one', () => {
    const [first] = danglingSkillRefEntries(draft())
    expect(danglingFixPreview(first, 'add-skill')).toContain(
      'Add a skill with the slug "place-value"',
    )
    expect(danglingFixPreview(first, 'remove-reference')).toContain('Remove "place-value"')
  })

  it('empties the list when the missing skill is added', () => {
    const course = draft()
    for (const ref of danglingSkillRefEntries(course)) {
      const next = applyDanglingFix(course, ref, 'add-skill')
      expect(danglingSkillRefs(next)).not.toContain(ref.text)
    }
    const fixed = danglingSkillRefEntries(draft()).reduce(
      (acc, ref) => applyDanglingFix(acc, ref, 'add-skill'),
      draft() as Record<string, unknown>,
    )
    expect(danglingSkillRefs(fixed)).toEqual([])
  })

  it('empties the list when the reference is removed, and keeps the rest', () => {
    const course = draft()
    const fixed = danglingSkillRefEntries(course).reduce(
      (acc, ref) => applyDanglingFix(acc, ref, 'remove-reference'),
      course as Record<string, unknown>,
    )
    expect(danglingSkillRefs(fixed)).toEqual([])
    expect((fixed.skills as Array<Record<string, unknown>>)[0].requires).toEqual([])
    expect((fixed.skills as Array<Record<string, unknown>>)[1].slug).toBe('compare')
  })

  it('never mutates the draft it was given, so the fix can be undone', () => {
    const course = draft()
    const before = JSON.stringify(course)
    const [first] = danglingSkillRefEntries(course)
    applyDanglingFix(course, first, 'add-skill')
    applyDanglingFix(course, first, 'remove-reference')
    expect(JSON.stringify(course)).toBe(before)
  })

  it('does not add the same skill twice', () => {
    const course = {
      skills: [{ slug: 'a' }],
      modules: [{ lessons: [{ slug: 'l', skills: ['x'] }] }],
    }
    const once = applyDanglingFix(course, danglingSkillRefEntries(course)[0], 'add-skill')
    const twice = applyDanglingFix(once, danglingSkillRefEntries(course)[0], 'add-skill')
    expect((twice.skills as Array<{ slug: string }>).filter((s) => s.slug === 'x')).toHaveLength(1)
  })
})
