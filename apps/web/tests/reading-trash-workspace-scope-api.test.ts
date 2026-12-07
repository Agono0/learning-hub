/**
 * The trash belongs to a workspace, and the listing says so (#2353's class at its worst: a route
 * that took no id at all and returned every trashed source on the install).
 *
 * The workspace is a column on `source_trash` (migration 728), written when the source is trashed
 * and filtered in SQL by the listing, so this is not a read of the snapshot JSON.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-trash-scope-')), 's.db')

let owner: TestOwner
let pinnedKey: string
let pinnedWorkspace = ''

let TRASH: typeof import('../src/server/handlers/reading/trash/route')

const asKey = (key: string, path: string, init: RequestInit = {}): Request =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  TRASH = await import('../src/server/handlers/reading/trash/route')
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

describe('the trash listing', () => {
  it('shows the entry to the workspace it belongs to and hides it from another', async () => {
    const db = await import('@learning-hub/db')
    const doomed = db.createSource({ title: 'Doomed', content: 'gone soon' }).id
    const entry = db.trashSource(doomed, { workspaceId: 'local' })
    expect(entry?.workspaceId).toBe('local')

    const mine = (await (await TRASH.GET(owner.request('/api/reading/trash'))).json()) as {
      sources: { id: number; sourceId: number; workspaceId: string }[]
    }
    expect(mine.sources.find((row) => row.sourceId === doomed)?.workspaceId).toBe('local')

    const theirs = (await (
      await TRASH.GET(asKey(pinnedKey, '/api/reading/trash'))
    ).json()) as { sources: { sourceId: number }[] }
    expect(theirs.sources.some((row) => row.sourceId === doomed)).toBe(false)
  })

  it('refuses a purge and a restore from another workspace, as it refuses an unknown id', async () => {
    const db = await import('@learning-hub/db')
    const doomed = db.createSource({ title: 'Kept', content: 'still here' }).id
    const entry = db.trashSource(doomed, { workspaceId: 'local' })
    expect(entry).toBeTruthy()

    // A purge asks `content.delete`, which no scope in `SCOPE_CAPABILITIES` grants, so a key is
    // refused before the row is read: deleting for good is not something a standing credential does.
    // The row scoping below is asserted on the restore, which a key holding `content.edit` reaches.
    const purge = await TRASH.DELETE(
      asKey(pinnedKey, `/api/reading/trash?id=${entry!.id}`),
    )
    expect(purge.status).toBe(403)
    expect(((await purge.json()) as { code?: string }).code).toBe('capability_missing')
    const restore = await TRASH.POST(
      asKey(pinnedKey, '/api/reading/trash', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ restoreTrashId: entry!.id }),
      }),
    )
    expect(restore.status).toBe(404)

    const mine = (await (await TRASH.GET(owner.request('/api/reading/trash'))).json()) as {
      sources: { id: number }[]
    }
    expect(mine.sources.some((row) => row.id === entry!.id)).toBe(true)
  })

  it('purges the caller own entry', async () => {
    const db = await import('@learning-hub/db')
    const doomed = db.createSource({ title: 'Mine to purge', content: 'gone' }).id
    const entry = db.trashSource(doomed, { workspaceId: 'local' })
    const res = await TRASH.DELETE(owner.request(`/api/reading/trash?id=${entry!.id}`, { method: 'DELETE' }))
    expect(res.status).toBe(200)
    const mine = (await (await TRASH.GET(owner.request('/api/reading/trash'))).json()) as {
      sources: { id: number }[]
    }
    expect(mine.sources.some((row) => row.id === entry!.id)).toBe(false)
  })
})
