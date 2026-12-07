/** A read-only key sees due exam reminders from its own workspace only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-dispatch-ws-')), 'r.db')

let owner: TestOwner
let keyA: string
let DISPATCH: typeof import('../src/server/handlers/exam-dates/reminders/dispatch/route')

function keyRequest(key: string, path: string): Request {
  return new Request(`http://localhost:3000${path}`, {
    headers: owner.bearer(key),
  })
}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const workspaceA = db.createWorkspace({
    name: 'Reminder A',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const workspaceB = db.createWorkspace({
    name: 'Reminder B',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  keyA = db.apiKeysRepo.createApiKey({
    workspaceId: workspaceA,
    principalId: owner.actorId,
    label: 'read-only viewer A',
    scopes: ['deck:read'],
  }).value

  const now = new Date(Date.now() - 60_000).toISOString()
  const dateA = db.getDb().insert(db.examDates).values({
    title: 'A private exam', date: '2026-12-20', time: '09:00', zoneId: 'UTC',
    profileId: null, workspaceId: workspaceA, notes: '', weight: 1, archivedAt: null,
    createdAt: now,
  }).returning({ id: db.examDates.id }).get().id
  const dateB = db.getDb().insert(db.examDates).values({
    title: 'B private exam', date: '2026-12-21', time: '10:00', zoneId: 'UTC',
    profileId: null, workspaceId: workspaceB, notes: '', weight: 1, archivedAt: null,
    createdAt: now,
  }).returning({ id: db.examDates.id }).get().id
  for (const examDateId of [dateA, dateB]) {
    db.getDb().insert(db.examDateReminders).values({
      examDateId,
      reminderKey: 'milestone-7',
      kind: 'milestone',
      daysBefore: 7,
      dueAt: now,
      daysLeft: 7,
      examTime: '09:00',
      state: 'pending',
      decision: null,
      createdAt: now,
      updatedAt: now,
    }).run()
  }
  DISPATCH = await import('../src/server/handlers/exam-dates/reminders/dispatch/route')
})

it('returns only due reminders whose exam date belongs to the key workspace', async () => {
  const response = await DISPATCH.GET(keyRequest(keyA, '/api/exam-dates/reminders/dispatch'))
  expect(response.status).toBe(200)
  const body = (await response.json()) as { due: { examDateId: number; examTitle: string }[] }
  expect(body.due).toHaveLength(1)
  expect(body.due[0]?.examTitle).toBe('A private exam')
})
