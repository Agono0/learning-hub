/** Exam-date items and their reminder settings are isolated by the caller workspace. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-dates-ws-')), 'dates.db')

let owner: TestOwner
let store: typeof import('@learning-hub/db')
let DATES: typeof import('../src/server/handlers/exam-dates/route')
let DATE: typeof import('../src/server/handlers/exam-dates/[id]/route')
let REMINDERS: typeof import('../src/server/handlers/exam-dates/[id]/reminders/route')
let sessionA: string
let sessionB: string
let workspaceA: string
let workspaceB: string
let idA: number

const context = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const request = (token: string, path: string, method = 'GET', body?: unknown) => {
  const headers = new Headers({
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
    'sec-fetch-site': 'same-origin',
    cookie: `lh_session=${encodeURIComponent(token)}`,
  })
  if (body !== undefined) headers.set('content-type', 'application/json')
  return new Request(`http://localhost:3000${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const draft = (title: string, date: string) => ({
  draft: { title, date, time: null, zoneId: null, profileId: null, workspaceId: null, notes: '', weight: 1 },
})
const reminderSettings = { settings: { milestones: [7], morningOf: true, morningTime: '08:00' } }

beforeAll(async () => {
  store = await import('@learning-hub/db')
  DATES = await import('../src/server/handlers/exam-dates/route')
  DATE = await import('../src/server/handlers/exam-dates/[id]/route')
  REMINDERS = await import('../src/server/handlers/exam-dates/[id]/reminders/route')
  owner = await makeTestOwner()
  const makeWorkspace = (name: string) => store.createWorkspace({
    name, creatorId: owner.actorId, creatorEmail: 'owner@example.test', creatorLanguage: 'en',
  }).workspaceId
  workspaceA = makeWorkspace('Exam A')
  workspaceB = makeWorkspace('Exam B')
  sessionA = store.createVerifiedSession({ actorId: owner.actorId, kind: 'browser', deviceLabel: 'Exam A', workspaceId: workspaceA }).token
  sessionB = store.createVerifiedSession({ actorId: owner.actorId, kind: 'browser', deviceLabel: 'Exam B', workspaceId: workspaceB }).token
})

describe('exam date workspace boundary', () => {
  it('creates and lists only dates in the caller workspace', async () => {
    const a = await DATES.POST(request(sessionA, '/api/exam-dates', 'POST', draft('Workspace A date', '2027-07-01')))
    const b = await DATES.POST(request(sessionB, '/api/exam-dates', 'POST', draft('Workspace B date', '2027-07-02')))
    expect(a.status).toBe(201)
    expect(b.status).toBe(201)
    idA = ((await a.json()) as { date: { id: number } }).date.id
    const listA = await DATES.GET(request(sessionA, '/api/exam-dates'))
    const listB = await DATES.GET(request(sessionB, '/api/exam-dates'))
    // A response body reads once; each list is read into a value and both assertions use it.
    const titlesA = ((await listA.json()) as { dates: { title: string }[] }).dates.map((date) => date.title)
    const titlesB = ((await listB.json()) as { dates: { title: string }[] }).dates.map((date) => date.title)
    expect(titlesA).toContain('Workspace A date')
    expect(titlesA).not.toContain('Workspace B date')
    expect(titlesB).toContain('Workspace B date')
    expect(titlesB).not.toContain('Workspace A date')
  })

  it('returns not-found and does not mutate another workspace date or reminders', async () => {
    const ownerSettings = { settings: { milestones: [30, 7], morningOf: false, morningTime: '07:45' } }
    const setMine = await REMINDERS.PUT(request(sessionA, `/api/exam-dates/${idA}/reminders`, 'PUT', ownerSettings), context(idA))
    expect(setMine.status).toBe(200)
    const get = await DATE.GET(request(sessionB, `/api/exam-dates/${idA}`), context(idA))
    expect(get.status).toBe(404)
    const reminderGet = await REMINDERS.GET(request(sessionB, `/api/exam-dates/${idA}/reminders`), context(idA))
    expect(reminderGet.status).toBe(404)
    const patch = await DATE.PATCH(request(sessionB, `/api/exam-dates/${idA}`, 'PATCH', draft('stolen title', '2027-07-03')), context(idA))
    expect(patch.status).toBe(404)
    const reminderPut = await REMINDERS.PUT(request(sessionB, `/api/exam-dates/${idA}/reminders`, 'PUT', reminderSettings), context(idA))
    expect(reminderPut.status).toBe(404)
    const deleted = await DATE.DELETE(request(sessionB, `/api/exam-dates/${idA}`, 'DELETE'), context(idA))
    expect(deleted.status).toBe(404)
    expect(store.examDatesRepo.getExamDate(idA, { workspaceId: workspaceA })?.title).toBe('Workspace A date')
    expect(store.examDatesRepo.getExamDate(idA, { workspaceId: workspaceB })).toBeNull()
    expect(store.examRemindersRepo.getExamReminderSettings(idA, { workspaceId: workspaceA })).toEqual(ownerSettings.settings)
    expect(store.examRemindersRepo.listExamReminders(idA, { workspaceId: workspaceA })).toHaveLength(2)
    expect(store.examRemindersRepo.listExamReminders(idA, { workspaceId: workspaceB })).toEqual([])
  })
})
