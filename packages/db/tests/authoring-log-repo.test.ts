/** The change log's append-only table (LMS-167). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-log-')), 'r.db')
let client: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')
let L: typeof import('../src/repos/authoring-log')
let courseId = 0

beforeAll(async () => {
  const core = await import('../src/index')
  client = core.getDb()
  schema = await import('../src/schema')
  L = await import('../src/repos/authoring-log')
  const trackId = client
    .insert(schema.tracks)
    .values({ title: 'Log', slug: 'log' })
    .returning()
    .get()!.id
  courseId = client
    .insert(schema.courses)
    .values({ trackId, title: 'Logged', slug: 'logged', order: 1 })
    .returning()
    .get()!.id
})

describe('the authoring log', () => {
  it('appends rows and reads them oldest first', () => {
    L.appendAuthoringLog({
      courseId,
      version: '1.0',
      actorId: 'ann',
      action: 'created',
      at: '2026-12-01T10:00:00.000Z',
    })
    L.appendAuthoringLog({
      courseId,
      version: '1.0',
      actorId: 'ann',
      action: 'published',
      targetKind: 'course',
      targetId: String(courseId),
      at: '2026-12-01T11:00:00.000Z',
    })
    const rows = L.listAuthoringLog(courseId)
    expect(rows.map((r) => r.action)).toEqual(['created', 'published'])
    expect(rows[0]!.version).toBe('1.0')
  })

  it('groups by version for the reader', () => {
    L.appendAuthoringLog({
      courseId,
      version: '2.0',
      actorId: 'sam',
      action: 'updated',
      targetKind: 'lesson',
      targetId: 'lesson-1',
      at: '2026-12-02T09:00:00.000Z',
    })
    const groups = L.authoringLogByVersion(courseId)
    expect(groups.map((g) => g.version)).toEqual(['2.0', '1.0'])
    expect(groups[0]!.rows).toHaveLength(1)
    expect(groups[1]!.rows).toHaveLength(2)
  })

  it('keeps one row per change and never rewrites an earlier one', () => {
    const before = L.listAuthoringLog(courseId)
    L.appendAuthoringLog({
      courseId,
      version: '2.0',
      actorId: 'sam',
      action: 'prerequisite_linked',
      targetKind: 'course',
      targetId: 'intro',
      at: '2026-12-02T10:00:00.000Z',
    })
    const after = L.listAuthoringLog(courseId)
    expect(after).toHaveLength(before.length + 1)
    expect(after.slice(0, before.length)).toEqual(before)
  })
})
