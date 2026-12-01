/** /api/curriculum/marks: the scale, its rubric and the release of a mark. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-markapi-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const OWNER = await (await import('./helpers/owner-auth')).testOwnerId()

let R: typeof import('../src/server/handlers/curriculum/marks/route')
let courseId = 0
let assignmentId = 0
let submissionId = 0
const bands = [
  { from: 0, to: 50, label: 'Not yet' },
  { from: 50, to: 101, label: 'Ready' },
]
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const { getDb } = await import('@learning-hub/db')
  const schema = await import('@learning-hub/db')
  const db = getDb()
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
  courseId = db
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
      userId: OWNER,
      kind: 'text',
      text: 'notes',
      files: [],
      checksum: 'c'.repeat(64),
      reference: 'EF56-GH78',
      submittedAt: Date.now(),
      versionNo: 1,
    })
    .returning({ id: schema.submissions.id })
    .all()[0]!.id
  R = await import('../src/server/handlers/curriculum/marks/route')
})

describe('the scale', () => {
  it('is empty until set, refuses ranking words, then holds once a mark is released', async () => {
    const empty = (await (
      await R.GET(new Request(`http://x/api?courseId=${courseId}`))
    ).json()) as {
      scale: unknown
      canChange: boolean
    }
    expect(empty.scale).toBeNull()
    expect(empty.canChange).toBe(true)
    const ranked = await R.POST(
      req({
        action: 'scale',
        courseId,
        kind: 'percentage',
        bands: [{ from: 0, to: 101, label: 'Top of the class' }],
        actorId: OWNER,
      }),
    )
    expect(ranked.status).toBe(400)
    expect(((await ranked.json()) as { error: string }).error).toBe('ranking_language')
    const notEdge = await R.POST(
      req({
        action: 'scale',
        courseId,
        kind: 'percentage',
        bands,
        passThreshold: 65,
        actorId: OWNER,
      }),
    )
    expect(notEdge.status).toBe(400)
    expect(((await notEdge.json()) as { error: string }).error).toBe('not_a_boundary')
    const set = await R.POST(
      req({
        action: 'scale',
        courseId,
        kind: 'percentage',
        bands,
        passThreshold: 50,
        actorId: OWNER,
      }),
    )
    expect(set.status).toBe(200)
    const body = (await set.json()) as { line: string; canChange: boolean; threshold: number }
    expect(body.line).toContain('Ready 50 to 100')
    expect(body.canChange).toBe(true)
    expect(body.threshold).toBe(50)
  })
})

describe('a released mark', () => {
  it('rounds once, states the band, then refuses a scale change and a half mark', async () => {
    const released = await R.POST(req({ action: 'release', submissionId, raw: 18, actorId: OWNER }))
    expect(released.status).toBe(200)
    const body = (await released.json()) as {
      mark: { raw: number; released: number; rounded: boolean }
      conversion: { sentence: string }
    }
    expect(body.mark).toMatchObject({ raw: 18, released: 18, rounded: false })
    expect(body.conversion.sentence).toContain('18 of 20 is 90 percent')
    const locked = await R.POST(
      req({
        action: 'scale',
        courseId,
        kind: 'percentage',
        bands: [{ from: 0, to: 101, label: 'Ready' }],
        actorId: OWNER,
      }),
    )
    expect(locked.status).toBe(409)
    expect(await locked.json()).toMatchObject({ error: 'marks_released', detail: { affected: 1 } })
    const half = await R.POST(req({ action: 'release', submissionId, raw: 12.5, actorId: OWNER }))
    expect(half.status).toBe(400)
    expect(((await half.json()) as { error: string }).error).toBe('half_not_allowed')
  })
})

describe('the rubric', () => {
  const criteria = [
    {
      id: 'accuracy',
      label: 'Accuracy',
      levels: [
        { id: 'weak', label: 'Weak', points: 4 },
        { id: 'good', label: 'Good', points: 12 },
      ],
    },
    {
      id: 'clarity',
      label: 'Clarity',
      levels: [{ id: 'fair', label: 'Fair', points: 8 }],
    },
  ]

  it('refuses a rubric over the total and blocks release while a criterion is unmarked', async () => {
    const over = await R.POST(
      req({
        action: 'rubric',
        assignmentId,
        criteria: [{ ...criteria[0]!, levels: [{ id: 'x', label: 'X', points: 30 }] }],
      }),
    )
    expect(over.status).toBe(400)
    expect(((await over.json()) as { error: string }).error).toBe('over_total')
    const set = await R.POST(req({ action: 'rubric', assignmentId, criteria }))
    expect(set.status).toBe(200)
    expect(((await set.json()) as { rubric: { totalPoints: number } }).rubric.totalPoints).toBe(20)
    const unmarked = await R.POST(
      req({
        action: 'release',
        submissionId,
        picks: [{ criterionId: 'accuracy', levelId: 'good' }],
        actorId: OWNER,
      }),
    )
    expect(unmarked.status).toBe(409)
    expect(((await unmarked.json()) as { error: string }).error).toBe('unmarked')
    const marked = await R.POST(
      req({
        action: 'release',
        submissionId,
        picks: [
          { criterionId: 'accuracy', levelId: 'good' },
          { criterionId: 'clarity', levelId: 'fair' },
        ],
        actorId: OWNER,
      }),
    )
    expect(marked.status).toBe(200)
    expect(await marked.json()).toMatchObject({ mark: { raw: 20, released: 20 } })
    const view = (await (
      await R.GET(new Request(`http://x/api?submissionId=${submissionId}`))
    ).json()) as { mark: { raw: number }; rubric: { totalPoints: number } }
    expect(view.mark.raw).toBe(20)
    expect(view.rubric.totalPoints).toBe(20)
  })
})
