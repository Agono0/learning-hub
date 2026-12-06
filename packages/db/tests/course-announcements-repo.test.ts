/** course_announcements on a migrated database: who it reaches and what stays listed (LMS-192). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/announcements'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ann-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let courseId = 0
let emptyCourseId = 0

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/announcements')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const make = (title: string) =>
    db.insert(schema.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
  courseId = make('Drawing')
  emptyCourseId = make('Empty')
  for (const [userId, state] of [
    ['a', 'active'],
    ['b', 'active'],
    ['c', 'active'],
    ['d', 'left'],
    ['e', 'requested'],
  ] as const) {
    db.insert(schema.enrollments).values({ courseId, userId, state }).run()
  }
})

describe('postAnnouncement', () => {
  it('counts three enrolled and one who left, and the one who left is not counted', () => {
    expect(repo.announcementRecipients(courseId)).toBe(3)
    const res = repo.postAnnouncement(
      { courseId, authorId: 'teacher', title: 'Room change', body: 'Now in B2.' },
      1000,
    )
    expect(res.ok && res.announcement.recipients).toBe(3)
  })

  it('refuses a course with no enrolments and shows the count', () => {
    expect(
      repo.postAnnouncement({ courseId: emptyCourseId, authorId: 't', title: 'x', body: 'y' }),
    ).toEqual({ ok: false, error: { code: 'no_recipients', count: 0 } })
  })

  it('refuses an unknown course and over-long text', () => {
    expect(repo.postAnnouncement({ courseId: 9999, authorId: 't', title: 'x', body: 'y' })).toEqual(
      {
        ok: false,
        error: { code: 'unknown_course' },
      },
    )
    const long = repo.postAnnouncement({
      courseId,
      authorId: 't',
      title: 'x',
      body: 'y'.repeat(501),
    })
    expect(long.ok).toBe(false)
  })
})

describe('listAnnouncements and withdrawAnnouncement', () => {
  it('lists newest first and keeps a withdrawn one as a line with no body', () => {
    const second = repo.postAnnouncement(
      { courseId, authorId: 'teacher', title: 'Second', body: 'Later.' },
      2000,
    )
    expect(repo.listAnnouncements(courseId).map((a) => a.title)).toEqual(['Second', 'Room change'])
    const id = second.ok ? second.announcement.id : 0
    expect(repo.withdrawAnnouncement(id, 3000)).toEqual({ ok: true })
    const after = repo.listAnnouncements(courseId)
    expect(after.map((a) => a.title)).toEqual(['Second', 'Room change'])
    expect(after[0]).toMatchObject({ body: '', postedAt: 2000, withdrawnAt: 3000 })
    expect(repo.withdrawAnnouncement(id, 4000)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })

  it('has no reply, reaction or thread column on the row', () => {
    const cols = (db.$client.pragma('table_info(course_announcements)') as { name: string }[]).map(
      (c) => c.name,
    )
    expect(cols).toEqual([
      'id',
      'course_id',
      'author_id',
      'title',
      'body',
      'posted_at',
      'recipients',
      'withdrawn_at',
      'kind',
      'corrects_id',
    ])
  })
})
