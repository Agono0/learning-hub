/** Question banks shared between courses (LMS-210): versions, pins, awarded marks, removal. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-bank-')), 'r.db')

let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

const mcq = (answer: number, prompt = 'Which one?') => ({
  type: 'mcq',
  prompt,
  options: ['a', 'b', 'c'],
  answer,
})

function course(title: string) {
  const track = db
    .insert(S.tracks)
    .values({ title: `T ${title}` })
    .returning()
    .all()[0]!
  return db.insert(S.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
}

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  S = await import('../src/schema')
  R = await import('../src/repos')
})

describe('a bank of questions', () => {
  it('starts at version 1 with no items, and every addition moves it forward', () => {
    const bank = R.createBank({ ownerId: 'author-1', title: 'Algebra' })
    expect(bank.version).toBe(1)
    const first = R.addBankItem(bank.id, mcq(1), 'author-1', 1_000)
    expect(first.ok && first.key).toBe('q-001')
    const second = R.addBankItem(bank.id, mcq(2), 'author-1', 2_000)
    expect(second.ok && second.version).toBe(3)
    const view = R.getBank(bank.id)!
    expect(view.version).toBe(3)
    expect(view.itemCount).toBe(2)
    expect(view.versions.map((v) => v.version)).toEqual([3, 2, 1])
    expect(view.items.map((i) => i.key)).toEqual(['q-001', 'q-002'])
  })

  it('lists a bank only for its owner', () => {
    const mine = R.createBank({ ownerId: 'author-2', title: 'Geometry' })
    expect(R.listBanks('author-2').map((b) => b.id)).toEqual([mine.id])
    expect(R.listBanks('author-9')).toEqual([])
  })
})

describe('a pinned course does not move with the bank', () => {
  it('reads the frozen version while an unpinned course reads no bank', () => {
    const bank = R.createBank({ ownerId: 'author-3', title: 'Trigonometry' })
    const added = R.addBankItem(bank.id, mcq(1), 'author-3')
    const key = added.ok ? added.key : ''
    const pinnedCourse = course('Pinned')
    const liveCourse = course('Live')
    expect(R.pinCourseBank({ courseId: pinnedCourse, bankId: bank.id, by: 'author-3' }).ok).toBe(
      true,
    )
    // The bank moves on: the answer changes.
    expect(R.editBankItem(bank.id, key, mcq(2), 'author-3').ok).toBe(true)
    const pinned = R.examItemsForCourse(pinnedCourse)!
    const current = R.getBank(bank.id)!
    expect(pinned.bankVersion).toBe(2)
    expect(pinned.items[0]!.exercise.answer).toBe(1)
    expect(current.items[0]!.exercise.answer).toBe(2)
    // Nothing pinned the live course, so it reads no bank at all.
    expect(R.examItemsForCourse(liveCourse)).toBeNull()
  })

  it('refuses a pin on a version the bank never had', () => {
    const bank = R.createBank({ ownerId: 'author-4', title: 'Calculus' })
    const c = course('Limits')
    const res = R.pinCourseBank({ courseId: c, bankId: bank.id, version: 9, by: 'author-4' })
    expect(res.ok).toBe(false)
    expect(!res.ok && res.error.code).toBe('unknown_version')
  })

  it('unpins a course, so its exam falls back to the course document', () => {
    const bank = R.createBank({ ownerId: 'author-5', title: 'Vectors' })
    const c = course('Vectors course')
    R.pinCourseBank({ courseId: c, bankId: bank.id, by: 'author-5' })
    expect(R.unpinCourseBank(c)).toBe(true)
    expect(R.examItemsForCourse(c)).toBeNull()
  })
})

describe('an edit that would rewrite an awarded mark (rule 3)', () => {
  it('is refused once a course has graded an attempt from the pinned version', () => {
    const bank = R.createBank({ ownerId: 'author-6', title: 'Logarithms' })
    const added = R.addBankItem(bank.id, mcq(1), 'author-6')
    const key = added.ok ? added.key : ''
    const c = course('Logs')
    R.pinCourseBank({ courseId: c, bankId: bank.id, by: 'author-6' })
    db.insert(S.courseExamAttempts)
      .values({
        courseId: c,
        score: 0,
        passed: false,
        results: [0],
        takenAt: '2026-05-01',
        bankId: bank.id,
        bankVersion: 2,
      })
      .run()
    const refused = R.editBankItem(bank.id, key, mcq(2), 'author-6')
    expect(refused.ok).toBe(false)
    expect(!refused.ok && refused.error.code).toBe('marks_awarded')
    // Wording only is still allowed.
    expect(
      R.editBankItem(bank.id, key, { ...mcq(1), prompt: 'Which is correct?' }, 'author-6').ok,
    ).toBe(true)
  })
})

describe('removing an item (rule 5)', () => {
  it('is refused while a pinned snapshot holds it, then allowed once unpinned', () => {
    const bank = R.createBank({ ownerId: 'author-7', title: 'Series' })
    const added = R.addBankItem(bank.id, mcq(1), 'author-7')
    const key = added.ok ? added.key : ''
    const c = course('Series course')
    R.pinCourseBank({ courseId: c, bankId: bank.id, by: 'author-7' })
    const refused = R.archiveBankItem(bank.id, key, 'author-7')
    expect(refused.ok).toBe(false)
    expect(!refused.ok && refused.error.code).toBe('referenced')
    R.unpinCourseBank(c)
    const allowed = R.archiveBankItem(bank.id, key, 'author-7')
    expect(allowed.ok).toBe(true)
    const view = R.getBank(bank.id)!
    expect(view.itemCount).toBe(0)
    // The item is archived, never deleted: it keeps its row and its history.
    expect(view.items).toHaveLength(1)
    expect(view.items[0]!.archived).toBe(true)
  })
})
