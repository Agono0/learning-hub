/** Learner placement against a real database (LMS-081): the draw, the grading, the history, the skip. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-placement-')), 'r.db')

let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

const DAY = 86_400_000
const T0 = 1_800_000_000_000

const mcq = (unit: string | null, answer: number, prompt: string) => ({
  type: 'mcq',
  prompt,
  options: ['a', 'b', 'c'],
  answer,
  explanation: 'secret explanation',
  ...(unit ? { placementUnit: unit } : {}),
})

/** A published course with three units, two lessons in the first, and a pinned bank. */
function setup(opts: { published?: boolean } = {}) {
  const track = db.insert(S.tracks).values({ title: 'T' }).returning().all()[0]!
  const course = db
    .insert(S.courses)
    .values({
      trackId: track.id,
      title: 'Python',
      publishedAt: opts.published === false ? null : T0,
    })
    .returning()
    .all()[0]!
  const unitRows = ['basics', 'loops', 'functions'].map(
    (slug, order) =>
      db
        .insert(S.units)
        .values({ courseId: course.id, title: `Unit ${slug}`, slug, order })
        .returning()
        .all()[0]!,
  )
  db.insert(S.lessons).values({ unitId: unitRows[0]!.id, title: 'Hello', order: 0 }).run()
  const bank = R.createBank({ workspaceId: null }, { ownerId: 'author', title: 'Bank' })
  const items = [
    mcq('basics', 1, 'b1'),
    mcq('basics', 2, 'b2'),
    mcq('loops', 0, 'l1'),
    mcq('loops', 0, 'l2'),
    mcq('functions', 1, 'f1'),
    mcq(null, 1, 'exam only'),
  ]
  for (const ex of items) R.addBankItem({ workspaceId: null }, bank.id, ex, 'author', T0)
  R.pinCourseBank({ workspaceId: null }, { courseId: course.id, bankId: bank.id, by: 'author' }, T0)
  return { courseId: course.id, units: unitRows }
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos')
})

describe('the placement offer', () => {
  it('shows tagged items in course order with no answer and no explanation', () => {
    const { courseId } = setup()
    const offer = R.placementOffer('learner-1', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    expect(offer.items.map((i) => i.prompt)).toEqual(['b1', 'b2', 'l1', 'l2', 'f1'])
    expect(JSON.stringify(offer.items)).not.toMatch(/secret|"answer"|placementUnit/)
    expect(offer.retake).toEqual({ allowed: true, opensAt: null })
    expect(offer.latest).toBeNull()
    expect(offer.firstLesson?.title).toBe('Hello')
    expect(offer.minutes).toBeLessThan(10)
  })

  it('refuses a draft course and a course with no tagged items', () => {
    const draft = setup({ published: false })
    expect(R.placementOffer('learner-1', draft.courseId, T0)).toEqual({
      ok: false,
      error: 'not_open',
    })
    const track = db.insert(S.tracks).values({ title: 'T2' }).returning().all()[0]!
    const bare = db
      .insert(S.courses)
      .values({ trackId: track.id, title: 'Bare', publishedAt: T0 })
      .returning()
      .all()[0]!
    expect(R.placementOffer('learner-1', bare.id, T0)).toEqual({ ok: false, error: 'no_check' })
    expect(R.placementOffer('learner-1', 999_999, T0)).toEqual({
      ok: false,
      error: 'unknown_course',
    })
  })
})

describe('taking the check', () => {
  it('grades on the server, places at a unit and keeps counts, never a grade', () => {
    const { courseId, units } = setup()
    const offer = R.placementOffer('learner-2', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    const [b1, b2, l1, l2, f1] = offer.items.map((i) => i.key)
    // basics both right, loops both wrong, functions right.
    const saved = R.recordPlacement(
      'learner-2',
      courseId,
      {
        [b1!]: { choice: 1 },
        [b2!]: { choice: 2 },
        [l1!]: { choice: 2 },
        [l2!]: { choice: 1 },
        [f1!]: { choice: 1 },
      },
      T0,
    )
    if (!saved.ok) throw new Error('expected a result')
    expect(saved.result.correctCount).toBe(3)
    expect(saved.result.itemCount).toBe(5)
    expect(saved.result.placedUnit?.slug).toBe('loops')
    expect(saved.result.placedUnit?.id).toBe(units[1]!.id)
    expect(Object.keys(saved.result)).not.toContain('score')
    expect(R.latestPlacement('learner-2', courseId)?.id).toBe(saved.result.id)
  })

  it('counts an unanswered item as not right, and refuses a submission with no answer at all', () => {
    const { courseId } = setup()
    const offer = R.placementOffer('learner-3', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    expect(R.recordPlacement('learner-3', courseId, {}, T0)).toEqual({
      ok: false,
      error: 'nothing_answered',
    })
    expect(R.recordPlacement('learner-3', courseId, { 'q-999': { choice: 0 } }, T0)).toEqual({
      ok: false,
      error: 'nothing_answered',
    })
    expect(R.latestPlacement('learner-3', courseId)).toBeNull()
    const saved = R.recordPlacement(
      'learner-3',
      courseId,
      { [offer.items[0]!.key]: { choice: 1 } },
      T0,
    )
    if (!saved.ok) throw new Error('expected a result')
    expect(saved.result.correctCount).toBe(1)
    expect(saved.result.itemCount).toBe(5)
  })

  it('scores a malformed answer as not right instead of failing', () => {
    const { courseId } = setup()
    const offer = R.placementOffer('learner-4', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    const saved = R.recordPlacement(
      'learner-4',
      courseId,
      { [offer.items[0]!.key]: 'nonsense' },
      T0,
    )
    if (!saved.ok) throw new Error('expected a result')
    expect(saved.result.correctCount).toBe(0)
  })
})

describe('the retake and the history (rule 5)', () => {
  it('refuses a retake inside 7 days, allows it after, and keeps the earlier result', () => {
    const { courseId } = setup()
    const offer = R.placementOffer('learner-5', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    const key = offer.items[0]!.key
    const first = R.recordPlacement('learner-5', courseId, { [key]: { choice: 0 } }, T0)
    expect(first.ok).toBe(true)
    const early = R.recordPlacement('learner-5', courseId, { [key]: { choice: 1 } }, T0 + 6 * DAY)
    expect(early).toEqual({ ok: false, error: 'too_soon', opensAt: T0 + 7 * DAY })
    const again = R.placementOffer('learner-5', courseId, T0 + 6 * DAY)
    if (!again.ok) throw new Error('expected an offer')
    expect(again.retake).toEqual({ allowed: false, opensAt: T0 + 7 * DAY })
    const second = R.recordPlacement('learner-5', courseId, { [key]: { choice: 1 } }, T0 + 7 * DAY)
    expect(second.ok).toBe(true)
    const history = R.placementHistory('learner-5', courseId)
    expect(history).toHaveLength(2)
    expect(history[0]!.correctCount).toBe(1)
    expect(history[1]!.correctCount).toBe(0)
    expect(R.latestPlacement('learner-5', courseId)?.createdAt).toBe(T0 + 7 * DAY)
  })

  it('keeps one learner’s history away from another’s', () => {
    const { courseId } = setup()
    const offer = R.placementOffer('learner-6', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    R.recordPlacement('learner-6', courseId, { [offer.items[0]!.key]: { choice: 1 } }, T0)
    expect(R.placementHistory('learner-7', courseId)).toEqual([])
    expect(R.latestPlacement('learner-7', courseId)).toBeNull()
  })
})

describe('skipping (rule 8) and lesson access (rule 6)', () => {
  it('a learner who only reads the offer has no result row', () => {
    const { courseId } = setup()
    R.placementOffer('learner-8', courseId, T0)
    expect(R.latestPlacement('learner-8', courseId)).toBeNull()
    expect(
      db
        .select()
        .from(S.placementResults)
        .all()
        .some((r) => r.userId === 'learner-8'),
    ).toBe(false)
  })

  it('taking the check changes no lesson and no enrolment', () => {
    const { courseId } = setup()
    const lessonsBefore = JSON.stringify(db.select().from(S.lessons).all())
    const enrolBefore = JSON.stringify(db.select().from(S.enrollments).all())
    const offer = R.placementOffer('learner-9', courseId, T0)
    if (!offer.ok) throw new Error('expected an offer')
    R.recordPlacement('learner-9', courseId, { [offer.items[0]!.key]: { choice: 0 } }, T0)
    expect(JSON.stringify(db.select().from(S.lessons).all())).toBe(lessonsBefore)
    expect(JSON.stringify(db.select().from(S.enrollments).all())).toBe(enrolBefore)
  })
})
