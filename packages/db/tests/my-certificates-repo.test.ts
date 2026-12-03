/** The learner's own certificate list (LMS-229, LMS-233 rule 6). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-mycert-')), 'r.db')

let db: import('../src/index').LearningHubDB
let S: typeof import('../src/schema')
let R: typeof import('../src/repos')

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

describe('listMyCertificates', () => {
  it("lists only the caller's courses, never a pending request or someone else's", () => {
    const mine = course('Mine')
    const pending = course('Pending')
    const theirs = course('Theirs')
    const expired = course('Expired')
    for (const [c, code] of [
      [mine, 'MINE000001'],
      [pending, 'PEND000001'],
      [theirs, 'THEI000001'],
      [expired, 'EXPI000001'],
    ] as const) {
      db.insert(S.certificates)
        .values({
          courseId: c,
          userId: c === theirs ? 'other' : 'me',
          code,
          issuedAt: '2026-05-01T00:00:00.000Z',
          snapshot: {},
          ...(c === expired ? { expiresAt: '2026-06-01T00:00:00.000Z' } : {}),
        })
        .run()
    }
    db.insert(S.enrollments).values({ courseId: mine, userId: 'me', state: 'active' }).run()
    db.insert(S.enrollments).values({ courseId: pending, userId: 'me', state: 'requested' }).run()
    db.insert(S.enrollments).values({ courseId: theirs, userId: 'other', state: 'active' }).run()
    db.insert(S.enrollments).values({ courseId: expired, userId: 'me', state: 'left' }).run()
    const list = R.listMyCertificates('me', Date.parse('2026-12-01'))
    expect(list.map((r) => r.code).sort()).toEqual(['EXPI000001', 'MINE000001'])
    expect(list.find((r) => r.code === 'EXPI000001')!.state).toBe('expired')
    expect(list.find((r) => r.code === 'MINE000001')!.state).toBe('issued')
    expect(R.listMyCertificates('nobody')).toEqual([])
  })

  it('shows a revoked certificate as revoked', () => {
    const c = course('Revoked')
    db.insert(S.certificates)
      .values({
        courseId: c,
        userId: 'me2',
        code: 'REVO000001',
        issuedAt: '2026-05-01T00:00:00.000Z',
        snapshot: {},
        state: 'revoked',
      })
      .run()
    db.insert(S.enrollments).values({ courseId: c, userId: 'me2', state: 'active' }).run()
    expect(R.listMyCertificates('me2')[0]!.state).toBe('revoked')
  })
})
