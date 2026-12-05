/**
 * /api/backup/due's seat (spec 04 PGS-341).
 *
 * The route ran a workspace's due schedules for any caller who could read it: `pageScope`'s default
 * need is `content.read`, and a viewer holds that, so a read-only member's POST started the run and
 * was answered 200. The cron's path is a key, whose reach `pageScope` bounds by the scopes it was
 * minted with (PRM-004), so only the member seat is narrowed here.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-backup-seat-')), 'api.db')

type Route = typeof import('@/server/handlers/backup/due/route')
let H: Route
let workspaceId = ''
let ownerCookie = ''
let ownerActorId = ''

const post = (headers: Record<string, string>) =>
  new Request(`http://localhost/api/backup/due?workspaceId=${workspaceId}`, {
    method: 'POST',
    headers: { host: 'localhost', 'sec-fetch-site': 'same-origin', ...headers },
  })

beforeAll(async () => {
  H = await import('@/server/handlers/backup/due/route')
  const { makeTestOwner } = await import('./helpers/principal')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const owner = await makeTestOwner()
  ownerCookie = owner.cookie
  ownerActorId = owner.actorId
  const res = await workspaces.POST(
    new Request('http://localhost/api/workspaces', {
      method: 'POST',
      headers: {
        cookie: owner.cookie,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ action: 'create', name: 'Due' }),
    }),
  )
  workspaceId = ((await res.json()) as { workspace: { id: string } }).workspace.id
})

describe('POST /api/backup/due', () => {
  it('refuses an anonymous caller before it reads the workspace', async () => {
    expect((await H.POST(post({}))).status).toBe(401)
  })

  it('lets the owner run the workspace schedules', async () => {
    const res = await H.POST(post({ cookie: ownerCookie }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('refuses a member whose seat in the workspace is read-only', async () => {
    const db = await import('@learning-hub/db')
    const viewer = db.createVerifiedSession({
      actorId: 'a-viewer',
      kind: 'browser',
      deviceLabel: 'v',
    })
    db.addPageWorkspaceMember({ workspaceId, principalId: 'a-viewer', role: 'viewer' })
    const res = await H.POST(post({ cookie: `lh_session=${encodeURIComponent(viewer.token)}` }))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code: string }).code).toBe('read_only')
  })

  it('lets a member who may write in the workspace run them', async () => {
    const db = await import('@learning-hub/db')
    const editor = db.createVerifiedSession({
      actorId: 'an-editor',
      kind: 'browser',
      deviceLabel: 'e',
    })
    db.addPageWorkspaceMember({ workspaceId, principalId: 'an-editor', role: 'editor' })
    const res = await H.POST(post({ cookie: `lh_session=${encodeURIComponent(editor.token)}` }))
    expect(res.status).toBe(200)
  })

  it('still admits the cron, which presents a write-scoped key', async () => {
    const db = await import('@learning-hub/db')
    const key = db.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: ownerActorId,
      label: 'backup cron',
      scopes: ['page:write'],
    }).value
    const res = await H.POST(post({ authorization: `Bearer ${key}` }))
    expect(res.status).toBe(200)
  })
})
