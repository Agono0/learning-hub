/** A reader-document's persisted page order follows its source workspace. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reader-order-ws-')), 'r.db')

let owner: TestOwner
let keyA: string
let keyB: string
let sourceA: number
let sourceB: number
let ORDER: typeof import('../src/server/handlers/reader/documents/[id]/pages/[page]/order/route')

const ctx = (id: number, page = 1) => ({
  params: Promise.resolve({ id: String(id), page: String(page) }),
})
const keyRequest = (key: string, path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
const json = (body: unknown): RequestInit => ({
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const workspaceA = db.createWorkspace({
    name: 'Reader A',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const workspaceB = db.createWorkspace({
    name: 'Reader B',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const key = (workspaceId: string, label: string) => db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label,
    scopes: ['page:read', 'page:write'],
  }).value
  keyA = key(workspaceA, 'reader A')
  keyB = key(workspaceB, 'reader B')
  sourceA = db.createSource({
    title: 'A document', content: 'A text', workspaceId: workspaceA,
  }).id
  sourceB = db.createSource({
    title: 'B document', content: 'B text', workspaceId: workspaceB,
  }).id
  db.pdfReadingOrderRepo.putPageReadingOrder({
    documentId: String(sourceB), page: 1, blockIds: ['b1', 'b2'],
  })
  ORDER = await import('../src/server/handlers/reader/documents/[id]/pages/[page]/order/route')
})

it('returns not-found for foreign page-order reads and writes while preserving same-workspace access', async () => {
  const ownRead = await ORDER.GET(
    keyRequest(keyB, `/api/reader/documents/${sourceB}/pages/1/order`),
    ctx(sourceB),
  )
  expect(ownRead.status).toBe(200)
  expect(((await ownRead.json()) as { current: { blockIds: string[] } }).current.blockIds)
    .toEqual(['b1', 'b2'])

  const foreignRead = await ORDER.GET(
    keyRequest(keyA, `/api/reader/documents/${sourceB}/pages/1/order`),
    ctx(sourceB),
  )
  expect(foreignRead.status).toBe(404)

  const foreignWrite = await ORDER.PUT(
    keyRequest(keyA, `/api/reader/documents/${sourceB}/pages/1/order`, json({ blockIds: ['stolen'] })),
    ctx(sourceB),
  )
  expect(foreignWrite.status).toBe(404)

  const foreignUndo = await ORDER.PUT(
    keyRequest(keyA, `/api/reader/documents/${sourceB}/pages/1/order`, json({ undo: true })),
    ctx(sourceB),
  )
  expect(foreignUndo.status).toBe(404)

  const stillOwn = await ORDER.GET(
    keyRequest(keyB, `/api/reader/documents/${sourceB}/pages/1/order`),
    ctx(sourceB),
  )
  expect(((await stillOwn.json()) as { current: { blockIds: string[] } }).current.blockIds)
    .toEqual(['b1', 'b2'])

  const aRead = await ORDER.GET(
    keyRequest(keyA, `/api/reader/documents/${sourceA}/pages/1/order`),
    ctx(sourceA),
  )
  expect(aRead.status).toBe(200)
})
