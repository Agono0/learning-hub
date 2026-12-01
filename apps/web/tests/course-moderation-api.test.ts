/**
 * /api/curriculum/moderation: both directions refuse without a verified caller.
 *
 * This build has no account flow, so the route cannot verify who is asking. The view carries marks,
 * holds and moderation records, so the reads refuse as well as the writes (see @/server/authority),
 * and no release is scheduled: nothing runs a schedule, so the only release is a person's.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-modapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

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
  const db = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const client = db.getDb()
  client.delete(schema.markAdjudications).run()
  client.delete(schema.markReviews).run()
  client.delete(schema.assessmentReleases).run()
  client.delete(schema.attemptMarks).run()
  client.delete(schema.rubrics).run()
  client.delete(schema.courseScales).run()
  client.delete(schema.submissions).run()
  client.delete(schema.assignments).run()
  client.delete(schema.courses).run()
  client.delete(schema.tracks).run()
  const track = client
    .insert(schema.tracks)
    .values({ title: 'Art' })
    .returning({ id: schema.tracks.id })
    .all()[0]!
  const courseId = client
    .insert(schema.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning({ id: schema.courses.id })
    .all()[0]!.id
  assignmentId = client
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
  submissionId = client
    .insert(schema.submissions)
    .values({
      assignmentId,
      userId: OWNER,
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
  R = await import('../src/server/handlers/curriculum/moderation/route')
})

describe('the moderation reads', () => {
  it('refuse a submission view, because it carries marks and a second-marker view', async () => {
    const res = await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { error: string; detail: { code: string } }
    expect(body.error).toBe('authority_unavailable')
    expect(body.detail.code).toBe('authority_unavailable')
  })

  it('refuse a release view, because it carries holds', async () => {
    const res = await R.GET(new Request(`http://x/api?assignmentId=${assignmentId}`))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('authority_unavailable')
  })
})

describe('the moderation writes', () => {
  const writes: [string, () => unknown][] = [
    ['mark', () => ({ action: 'mark', submissionId, markerId: OWNER, kind: 'first', value: 8 })],
    [
      'adjudicate',
      () => ({
        action: 'adjudicate',
        submissionId,
        adjudicatorId: OWNER,
        value: 14,
        reason: 'third read',
      }),
    ],
    [
      'correct',
      () => ({
        action: 'correct',
        submissionId,
        newValue: 6,
        reason: 'arithmetic_error',
        note: 'the sum was wrong',
        actorId: OWNER,
      }),
    ],
    ['release', () => ({ action: 'release', assignmentId })],
    [
      'hold',
      () => ({ action: 'hold', assignmentId, learnerId: 'other', reason: 'checking a file' }),
    ],
    ['clear-hold', () => ({ action: 'clear-hold', assignmentId, learnerId: 'other' })],
  ]

  for (const [name, body] of writes) {
    it(`refuse ${name} with the same answer`, async () => {
      const res = await R.POST(req(body()))
      expect(res.status).toBe(403)
      expect(((await res.json()) as { error: string }).error).toBe('authority_unavailable')
    })
  }

  it('write nothing: no mark, no release, no hold', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    expect(client.select().from(db.attemptMarks).all().length).toBe(0)
    expect(client.select().from(db.assessmentReleases).all().length).toBe(0)
    expect(client.select().from(db.markReviews).all().length).toBe(0)
    expect(client.select().from(db.markAdjudications).all().length).toBe(0)
  })
})

describe('a schedule is not accepted at all', () => {
  it('rejects the action rather than storing a promised release', async () => {
    const res = await R.POST(
      req({ action: 'schedule', assignmentId, mode: 'scheduled', scheduledAt: 1_000 }),
    )
    expect(res.status).toBe(400)
    const db = await import('@learning-hub/db')
    expect(db.getDb().select().from(db.assessmentReleases).all().length).toBe(0)
  })
})
