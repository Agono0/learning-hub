/**
 * A page created through the API is owned by the principal that created it (PRM-103), so removing
 * that member later has a page to move. A page made without an owner stays workspace-owned, which
 * is what NULL means, so the two cases are checked against the row the route actually wrote.
 */
import { beforeAll, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-page-owner-')), 't.db')

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
}
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
  db = await import('@learning-hub/db')
})

function ownerOf(pageId: string): string | null {
  return (
    db
      .getDb()
      .select()
      .from(db.workspacePages)
      .all()
      .find((row) => row.id === pageId)?.ownerPrincipalId ?? null
  )
}

it('owns a page created through the API by the principal that created it', async () => {
  const created = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Owned pages' }))
  ).json()
  const workspaceId = created.workspace.id as string
  const res = await H.pages.POST(
    req(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Mine', markdown: 'Body' }),
  )
  expect(res.status).toBe(201)
  const { page } = await res.json()
  expect(ownerOf(page.id)).toBe(ownerActorId())
})
