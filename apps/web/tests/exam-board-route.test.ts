/**
 * Exam reminders and the teacher board over HTTP (spec 24.13 ARE-158+, 24.53 ARE-426+, 24.21
 * ARE-216, 24.26 ARE-248, ARE-249).
 *
 * Reminders: setting a cadence on a date creates its pending rows, moving the date moves them,
 * deleting the exam removes them. Board: the owner reads every exam, and a key that holds no
 * staff capability is refused with the named code `capability_missing`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-board-')), 'b.db')

let owner: TestOwner
let learnerKey: string
let DATES: typeof import('../src/server/handlers/exam-dates/route')
let DATE: typeof import('../src/server/handlers/exam-dates/[id]/route')
let REMINDERS: typeof import('../src/server/handlers/exam-dates/[id]/reminders/route')
let BOARD: typeof import('../src/server/handlers/exams/board/route')

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const dayKey = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10)
const draft = (date: string) => ({
  title: 'Physics final',
  date,
  time: '09:00',
  zoneId: 'UTC',
  profileId: null,
  workspaceId: null,
  notes: '',
  weight: 1,
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  DATES = await import('../src/server/handlers/exam-dates/route')
  DATE = await import('../src/server/handlers/exam-dates/[id]/route')
  REMINDERS = await import('../src/server/handlers/exam-dates/[id]/reminders/route')
  BOARD = await import('../src/server/handlers/exams/board/route')
  owner = await makeTestOwner()
  const workspaceId = db.createWorkspace({
    name: 'Board',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  learnerKey = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'no staff scope',
    scopes: ['automation:read'],
  }).value
})

const json = (method: string, body?: unknown) => ({ method, json: body })

describe('exam reminders follow the date', () => {
  let id: number
  const pendingKeys = async () => {
    const res = await REMINDERS.GET(owner.request(`/api/exam-dates/${id}/reminders`), ctx(id))
    const body = (await res.json()) as { pending: { reminderKey: string; dueAt: string }[] }
    return body.pending
  }

  it('creates the pending rows when the reminder is set', async () => {
    const made = await DATES.POST(
      owner.request('/api/exam-dates', json('POST', { draft: draft(dayKey(60)) })),
    )
    expect(made.status).toBeLessThan(300)
    id = ((await made.json()) as { date: { id: number } }).date.id
    const put = await REMINDERS.PUT(
      owner.request(
        `/api/exam-dates/${id}/reminders`,
        json('PUT', {
          settings: { milestones: [30, 7], morningOf: true, morningTime: '08:00' },
        }),
      ),
      ctx(id),
    )
    expect(put.status).toBe(200)
    expect((await pendingKeys()).map((r) => r.reminderKey).sort()).toEqual([
      'milestone-30',
      'milestone-7',
      'morning-of',
    ])
  })

  it('refuses an unknown milestone', async () => {
    const res = await REMINDERS.PUT(
      owner.request(
        `/api/exam-dates/${id}/reminders`,
        json('PUT', {
          settings: { milestones: [5], morningOf: true, morningTime: '08:00' },
        }),
      ),
      ctx(id),
    )
    expect(res.status).toBe(400)
  })

  it('moves the pending rows when the date moves', async () => {
    const before = Object.fromEntries((await pendingKeys()).map((r) => [r.reminderKey, r.dueAt]))
    const res = await DATE.PATCH(
      owner.request(`/api/exam-dates/${id}`, json('PATCH', { draft: draft(dayKey(70)) })),
      ctx(id),
    )
    expect(res.status).toBeLessThan(300)
    const after = Object.fromEntries((await pendingKeys()).map((r) => [r.reminderKey, r.dueAt]))
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort())
    for (const key of Object.keys(after)) expect(after[key]).not.toBe(before[key])
  })

  it('removes the rows when the exam is deleted', async () => {
    const res = await DATE.DELETE(owner.request(`/api/exam-dates/${id}`, json('DELETE')), ctx(id))
    expect(res.status).toBeLessThan(300)
    const db = await import('@learning-hub/db')
    expect(db.examRemindersRepo.listExamReminders(id, { workspaceId: db.examProfilesRepo.EXAM_WORKSPACE_DEFAULT })).toEqual([])
  })
})

describe('the exam board', () => {
  it('lets the owner read the board', async () => {
    const res = await BOARD.GET(owner.request('/api/exams/board'))
    expect(res.status).toBe(200)
    expect(Array.isArray(((await res.json()) as { exams: unknown[] }).exams)).toBe(true)
  })

  it('refuses a caller without the staff capability, with a named code', async () => {
    const res = await BOARD.GET(
      new Request('http://localhost:3000/api/exams/board', { headers: owner.bearer(learnerKey) }),
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('answers 404 for an exam that is not here', async () => {
    const res = await BOARD.GET(owner.request('/api/exams/board?profileId=999999'))
    expect(res.status).toBe(404)
  })
})
