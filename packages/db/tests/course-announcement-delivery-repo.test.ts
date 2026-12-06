import { en as copyCatalog1 } from '../../core/src/i18n/catalogs/lanes/l8d-platform'
import { en as copyCatalog2 } from '../../core/src/i18n/catalogs/lanes/l9-courses-social'
import { en as copyCatalog3 } from '../../core/src/i18n/catalogs/lanes/l3-designer-settings'
import { en as copyCatalog4 } from '../../core/src/i18n/catalogs/lanes/l6-learning-capture'
import { en as copyCatalog5 } from '../../core/src/i18n/catalogs/lanes/s57-hud-keys'
import { en as copyCatalog6 } from '../../core/src/i18n/catalogs/lanes/bil-documents'
/** Delivery, levels, withdrawal and the delivery record on a migrated database (LMS-194 to 199). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Repo from '../src/repos/announcements'
import type * as Schema from '../src/schema'
import { defaultNotificationPrefs } from '@learning-hub/core/notification-center'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-annd-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let repo: typeof Repo
let courseId = 0
let emptyCourseId = 0
const CAIRO = -120
const NOON = Date.parse('2026-01-15T10:00:00Z') // 12:00 in Cairo
const NIGHT = Date.parse('2026-01-15T21:30:00Z') // 23:30 in Cairo
const prefs = defaultNotificationPrefs()

const deliveriesOf = (announcementId: number) =>
  db
    .select()
    .from(schema.courseAnnouncementDeliveries)
    .all()
    .filter((r) => r.announcementId === announcementId)
const logRows = () => db.select().from(schema.notificationLog).all()

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  repo = await import('../src/repos/announcements')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const make = (title: string) =>
    db.insert(schema.courses).values({ trackId: track.id, title }).returning().all()[0]!.id
  courseId = make('Drawing')
  emptyCourseId = make(copyCatalog1['platform.intake.reason.empty'])
  for (const [userId, state] of [
    ['a', 'active'],
    ['b', 'active'],
    ['c', 'active'],
    ['d', 'left'],
  ] as const) {
    db.insert(schema.enrollments).values({ courseId, userId, state }).run()
  }
})

describe('delivery decisions are written per learner and logged with a reason', () => {
  it('writes one decision per enrolled learner, none for the one who left, and a log row each', () => {
    const before = logRows().length
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: copyCatalog2['l9.messages.title'], body: 'B2' },
      NOON,
      db,
      { prefs, tzOffsetMinutes: CAIRO },
    )
    const id = res.ok ? res.announcement.id : 0
    const rows = deliveriesOf(id)
    expect(rows.map((r) => r.userId).sort()).toEqual(['a', 'b', 'c'])
    expect(rows.every((r) => r.decision === 'deliver' && r.push && r.sendNo === 1)).toBe(true)
    const added = logRows().slice(before)
    expect(added).toHaveLength(3)
    expect(added[0]).toMatchObject({
      channel: 'course_announcement',
      decision: 'deliver',
      reason: copyCatalog3['notif.decision.deliver'],
      eventClass: 'course_announcement',
      targetKind: 'course',
      targetId: String(courseId),
    })
  })

  it("holds a push in quiet hours until the end of the quiet window in the learner's zone", () => {
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: copyCatalog4['l6.epub.theme.night'], body: 'late' },
      NIGHT,
      db,
      { prefs, tzOffsetMinutes: CAIRO },
    )
    const rows = deliveriesOf(res.ok ? res.announcement.id : 0)
    const heldUntil = new Date('2026-01-16T06:00:00Z').getTime()
    expect(rows.every((r) => r.push && r.deliverAt === heldUntil)).toBe(true)
    expect(rows[0]!.reason).toContain(copyCatalog2['l9.sessions.state.held'])
    const counts = repo.announcementDeliveryCounts(res.ok ? res.announcement.id : 0, NIGHT, db)
    expect(counts).toEqual({ recipients: 3, sent: 0, held: 3, inAppOnly: 0, suppressed: 0 })
  })

  it('level none: no push, the announcement still on the page, and a material notice still sent', () => {
    expect(repo.getCourseNotificationLevel(courseId, 'b', db)).toBe('all')
    expect(
      repo.setCourseNotificationLevel({ courseId, userId: 'b', level: 'none' }, NOON, db),
    ).toEqual({
      ok: true,
      level: 'none',
    })
    const before = logRows().length
    const routine = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Routine', body: 'x' },
      NOON + 1000,
      db,
      { prefs, tzOffsetMinutes: CAIRO },
    )
    const rid = routine.ok ? routine.announcement.id : 0
    const b = deliveriesOf(rid).find((r) => r.userId === 'b')!
    expect(b).toMatchObject({ decision: 'suppress_channel', push: false, deliverAt: null })
    expect(b.reason).toContain('course page')
    expect(deliveriesOf(rid).filter((r) => r.push)).toHaveLength(2)
    expect(repo.listAnnouncements(courseId, db).some((a) => a.id === rid)).toBe(true)
    expect(
      logRows()
        .slice(before)
        .some((r) => r.reason?.includes('no announcement notifications')),
    ).toBe(true)

    const notice = repo.announceRetirement(courseId, 't', NOON + 2000, db, {
      prefs,
      tzOffsetMinutes: CAIRO,
    })
    const nid = notice.ok && notice.announcement ? notice.announcement.id : 0
    const nb = deliveriesOf(nid).find((r) => r.userId === 'b')!
    expect(nb.push).toBe(true)
    expect(nb.reason).toContain('what you were promised')
  })

  it('without permission it is in the app only and no push is attempted', () => {
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Perm', body: 'x' },
      NOON + 5000,
      db,
      { prefs, tzOffsetMinutes: CAIRO, permissionFor: (u) => (u === 'a' ? 'denied' : 'granted') },
    )
    const rows = deliveriesOf(res.ok ? res.announcement.id : 0)
    expect(rows.find((r) => r.userId === 'a')).toMatchObject({ push: false, deliverAt: null })
    expect(rows.find((r) => r.userId === 'c')!.push).toBe(true)
  })

  it("the daily cap is the learner's own, not the whole course's", () => {
    const small = { ...prefs, dailyCap: 1 }
    // A day no earlier test used, with every learner back at the default level.
    const t0 = Date.parse('2026-02-10T10:00:00Z')
    for (const u of ['a', 'b', 'c'])
      repo.setCourseNotificationLevel({ courseId, userId: u, level: 'all' }, t0, db)
    const first = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Cap1', body: 'x' },
      t0,
      db,
      {
        prefs: small,
        tzOffsetMinutes: CAIRO,
      },
    )
    const second = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Cap2', body: 'x' },
      t0 + 1,
      db,
      {
        prefs: small,
        tzOffsetMinutes: CAIRO,
      },
    )
    const f = deliveriesOf(first.ok ? first.announcement.id : 0)
    const s = deliveriesOf(second.ok ? second.announcement.id : 0)
    // Three learners all got the first push although the cap is one; each learner's second is capped.
    expect(f.filter((r) => r.push)).toHaveLength(3)
    expect(s.every((r) => r.decision === 'suppress_cap' && !r.push)).toBe(true)
  })

  it('level changes touch neither enrolment nor an earlier decision, and a bad level is refused', () => {
    const before = db.select().from(schema.courseAnnouncementDeliveries).all().length
    repo.setCourseNotificationLevel({ courseId, userId: 'a', level: 'important' }, NOON, db)
    expect(db.select().from(schema.courseAnnouncementDeliveries).all()).toHaveLength(before)
    expect(
      db
        .select()
        .from(schema.enrollments)
        .all()
        .filter((e) => e.courseId === courseId && e.userId === 'a')[0]!.state,
    ).toBe('active')
    expect(
      repo.setCourseNotificationLevel({ courseId, userId: 'a', level: 'loud' }, NOON, db),
    ).toEqual({
      ok: false,
      error: { code: 'bad_level' },
    })
    expect(
      repo.setCourseNotificationLevel({ courseId: 9999, userId: 'a', level: 'all' }, NOON, db),
    ).toEqual({
      ok: false,
      error: { code: 'unknown_course' },
    })
  })
})

describe('re-send is its own action with its own count', () => {
  it('writes send 2 beside send 1, and the first send is still one row per learner', () => {
    repo.setCourseNotificationLevel({ courseId, userId: 'a', level: 'important' }, NOON, db)
    repo.setCourseNotificationLevel({ courseId, userId: 'b', level: 'none' }, NOON, db)
    repo.setCourseNotificationLevel({ courseId, userId: 'c', level: 'all' }, NOON, db)
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: copyCatalog5['s57.spatiallocushud.14'], body: 'x' },
      NOON + 120_000,
      db,
      { prefs: { ...prefs, dailyCap: 30 }, tzOffsetMinutes: CAIRO },
    )
    const id = res.ok ? res.announcement.id : 0
    const again = repo.resendAnnouncement(id, NOON + 130_000, db, {
      prefs: { ...prefs, dailyCap: 30 },
      tzOffsetMinutes: CAIRO,
    })
    expect(again).toEqual({ ok: true, sendNo: 2, recipients: 3 })
    const rows = deliveriesOf(id)
    expect(rows.filter((r) => r.sendNo === 1)).toHaveLength(3)
    expect(rows.filter((r) => r.sendNo === 2)).toHaveLength(3)
    expect(repo.announcementDeliveryCounts(id, NOON + 130_000, db)).toMatchObject({
      sent: 1,
      suppressed: 2,
    })
    // b chose none and a chose important only, so only c is pushed.
  })
})

describe('withdrawal (LMS-196)', () => {
  it('removes the body, keeps the line and the time, and leaves delivered notifications alone', () => {
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Oops', body: 'wrong room' },
      NOON + 200_000,
      db,
      { prefs: { ...prefs, dailyCap: 30 }, tzOffsetMinutes: CAIRO },
    )
    const id = res.ok ? res.announcement.id : 0
    const deliveriesBefore = JSON.stringify(deliveriesOf(id))
    const logBefore = JSON.stringify(logRows())
    expect(repo.withdrawAnnouncement(id, NOON + 300_000, db)).toEqual({ ok: true })
    const line = repo.listAnnouncements(courseId, db).find((a) => a.id === id)!
    expect(line).toMatchObject({
      title: 'Oops',
      body: '',
      postedAt: NOON + 200_000,
      withdrawnAt: NOON + 300_000,
      recipients: 3,
    })
    expect(JSON.stringify(deliveriesOf(id))).toBe(deliveriesBefore)
    expect(JSON.stringify(logRows())).toBe(logBefore)
    expect(repo.resendAnnouncement(id, NOON, db, { prefs })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })

  it('closes after 24 hours for a teacher, and the support path still can', () => {
    const res = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'Old', body: 'x' },
      NOON + 400_000,
      db,
      { prefs: { ...prefs, dailyCap: 30 }, tzOffsetMinutes: CAIRO },
    )
    const id = res.ok ? res.announcement.id : 0
    const late = NOON + 400_000 + 24 * 3600_000 + 1
    expect(repo.withdrawAnnouncement(id, late, db)).toEqual({
      ok: false,
      error: { code: 'window_closed', windowMs: 24 * 3600_000 },
    })
    expect(repo.withdrawAnnouncement(id, late, db, { bySupport: true })).toEqual({ ok: true })
  })

  it('a correction is a new announcement that points at the earlier one on the same course', () => {
    const first = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'A', body: 'x' },
      NOON + 500_000,
      db,
      { prefs: { ...prefs, dailyCap: 30 } },
    )
    const id = first.ok ? first.announcement.id : 0
    const fix = repo.postAnnouncement(
      { courseId, authorId: 't', title: 'A, corrected', body: 'y', correctsId: id },
      NOON + 510_000,
      db,
      { prefs: { ...prefs, dailyCap: 30 } },
    )
    expect(fix.ok && fix.announcement.correctsId).toBe(id)
    expect(
      repo.postAnnouncement(
        {
          courseId,
          authorId: 't',
          title: copyCatalog6['billing.usage.unit.B'],
          body: 'y',
          correctsId: 999999,
        },
        NOON,
        db,
        { prefs },
      ),
    ).toEqual({ ok: false, error: { code: 'bad_correction' } })
  })
})

describe('the generated notice (LMS-195)', () => {
  it('makes none for a course nobody is enrolled in', () => {
    expect(repo.announceRetirement(emptyCourseId, 't', NOON, db, { prefs })).toEqual({
      ok: true,
      announcement: null,
    })
  })

  it('is posted as a material change, in both languages, to current enrolments only', () => {
    const n = repo.announceRetirement(courseId, 't', NOON + 600_000, db, {
      prefs: { ...prefs, dailyCap: 30 },
      tzOffsetMinutes: CAIRO,
    })
    expect(n.ok && n.announcement).toMatchObject({ kind: 'material_change', recipients: 3 })
    const a = n.ok ? n.announcement! : null
    expect(a!.title).toBe('Course archived / تمت أرشفة الدورة')
    expect(a!.body).toContain('Drawing: the course was retired.')
    expect(a!.body).toContain('Drawing: تم إسقاط الدورة.')
    expect(
      deliveriesOf(a!.id)
        .map((r) => r.userId)
        .sort(),
    ).toEqual(['a', 'b', 'c'])
  })
})

describe('what is recorded (LMS-199)', () => {
  const cols = (t: string) =>
    (db.$client.pragma(`table_info(${t})`) as { name: string }[]).map((c) => c.name)

  it('keeps delivery and has no column for an open, a read or an acknowledgement', () => {
    expect(cols('course_announcement_deliveries')).toEqual([
      'id',
      'announcement_id',
      'user_id',
      'send_no',
      'decision',
      'reason',
      'push',
      'deliver_at',
      'decided_at',
    ])
    for (const t of ['course_announcement_deliveries', 'course_announcements']) {
      for (const c of cols(t)) expect(c).not.toMatch(/read|open|seen|view|ack/i)
    }
  })

  it("gives a teacher counts and no learner ids, and no function lists learners' levels", async () => {
    const counts = repo.announcementDeliveryCounts(1, NOON, db)!
    expect(Object.keys(counts).sort()).toEqual([
      'held',
      'inAppOnly',
      'recipients',
      'sent',
      'suppressed',
    ])
    expect(
      Object.keys(repo)
        .filter((k) => /level/i.test(k))
        .sort(),
    ).toEqual(['getCourseNotificationLevel', 'setCourseNotificationLevel'])
  })
})
