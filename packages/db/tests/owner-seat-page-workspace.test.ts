/**
 * The owner holds a seat in every workspace on the install, and page workspaces are workspaces:
 * every page route scopes by a `page_workspaces` id, so a seat check that only knew the tenant
 * table refused the owner their own pages. Anyone who is not the owner still needs a member row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

let db: typeof import('../src/index')

beforeAll(async () => {
  db = await import('../src/index')
  await db.initDb({ path: join(mkdtempSync(join(tmpdir(), 'seat-')), 'db.sqlite') })
})

async function owner() {
  const issued = db.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
  const r = db.redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'test' })
  if (!r.ok) throw new Error(`pairing failed: ${r.refusal}`)
  return r.actorId
}

it('gives the owner a seat in a page workspace, and a stranger none', async () => {
  const actorId = await owner()
  const workspace = db.createPageWorkspace('Pages')
  const lookup = db.principalLookup()
  expect(lookup.actorOwnsOrBelongs(actorId, workspace.id)).toBe(true)
  expect(lookup.actorOwnsOrBelongs('someone-else', workspace.id)).toBe(false)
})

it('keeps the seat check for a tenant workspace', async () => {
  const lookup = db.principalLookup()
  const actorId = lookup.ownerActorId() as string
  const created = db.createWorkspace({
    name: 'Tenant',
    slug: 'tenant-seat-check',
    creatorId: actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  })
  const id = (created as { workspaceId: string }).workspaceId
  expect(lookup.actorOwnsOrBelongs(actorId, id)).toBe(true)
  expect(lookup.actorOwnsOrBelongs('someone-else', id)).toBe(false)
})
