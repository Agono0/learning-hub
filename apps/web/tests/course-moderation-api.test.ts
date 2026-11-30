/** /api/curriculum/moderation: second marks, adjudication, release and a hold. */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-modapi-')), 'r.db')

let R: typeof import('../src/server/handlers/curriculum/moderation/route')
let assignmentId = 0
let submissionId = 0
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const marks = await import('@learning-hub/db').then((m) => m)
  const db = getDb()
  db.delete(schema.markAdjudications).run()
  db.delete(schema.markReviews).run()
  db.delete(schema.assessmentReleases).run()
  db.delete(schema.attemptMarks).run()
  db.delete(schema.rubrics).run()
  db.delete(schema.courseScales).run()
  db.delete(schema.submissions).run()
  db.delete(schema.assignments).run()
  db.delete(schema.courses).run()
  db.delete(schema.tracks).run()
  const track = db
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  const courseId = db
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  assignmentId = db
    .insert(schema.assignments)
    .values({
      courseId,
      title: 'Sketch',
      dueAt: Date.now() + 3_600_000,
      zone: 'Africa/Cairo',
      pointsMax: 20,
      state: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .returning({ id: schema.assignments.id })
    .all()[0]!.id
  submissionId = db
    .insert(schema.submissions)
    .values({
      assignmentId,
      userId: 'default',
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'e'.repeat(64),
      reference: 'IJ90-KL12',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  marks.setScale(
    courseId,
    {
      kind: 'percentage',
      bands: [
        { from: 0, to: 50, label: 'Not yet' },
        { from: 50, to: 101, label: 'Ready' },
      ],
      rounding: 'half_up',
    },
    'teacher',
  )
  R = await import('../src/server/handlers/curriculum/moderation/route')
})

describe('second marking', () => {
  it('keeps the second marker blind, refuses self marking and needs an adjudicator', async () => {
    const own = await R.POST(
      req({ action: 'mark', submissionId, markerId: 'default', kind: 'first', value: 18 }),
    )
    expect(own.status).toBe(403)
    expect(((await own.json()) as { error: string }).error).toBe('self_marking')
    await R.POST(req({ action: 'mark', submissionId, markerId: 't1', kind: 'first', value: 8 }))
    const blind = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as { secondView: { blind: boolean }; final: { value: number | null } }
    expect(blind.secondView.blind).toBe(true)
    expect(blind.final.value).toBeNull()
    const second = await R.POST(
      req({ action: 'mark', submissionId, markerId: 't2', kind: 'second', value: 17 }),
    )
    expect(second.status).toBe(200)
    expect(await second.json()).toMatchObject({ final: { value: null, blocked: 'disagreement' } })
    const blocked = await R.POST(req({ action: 'release', assignmentId }))
    expect(blocked.status).toBe(409)
    const settled = await R.POST(
      req({
        action: 'adjudicate',
        submissionId,
        adjudicatorId: 'lead',
        value: 14,
        reason: 'third read',
      }),
    )
    expect(settled.status).toBe(200)
    expect(await settled.json()).toMatchObject({ final: { value: 14, source: 'adjudicated' } })
  })
})

describe('a correction', () => {
  it('needs a listed reason, keeps the earlier value and reports no certificate', async () => {
    const marksRoute = await import('../src/server/handlers/curriculum/marks/route')
    await marksRoute.POST(
      new Request('http://x/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'release', submissionId, raw: 14, actorId: 'teacher' }),
      }),
    )
    const bad = await R.POST(
      req({
        action: 'correct',
        submissionId,
        newValue: 6,
        reason: 'other',
        note: '',
        actorId: 't',
      }),
    )
    expect(bad.status).toBe(400)
    const ok = await R.POST(
      req({
        action: 'correct',
        submissionId,
        newValue: 6,
        reason: 'arithmetic_error',
        note: 'the sum was wrong',
        actorId: 'teacher',
      }),
    )
    expect(ok.status).toBe(200)
    const body = (await ok.json()) as {
      oldValue: number
      newValue: number
      certificate: string
      notice: string
    }
    expect(body).toMatchObject({ oldValue: 14, newValue: 6, certificate: 'none' })
    expect(body.notice).toContain('14')
  })
})

describe('release and a hold', () => {
  it('releases, holds one learner and clears the hold', async () => {
    const released = await R.POST(req({ action: 'release', assignmentId }))
    expect(released.status).toBe(200)
    expect(await released.json()).toMatchObject({ status: 'released' })
    const held = await R.POST(
      req({ action: 'hold', assignmentId, learnerId: 'other', reason: 'checking a file' }),
    )
    expect(held.status).toBe(200)
    expect(await held.json()).toMatchObject({ holds: [{ learnerId: 'other' }] })
    const cleared = await R.POST(req({ action: 'clear-hold', assignmentId, learnerId: 'other' }))
    expect(await cleared.json()).toMatchObject({ holds: [] })
    const scheduled = await R.POST(
      req({ action: 'schedule', assignmentId, mode: 'scheduled', scheduledAt: 1_000 }),
    )
    expect(await scheduled.json()).toMatchObject({ zone: 'Africa/Cairo', due: true })
  })
})
