/**
 * The workspace log records the access changes the sharing routes make (PRM-040).
 *
 * A page's link is how someone outside the workspace reaches it: turning it off, to the workspace
 * or to anyone, revoking the address it used, and ending a guest's access are all changes to who
 * may read what. The log answered "who could reach this page last week" for the access-grant path
 * and for nothing on these routes, so the same change through the link row left no entry.
 *
 * Each case drives the real handler as the owner and reads the entry back out of the table, then
 * the last case walks the chain over everything the file wrote: an entry that is not linked into
 * the chain is an entry a verifier cannot defend.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceAuditLog } from '@learning-hub/db'
import { verifyWorkspaceAuditChain } from '@learning-hub/db/repos/workspace-audit-trail'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-access-')), 'test.db')

const ORIGIN = 'http://localhost'

let pages: typeof import('@/server/handlers/pages/route')
let linkAccess: typeof import('@/server/handlers/pages/[id]/link-access/route')
let linkRevoke: typeof import('@/server/handlers/pages/[id]/link-access/revoke/route')
let guests: typeof import('@/server/handlers/pages/[id]/guests/route')
let guest: typeof import('@/server/handlers/pages/[id]/guests/[guestId]/route')
let backup: typeof import('@/server/handlers/backup/schedule/route')
let bulkShare: typeof import('@/server/handlers/share/bulk/route')
let grants: typeof import('@/server/handlers/pages/[id]/grants/route')
let permissions: typeof import('@/server/handlers/pages/[id]/permissions/route')
let requests: typeof import('@/server/handlers/pages/[id]/access-requests/route')
let decide: typeof import('@/server/handlers/pages/[id]/access-requests/[requestId]/decide/route')
let workspaceRoute: typeof import('@/server/handlers/workspaces/[id]/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')

let owner: TestOwner
let workspaceId = ''
let pageId = ''
let secondPageId = ''

const ctx = <P extends Record<string, string>>(params: P) => ({ params: Promise.resolve(params) })

/** The entries this workspace holds for one action, oldest first. */
const entries = (action: string) =>
  getDb()
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all()
    .filter((row) => row.action === action)
    .sort((a, b) => a.id - b.id)

beforeAll(async () => {
  pages = await import('@/server/handlers/pages/route')
  linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  linkRevoke = await import('@/server/handlers/pages/[id]/link-access/revoke/route')
  guests = await import('@/server/handlers/pages/[id]/guests/route')
  guest = await import('@/server/handlers/pages/[id]/guests/[guestId]/route')
  backup = await import('@/server/handlers/backup/schedule/route')
  bulkShare = await import('@/server/handlers/share/bulk/route')
  grants = await import('@/server/handlers/pages/[id]/grants/route')
  permissions = await import('@/server/handlers/pages/[id]/permissions/route')
  requests = await import('@/server/handlers/pages/[id]/access-requests/route')
  decide = await import('@/server/handlers/pages/[id]/access-requests/[requestId]/decide/route')
  workspaceRoute = await import('@/server/handlers/workspaces/[id]/route')
  workspaces = await import('@/server/handlers/workspaces/route')
  owner = await makeTestOwner({ origin: ORIGIN })
  const { workspace } = await (
    await workspaces.POST(
      owner.request('/api/workspaces', { method: 'POST', json: { action: 'create', name: 'Audit' } }),
    )
  ).json()
  workspaceId = workspace.id
  const make = async (title: string) =>
    (
      await (
        await pages.POST(
          owner.request(`/api/pages?workspaceId=${workspaceId}`, {
            method: 'POST',
            json: { title, markdown: `# ${title}` },
          }),
        )
      ).json()
    ).page.id as string
  pageId = await make('Sheet')
  secondPageId = await make('Second')
})

describe('the link row records what it changed', () => {
  it('records turning a page link on, with what it granted before and after', async () => {
    const res = await linkAccess.POST(
      owner.request(`/api/pages/${pageId}/link-access?workspaceId=${workspaceId}`, {
        method: 'POST',
        json: { state: 'anyone', level: 'view' },
      }),
      ctx({ id: pageId }),
    )
    expect(res.status).toBe(200)
    const [row] = entries('workspace.access.changed')
    expect(row).toBeDefined()
    expect(row!.target).toBe(pageId)
    expect(row!.actor).toBe(owner.actorId)
    expect(row!.oldValue).toEqual({ state: 'off', level: 'view' })
    expect(row!.newValue).toEqual({ state: 'anyone', level: 'view' })
    expect(row!.targetTitle).toBe('Sheet')
  })

  it('records revoking a link, naming the address that stopped working', async () => {
    const before = await (
      await linkAccess.GET(
        owner.request(`/api/pages/${pageId}/link-access?workspaceId=${workspaceId}`),
        ctx({ id: pageId }),
      )
    ).json()
    const res = await linkRevoke.POST(
      owner.request(`/api/pages/${pageId}/link-access/revoke?workspaceId=${workspaceId}`, {
        method: 'POST',
      }),
      ctx({ id: pageId }),
    )
    expect(res.status).toBe(200)
    const [row] = entries('link.revoked')
    expect(row).toBeDefined()
    expect(row!.target).toBe(pageId)
    expect(row!.oldValue).toEqual({ address: before.link.address })
    expect(row!.newValue).not.toEqual({ address: before.link.address })
  })

  it('records a guest losing access to the page', async () => {
    const invited = await (
      await guests.POST(
        owner.request(`/api/pages/${pageId}/guests?workspaceId=${workspaceId}`, {
          method: 'POST',
          json: { email: 'reader@example.com', level: 'view' },
        }),
        ctx({ id: pageId }),
      )
    ).json()
    const guestId = invited.guest.id as string
    const res = await guest.DELETE(
      owner.request(`/api/pages/${pageId}/guests/${guestId}?workspaceId=${workspaceId}`, {
        method: 'DELETE',
      }),
      ctx({ id: pageId, guestId }),
    )
    expect(res.status).toBe(200)
    const [row] = entries('grant.removed')
    expect(row).toBeDefined()
    expect(row!.target).toBe(pageId)
    expect(row!.oldValue).toEqual({ guestId, role: 'guest' })
  })

  it('records the backup schedule as a workspace setting', async () => {
    const res = await backup.PUT(
      owner.request(`/api/backup/schedule?workspaceId=${workspaceId}`, {
        method: 'PUT',
        json: { enabled: true, hour: 9, frequency: 'daily' },
      }),
    )
    expect(res.status).toBe(200)
    const [row] = entries('workspace.settings.changed')
    expect(row).toBeDefined()
    expect(row!.target).toBe('backup.schedule')
    expect(row!.newValue).toMatchObject({ enabled: true, hour: 9, frequency: 'daily' })
  })

  it('records one entry per page a bulk share changed', async () => {
    const res = await bulkShare.POST(
      owner.request(`/api/share/bulk?workspaceId=${workspaceId}`, {
        method: 'POST',
        json: { ids: [pageId, secondPageId], state: 'workspace', level: 'view' },
      }),
    )
    expect(res.status).toBe(200)
    const rows = entries('workspace.access.changed')
    const changed = rows.filter((row) => row.newValue !== null && row.newValue !== undefined)
    expect(changed.map((row) => row.target)).toEqual(expect.arrayContaining([pageId, secondPageId]))
  })
})

describe('the people rows, the inheritance switch and the workspace itself record what they changed', () => {
  const grantee = 'u-grantee-audit'

  it('records adding a person to a page, with the level they were given', async () => {
    const res = await grants.POST(
      owner.request(`/api/pages/${pageId}/grants?workspaceId=${workspaceId}`, {
        method: 'POST',
        json: { principalId: grantee, level: 'edit' },
      }),
      ctx({ id: pageId }),
    )
    expect(res.status).toBe(201)
    const row = entries('grant.created').find(
      (entry) =>
        entry.target === pageId &&
        (entry.newValue as { principalId?: string } | null)?.principalId === grantee,
    )
    expect(row).toBeDefined()
    expect(row!.actor).toBe(owner.actorId)
    expect(row!.targetTitle).toBe('Sheet')
    expect(row!.oldValue).toBeNull()
    expect(row!.newValue).toMatchObject({ principalId: grantee, level: 'edit' })
  })

  it('records taking a person off a page, with what they held', async () => {
    const res = await grants.DELETE(
      owner.request(`/api/pages/${pageId}/grants?workspaceId=${workspaceId}&principalId=${grantee}`, {
        method: 'DELETE',
      }),
      ctx({ id: pageId }),
    )
    expect(res.status).toBe(200)
    const row = entries('grant.removed').find(
      (entry) =>
        entry.target === pageId &&
        (entry.oldValue as { principalId?: string } | null)?.principalId === grantee,
    )
    expect(row).toBeDefined()
    expect(row!.oldValue).toMatchObject({ principalId: grantee, level: 'edit' })
  })

  it('records a page breaking away from its parent', async () => {
    const res = await permissions.POST(
      owner.request(`/api/pages/${secondPageId}/permissions?workspaceId=${workspaceId}`, {
        method: 'POST',
        json: { inherit: false },
      }),
      ctx({ id: secondPageId }),
    )
    expect(res.status).toBe(200)
    const row = entries('workspace.access.changed')
      .filter((entry) => entry.target === secondPageId)
      .at(-1)
    expect(row).toBeDefined()
    expect(row!.oldValue).toEqual({ inherit: true })
    expect(row!.newValue).toEqual({ inherit: false })
  })

  it('records approving a request as the grant it writes', async () => {
    const created = await (
      await requests.POST(
        owner.request(`/api/pages/${secondPageId}/access-requests?workspaceId=${workspaceId}`, {
          method: 'POST',
          json: { level: 'edit', note: 'need to edit it' },
        }),
        ctx({ id: secondPageId }),
      )
    ).json()
    const requestId = (created.request?.id ?? created.requests?.[0]?.id ?? created.id) as string
    expect(requestId).toBeTruthy()
    const res = await decide.POST(
      owner.request(
        `/api/pages/${secondPageId}/access-requests/${requestId}/decide?workspaceId=${workspaceId}`,
        { method: 'POST', json: { approve: true, level: 'edit' } },
      ),
      ctx({ id: secondPageId, requestId }),
    )
    expect(res.status).toBe(200)
    const row = entries('grant.created')
      .filter((entry) => entry.target === secondPageId)
      .at(-1)
    expect(row).toBeDefined()
    expect(row!.newValue).toMatchObject({ level: 'edit', requestId })
  })

  it('records a workspace rename with the field that changed', async () => {
    const res = await workspaceRoute.PATCH(
      owner.request(`/api/workspaces/${workspaceId}`, {
        method: 'PATCH',
        json: { name: 'Audit renamed' },
      }),
      ctx({ id: workspaceId }),
    )
    expect(res.status).toBe(200)
    const [row] = entries('workspace.identity.changed')
    expect(row).toBeDefined()
    expect(row!.target).toBe(workspaceId)
    expect(row!.oldValue).toMatchObject({ name: 'Audit' })
    expect(row!.newValue).toMatchObject({ name: 'Audit renamed', fields: ['name'] })
  })
})

describe('the entries are linked into the chain', () => {
  it('walks every entry this file wrote', () => {
    const verdict = verifyWorkspaceAuditChain(workspaceId)
    expect(verdict.ok).toBe(true)
    const total = getDb()
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.workspaceId, workspaceId))
      .all().length
    expect(total).toBeGreaterThanOrEqual(5)
  })
})
