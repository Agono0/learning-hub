/**
 * A source is written into the caller's workspace.
 *
 * Every `createSource` call in the reading handlers passed no workspace, so the row took the schema
 * default `'local'` whatever the caller's key was pinned to. A key pinned to a workspace created
 * rows outside it, and the row kept that workspace afterwards - nothing rewrites the column.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-source-write-')), 's.db')

let owner: TestOwner
let pinnedKey: string
let pinnedWorkspace = ''
let READING: typeof import('../src/server/handlers/reading/route')

const asKey = (key: string, path: string, init: RequestInit = {}): Request =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })

const paste = (title: string): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ title, content: 'body text long enough to be a source' }),
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  READING = await import('../src/server/handlers/reading/route')
  owner = await makeTestOwner()
  pinnedWorkspace = db.createWorkspace({
    name: 'Tenant',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pinnedKey = db.apiKeysRepo.createApiKey({
    workspaceId: pinnedWorkspace,
    principalId: owner.actorId,
    label: 'pinned to tenant',
    scopes: ['page:read', 'page:write'],
  }).value
})

describe('a key pinned to a workspace', () => {
  it('creates the pasted source in that workspace, not in the install default', async () => {
    const db = await import('@learning-hub/db')
    const res = await READING.POST(asKey(pinnedKey, '/api/reading', paste('Pinned paste')))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { source: { id: number; workspaceId?: string } }
    // The row is in the pinned workspace, so that is the scope the read asks for.
    const row = db.getSource(body.source.id, { workspaceId: pinnedWorkspace })
    expect(row?.workspaceId).toBe(pinnedWorkspace)
  })

  it('leaves the owner session on the install default', async () => {
    const db = await import('@learning-hub/db')
    const res = await READING.POST(
      owner.request('/api/reading', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Owner paste', content: 'body text long enough to be a source' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { source: { id: number } }
    expect(db.getSource(body.source.id, { workspaceId: 'local' })?.workspaceId).toBe('local')
  })
})
