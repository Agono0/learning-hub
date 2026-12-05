/**
 * The item half of rule 8 (LMS-167): which units, lessons and the exam a save changed.
 *
 * The point of these tests is the arithmetic a reader relies on: an edit names the thing that was
 * edited and nothing above it, a removal names what went, and two documents that say the same thing
 * in a different key order are not a change.
 */
import { describe, expect, it } from 'vitest'
import { diffCourseItems, FINAL_EXAM_ID } from '../src/authoring/item-diff'
import { itemsSinceLastPublish, type AuthoringLogRow } from '../src/authoring/log'
import { lhcfCourseSchema, type LhcfCourse } from '../src/curriculum/lhcf/schema'

const lesson = (slug: string, title = slug) => ({ slug, title, objective: `Explain ${slug}` })

const course = (input: Record<string, unknown> = {}): LhcfCourse =>
  lhcfCourseSchema.parse({
    lhcf: 1,
    slug: 'art',
    title: 'Art',
    modules: [{ slug: 'm1', title: 'One', lessons: [lesson('l1')] }],
    ...input,
  })

describe('diffCourseItems', () => {
  it('reports nothing when the document is unchanged', () => {
    expect(diffCourseItems(course(), course())).toEqual([])
  })

  it('reports nothing for a brand-new course, whose single row already says it is new', () => {
    expect(diffCourseItems(null, course())).toEqual([])
    expect(diffCourseItems(undefined, course())).toEqual([])
  })

  it('names a new lesson and not the unit that holds it', () => {
    const next = course({
      modules: [{ slug: 'm1', title: 'One', lessons: [lesson('l1'), lesson('l2')] }],
    })
    expect(diffCourseItems(course(), next)).toEqual([
      { kind: 'lesson', id: 'm1/l2', action: 'created' },
    ])
  })

  it('names an edited lesson once, without also blaming its unit', () => {
    const next = course({
      modules: [{ slug: 'm1', title: 'One', lessons: [lesson('l1', 'Fractions')] }],
    })
    expect(diffCourseItems(course(), next)).toEqual([
      { kind: 'lesson', id: 'm1/l1', action: 'updated' },
    ])
  })

  it('names a retitled unit once, without also blaming its lessons', () => {
    const next = course({ modules: [{ slug: 'm1', title: 'Week one', lessons: [lesson('l1')] }] })
    expect(diffCourseItems(course(), next)).toEqual([{ kind: 'unit', id: 'm1', action: 'updated' }])
  })

  it('names a removed unit and the lessons that went with it', () => {
    const next = course({
      modules: [
        { slug: 'm1', title: 'One', lessons: [lesson('l1')] },
        { slug: 'm2', title: 'Two', lessons: [lesson('l2')] },
      ],
    })
    expect(diffCourseItems(next, course())).toEqual([
      { kind: 'unit', id: 'm2', action: 'deleted' },
      { kind: 'lesson', id: 'm2/l2', action: 'deleted' },
    ])
  })

  it('names the final exam when it appears, changes or goes', () => {
    const exam = {
      exercises: [{ type: 'mcq', prompt: 'Add one', options: ['1', '2'], answer: 1 }],
    }
    const withExam = course({ finalExam: exam })
    expect(diffCourseItems(course(), withExam)).toEqual([
      { kind: 'exam', id: FINAL_EXAM_ID, action: 'created' },
    ])
    expect(diffCourseItems(withExam, course())).toEqual([
      { kind: 'exam', id: FINAL_EXAM_ID, action: 'deleted' },
    ])
    const moreExam = course({ finalExam: { ...exam, passScore: 0.9 } })
    expect(diffCourseItems(withExam, moreExam)).toEqual([
      { kind: 'exam', id: FINAL_EXAM_ID, action: 'updated' },
    ])
  })

  it('does not read a different key order as a change', () => {
    const a = course()
    const b = { ...a } as LhcfCourse
    const reordered = Object.fromEntries(Object.entries(b).reverse()) as unknown as LhcfCourse
    expect(diffCourseItems(a, reordered)).toEqual([])
  })

  it('reports nothing when lessons are only reordered, since no item changed', () => {
    const two = course({
      modules: [{ slug: 'm1', title: 'One', lessons: [lesson('l1'), lesson('l2')] }],
    })
    const swapped = course({
      modules: [{ slug: 'm1', title: 'One', lessons: [lesson('l2'), lesson('l1')] }],
    })
    expect(diffCourseItems(two, swapped)).toEqual([])
  })
})

describe('itemsSinceLastPublish', () => {
  const row = (over: Partial<AuthoringLogRow>): AuthoringLogRow => ({
    id: 1,
    courseId: 1,
    version: null,
    actorId: 'ann',
    action: 'updated',
    targetKind: 'lesson',
    targetId: 'm1/l1',
    at: '2026-01-01T00:00:00.000Z',
    ...over,
  })

  it('names nothing when the log is empty', () => {
    expect(itemsSinceLastPublish([])).toEqual([])
  })

  it('names the items logged since the last publish, each once', () => {
    const rows = [
      row({ id: 1, action: 'created', targetKind: 'course', targetId: '1' }),
      row({ id: 2, action: 'updated', targetKind: 'lesson', targetId: 'm1/l1' }),
      row({ id: 3, action: 'published', targetKind: 'course', targetId: '1' }),
      row({ id: 4, action: 'updated', targetKind: 'lesson', targetId: 'm1/l1' }),
      row({ id: 5, action: 'deleted', targetKind: 'lesson', targetId: 'm1/l2' }),
      row({ id: 6, action: 'published_item', targetKind: 'lesson', targetId: 'm1/l9' }),
    ]
    expect(itemsSinceLastPublish(rows)).toEqual([
      { kind: 'lesson', id: 'm1/l1' },
      { kind: 'lesson', id: 'm1/l2' },
    ])
  })
})
