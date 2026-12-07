/** Form IDs resolve only inside the key's pinned workspace. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-forms-ws-')), 'db.sqlite')
let owner: TestOwner
let homeKey: string
let otherKey: string
let formId: string
let H: typeof import('../src/server/handlers/forms/[id]/route')

const request = (key: string, path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000/api/${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
const patch = (body: unknown) => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const tenant = (name: string) => db.createWorkspace({
    name, creatorId: owner.actorId, creatorEmail: 'owner@example.test', creatorLanguage: 'en',
  }).workspaceId
  const A = tenant('Forms A')
  const B = tenant('Forms B')
  homeKey = mintRestrictedKey(owner, { workspaceId: A, scopes: ['form:write'], label: 'forms A' }).value
  otherKey = mintRestrictedKey(owner, { workspaceId: B, scopes: ['form:write'], label: 'forms B' }).value
  formId = db.createForm({
    databaseId: 'forms-db', workspaceId: B, ownerId: owner.actorId, title: 'B private form', settings: {},
  }).id
  H = await import('../src/server/handlers/forms/[id]/route')
})

it('returns not-found for a form in B and refuses the write without changing it', async () => {
  const read = await H.GET(request(homeKey, `forms/${formId}`))
  expect(read.status).toBe(404)
  const write = await H.PATCH(request(homeKey, `forms/${formId}`, patch({ title: 'A overwrite' })))
  expect(write.status).toBe(404)
  const db = await import('@learning-hub/db')
  expect(db.getForm(formId)?.title).toBe('B private form')
  expect((await H.GET(request(otherKey, `forms/${formId}`))).status).toBe(200)
})
