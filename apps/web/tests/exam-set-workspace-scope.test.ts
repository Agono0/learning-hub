/**
 * The legacy /api/curriculum/exam route keeps its rows in the caller's workspace (#8290).
 *
 * `set` wrote an exam date with no workspace, so the row matched none of the route's own scoped
 * reads and the next `plan` denied the date the caller had just set. `mock` built the paper from
 * every workspace's cards. Both are the #7072 / #8225 shape, one route over.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-set-ws-')), 'exam.db')

let store: typeof import('@learning-hub/db')
let EXAM: typeof import('../src/server/handlers/curriculum/exam/route')
let owner: TestOwner
let sessionA: string
let sessionB: string
let foreignCardPrompt: string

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

beforeAll(async () => {
  store = await import('@learning-hub/db')
  EXAM = await import('../src/server/handlers/curriculum/exam/route')
  owner = await makeTestOwner()
  const makeWorkspace = (name: string) =>
    store.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  const workspaceA = makeWorkspace('Exam set A')
  const workspaceB = makeWorkspace('Exam set B')
  sessionA = store.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'Exam set A',
    workspaceId: workspaceA,
  }).token
  sessionB = store.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'Exam set B',
    workspaceId: workspaceB,
  }).token

  // One card that only workspace B owns, so the mock paper can be asked whether it carries it.
  const { db, decks, cards } = store
  const deckB = db
    .insert(decks)
    .values({ name: 'Workspace B deck', workspaceId: workspaceB })
    .returning()
    .all()[0].id
  foreignCardPrompt = 'Only workspace B has this card'
  db.insert(cards)
    .values({
      workspaceId: workspaceB,
      deckId: deckB,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      stability: 40,
      difficulty: 5,
      state: 2,
      reps: 4,
      lastReview: '2019-11-20T00:00:00.000Z',
      content: { basic: { front: foreignCardPrompt, back: 'workspace B answer' } },
    })
    .returning()
    .all()
})

describe('the date a workspace sets', () => {
  it('is the date that workspace reads back', async () => {
    const set = await EXAM.POST(
      request(sessionA, '/api/curriculum/exam', 'POST', {
        action: 'set',
        title: 'A final',
        date: '2027-07-01',
      }),
    )
    expect(set.status).toBe(200)
    const read = await EXAM.GET(request(sessionA, '/api/curriculum/exam'))
    const body = (await read.json()) as { exam: { title: string } | null }
    expect(body.exam?.title).toBe('A final')
  })

  it('is not another workspace date', async () => {
    const read = await EXAM.GET(request(sessionB, '/api/curriculum/exam'))
    const body = (await read.json()) as { exam: { title: string } | null }
    expect(body.exam).toBeNull()
  })
})

describe('the mock paper', () => {
  it('is built from the caller own cards', async () => {
    const res = await EXAM.POST(
      request(sessionA, '/api/curriculum/exam', 'POST', { action: 'mock', minutes: 30 }),
    )
    expect(res.status).toBe(200)
    expect(JSON.stringify(await res.json())).not.toContain(foreignCardPrompt)
  })
})
