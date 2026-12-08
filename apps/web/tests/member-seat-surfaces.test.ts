/**
 * A member seat reaches the workspace surfaces that scope their own reads, and is refused the admin
 * ones (#6794). Decks and notes read through `sameDeckWorkspace` and `writeScope`, so a member's
 * rows are the workspace's rows; the routes that read install-wide rows are deliberately not in
 * this change.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-seat-')), 'db.sqlite')

let W = ''
let token = ''
let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  decks: typeof import('@/server/handlers/decks/route')
  notes: typeof import('@/server/handlers/notes/route')
  adminMembers: typeof import('@/server/handlers/admin/members/route')
}

const get = (path: string, who: 'owner' | 'member') =>
  new Request(`http://localhost/api/${path}`, {
    method: 'GET',
    headers:
      who === 'owner'
        ? ownerHeaders()
        : {
            cookie: `lh_session=${encodeURIComponent(token)}`,
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
          },
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    decks: await import('@/server/handlers/decks/route'),
    notes: await import('@/server/handlers/notes/route'),
    adminMembers: await import('@/server/handlers/admin/members/route'),
  }
  W = (
    await (
      await H.workspaces.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...ownerHeaders() },
          body: JSON.stringify({ action: 'create', name: 'W1' }),
        }),
      )
    ).json()
  ).workspace.id as string
  addPageWorkspaceMember({ workspaceId: W, principalId: 'actor-editor', role: 'editor' })
  token = issueMemberSession({ workspaceId: W, principalId: 'actor-editor' }).token
})

describe('the member seat', () => {
  it('reaches the decks and notes reads', async () => {
    expect((await H.decks.GET(get('decks', 'member'))).status).toBe(200)
    expect((await H.notes.GET(get('notes', 'member'))).status).toBe(200)
  })

  it('is refused an admin surface, and the refusal says which one', async () => {
    const res = await H.adminMembers.GET(get(`admin/members?workspaceId=${W}`, 'member'))
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('not_owner')
  })

  it('leaves the owner on both', async () => {
    expect((await H.decks.GET(get('decks', 'owner'))).status).toBe(200)
    expect((await H.adminMembers.GET(get(`admin/members?workspaceId=${W}`, 'owner'))).status).toBe(200)
  })
})
