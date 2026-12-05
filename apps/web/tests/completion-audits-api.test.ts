/** /api/curriculum/completion-audits through the handler, with the real owner session (LMS-130). */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/completion-audits/route')
let courseId = 0
const post = (body: Record<string, unknown>) =>
  new Request('http://x/api/curriculum/completion-audits', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const get = (id: number) => new Request(`http://x/api/curriculum/completion-audits?courseId=${id}`)

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const track = client.insert(db.tracks).values({ title: 'Art' }).returning().all()[0]!
  courseId = client
    .insert(db.courses)
    .values({ trackId: track.id, title: 'Drawing' })
    .returning()
    .all()[0]!.id
  const unit = client.insert(db.units).values({ courseId, title: 'U' }).returning().all()[0]!
  client.insert(db.lessons).values({ unitId: unit.id, title: 'One' }).run()
  client.insert(db.enrollments).values({ courseId, userId: 'a', state: 'active' }).run()
  R = await import('../src/server/handlers/curriculum/completion-audits/route')
})

describe('completion audits API', () => {
  it('does not declare complete without a rule', async () => {
    const res = await R.POST(post({ action: 'run', courseId }))
    const out = (await res.json()) as { audit: { result: { status: string } } }
    expect(out.audit.result.status).toBe('no_rule')
  })

  it('saves a rule and audits against it, naming the unmet lesson item', async () => {
    const set = await R.POST(
      post({
        action: 'setRule',
        courseId,
        minLessonCompletion: 1,
        requireFinalExam: false,
        examPassScore: 0.7,
        requireProjects: false,
      }),
    )
    expect(set.status).toBe(200)
    const run = await R.POST(post({ action: 'run', courseId }))
    const out = (await run.json()) as {
      audit: { result: { complete: boolean; items: { met: boolean; detail: string }[] } }
    }
    expect(out.audit.result.complete).toBe(false)
    expect(out.audit.result.items[0]!.detail).toContain('0 of 1')
  })

  it('returns the rule, the newest audit and the log to staff', async () => {
    const out = (await (await R.GET(get(courseId))).json()) as {
      staff: boolean
      rule: { version: number }
      audit: { stale: boolean }
      log: { action: string }[]
    }
    expect(out.staff).toBe(true)
    expect(out.rule.version).toBe(1)
    expect(out.audit.stale).toBe(false)
    expect(out.log.map((l) => l.action)).toContain('audit.ran')
  })

  it('refuses a rule fraction above 1 and an unknown course', async () => {
    const bad = await R.POST(
      post({
        action: 'setRule',
        courseId,
        minLessonCompletion: 2,
        requireFinalExam: false,
        examPassScore: 0.7,
        requireProjects: false,
      }),
    )
    expect(bad.status).toBe(400)
    expect((await R.POST(post({ action: 'run', courseId: 99999 }))).status).toBe(404)
  })

  it('needs a course id on read', async () => {
    expect((await R.GET(new Request('http://x/api/curriculum/completion-audits'))).status).toBe(400)
  })
})
