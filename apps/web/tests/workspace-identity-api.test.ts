/**
 * The tenant workspace's name (WIC-001, spec 15.56).
 *
 * The rule this file pins is the one the route holds by what it does not write: a rename changes
 * the name and leaves the slug alone, and a caller that sends a slug is refused rather than
 * ignored. The audit entry carries the name before and after, because a rename entry with only the
 * new value cannot answer the question the log exists for.
 */
import { beforeAll, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorkspace, getDb, listWorkspaceAudit, workspaces } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { OwnerRequest as Request, makeTestOwner, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ws-identity-')), 'identity.db')

const url = (p: string) => `http://localhost${p}`

let identity: typeof import('@/server/handlers/admin/workspace/identity/route')

const patch = (workspaceId: string, body: unknown) =>
  new Request(url(`/api/admin/workspace/identity?workspaceId=${encodeURIComponent(workspaceId)}`), {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...ownerHeaders() },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  await makeTestOwner()
  identity = await import('@/server/handlers/admin/workspace/identity/route')
})

it('renames the workspace, keeps the address, and answers what a rename reaches', async () => {
  createWorkspace({
    name: 'Night school',
    slug: 'night-school',
    creatorId: 'owner-1',
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  })
  const workspace = getDb()
    .select()
    .from(workspaces)
    .where(eq(workspaces.slug, 'night-school'))
    .get()!

  const renamed = await identity.PATCH(patch(workspace.id, { name: 'Night classes' }))
  expect(renamed.status).toBe(200)
  const body = await renamed.json()

  // The name changed and the address did not: that is WIC-001 rule 2, held by what was not written.
  expect(body.workspace.name).toBe('Night classes')
  expect(body.workspace.slug).toBe('night-school')
  expect(body.identity.slug).toBe('night-school')
  // WIC-001 rule 4: no icon shows a mark made from the name.
  expect(body.identity.mark).toBe('NC')
  // WIC-001 rule 2, said where the field is.
  expect(body.identity.nameVersusSlugNote).toContain('slug')
  // WIC-003: live surfaces follow the name; issued documents are not rewritten.
  expect(body.identity.reach.liveSurfaces).toContain('workspace picker')
  expect(body.identity.reach.documentsRewritten).toBe(false)
  // WIC-002 rule 5: never on respondent-facing pages.
  expect(body.identity.showsOnRespondentPages).toBe(false)

  // The audit carries the name before and after, not just the new one.
  const entry = listWorkspaceAudit(workspace.id).find(
    (row) => row.action === 'workspace.settings.changed',
  )
  expect(entry).toBeTruthy()
  expect(JSON.stringify(entry?.oldValue)).toContain('Night school')
  expect(JSON.stringify(entry?.newValue)).toContain('Night classes')
})

it('refuses a slug in the body and a blank name, and never writes the slug', async () => {
  createWorkspace({
    name: 'Evening',
    slug: 'evening',
    creatorId: 'owner-1',
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  })
  const workspace = getDb().select().from(workspaces).where(eq(workspaces.slug, 'evening')).get()!

  // A field that would be ignored elsewhere is a refusal here, so nobody learns it worked.
  expect((await identity.PATCH(patch(workspace.id, { name: 'Later', slug: 'later' }))).status).toBe(
    400,
  )
  expect((await identity.PATCH(patch(workspace.id, { name: '   ' }))).status).toBe(400)
  expect((await identity.PATCH(patch(workspace.id, { name: 'x'.repeat(81) }))).status).toBe(400)
  expect((await identity.PATCH(patch(workspace.id, { name: 'Later' }))).status).toBe(200)

  const after = await (await identity.PATCH(patch(workspace.id, { name: 'Later still' }))).json()
  expect(after.workspace.slug).toBe('evening')
})
