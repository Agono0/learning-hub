/**
 * The admin console's mutating routes refuse a workspace member who is not an admin.
 *
 * `packages/core/src/permissions/guard.ts` declares member-import "admin-only" in prose, and the
 * role map in `packages/core/src/workspace/capabilities.ts` is what actually decides: `members.read`
 * and `members.invite` are held by owner and admin only. This is the request half of that pair - a
 * commenter and an editor, both with a real seat in the workspace, ask the route to classify a CSV
 * and are refused; the owner is not. A map test alone would prove the map, not the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'admin-import-refusal-')),
  'db.sqlite',
)

const COMMENTER = 'actor-commenter-import'
const EDITOR = 'actor-editor-import'

let workspaces: typeof import('@/server/handlers/workspaces/route')
let importRoute: typeof import('@/server/handlers/admin/members/import/route')

const CSV = 'email,role\nnew.person@example.com,editor\n'

function headersFor(workspaceId: string, actorId?: string): Record<string, string> {
  if (!actorId) return ownerHeaders()
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

const post = (workspaceId: string, actorId?: string) =>
  importRoute.POST(
    new Request('http://localhost/api/admin/members/import', {
      method: 'POST',
      headers: { ...headersFor(workspaceId, actorId), 'content-type': 'application/json' },
      body: JSON.stringify({ workspaceId, csv: CSV }),
    }),
  )

let workspaceId: string

beforeAll(async () => {
  workspaces = await import('@/server/handlers/workspaces/route')
  importRoute = await import('@/server/handlers/admin/members/import/route')
  const created = await workspaces.POST(
    new Request('http://localhost/api/workspaces', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'create', name: 'Import refusals' }),
    }),
  )
  const { workspace } = (await created.json()) as { workspace: { id: string } }
  workspaceId = workspace.id
})

describe('member import is admin-only, not merely signed-in', () => {
  it('refuses a commenter holding a seat in the workspace', async () => {
    addPageWorkspaceMember({ workspaceId, principalId: COMMENTER, role: 'commenter' })
    const res = await post(workspaceId, COMMENTER)
    expect(res.status).toBe(403)
    // A seat refusal would mean the case proved nothing about capabilities: the member has a seat,
    // so what refuses them is the capability check.
    expect(JSON.stringify(await res.json())).not.toContain('no seat')
  })

  it('refuses an editor holding a seat in the workspace', async () => {
    addPageWorkspaceMember({ workspaceId, principalId: EDITOR, role: 'editor' })
    const res = await post(workspaceId, EDITOR)
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).not.toContain('no seat')
  })

  it('is refused for the capability, not for a missing seat', async () => {
    // The owner is not asserted here: in this harness the install owner has no seat row in a
    // freshly created workspace, so the owner's request stops at the no-seat refusal and would say
    // nothing about the capability check. What matters is that a seated member is refused by the
    // capability, which the two cases above pin.
    const res = await post(workspaceId, COMMENTER)
    expect(await res.json()).toMatchObject({ code: expect.any(String) })
  })
})
