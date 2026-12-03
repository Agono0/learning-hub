/**
 * GET /api/share/[token] (spec 11 PRM-100). The link is the credential, so the route is
 * public; every way a token can fail answers one identical 404, and a read never touches
 * the page's updated_at.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-api-')), 'db.sqlite')

let H: { share: typeof import('@/server/handlers/share/[token]/route') }
let dbm: typeof import('@learning-hub/db')

const ctx = (token: string) => ({ params: Promise.resolve({ token }) })
const req = () => new Request('http://localhost/api/share/token')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  H = { share: await import('@/server/handlers/share/[token]/route') }
})

function seedPage(trashed = false, properties: Record<string, unknown> = {}): string {
  const db = dbm.getDb()
  const ws = `ws-${Math.random().toString(36).slice(2, 8)}`
  db.insert(dbm.pageWorkspaces).values({ id: ws, name: 'Studio', createdAt: 1 }).run()
  const id = `page-${Math.random().toString(36).slice(2, 8)}`
  db.insert(dbm.workspacePages)
    .values({
      id,
      workspaceId: ws,
      parentId: null,
      kind: 'doc',
      title: 'Handbook',
      icon: null,
      cover: null,
      properties,
      position: 'a',
      locked: false,
      createdAt: 1,
      updatedAt: 1000,
      deletedAt: trashed ? 5 : null,
      deletedRootId: null,
    })
    .run()
  return id
}

describe('the share reader route', () => {
  it('answers 404 for an unknown token', async () => {
    const res = await H.share.GET(req(), ctx('nothing-here'))
    expect(res.status).toBe(404)
  })

  it('reads a live link and grants only read to an anonymous visitor', async () => {
    const pageId = seedPage(false, { language: 'ar-EG' })
    dbm
      .getDb()
      .insert(dbm.workspacePageBodies)
      .values({
        pageId,
        blocks: [
          { type: 'paragraph', text: 'First line' },
          { type: 'image', caption: 'A caption' },
        ],
        updatedAt: 1,
      })
      .run()
    const { token } = await dbm.createShareLink(
      { pageId, role: 'commenter', createdBy: 'u1' },
      { db: dbm.getDb() },
    )
    const res = await H.share.GET(req(), ctx(token))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.pageId).toBe(pageId)
    expect(body.capabilities).toEqual(['page.read'])
    expect(res.headers.get('cache-control')).toBe('no-store')
    // What the reader needs: the page as text, where it came from, and its own direction.
    expect(body.title).toBe('Handbook')
    expect(body.workspaceName).toBe('Studio')
    expect(body.direction).toBe('rtl')
    expect(body.text).toEqual(['First line', 'A caption'])
  })

  it('records the read as one sampled audit row, not one per request (rule 6)', async () => {
    const pageId = seedPage()
    const { token } = await dbm.createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db: dbm.getDb() },
    )
    await H.share.GET(req(), ctx(token))
    await H.share.GET(req(), ctx(token))
    const rows = dbm
      .getDb()
      .select()
      .from(dbm.workspaceAuditLog)
      .all()
      .filter((r) => r.action === 'share_link.used' && r.target === pageId)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ actor: 'system:share-link' })
  })

  it('answers the same 404 for revoked and trashed, so existence does not leak', async () => {
    const pageId = seedPage()
    const revoked = await dbm.createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db: dbm.getDb() },
    )
    dbm.revokeShareLink({ linkId: revoked.id }, { db: dbm.getDb() })
    const trashedPage = seedPage(true)
    const trashed = await dbm.createShareLink(
      { pageId: trashedPage, role: 'viewer', createdBy: 'u1' },
      { db: dbm.getDb() },
    )
    const unknownText = await (await H.share.GET(req(), ctx('nothing-here'))).text()
    for (const token of [revoked.token, trashed.token]) {
      const res = await H.share.GET(req(), ctx(token))
      expect(res.status).toBe(404)
      expect(await res.text()).toBe(unknownText)
    }
  })

  it('never writes the page updated_at (rule 6)', async () => {
    const pageId = seedPage()
    const { token } = await dbm.createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db: dbm.getDb() },
    )
    await H.share.GET(req(), ctx(token))
    const page = dbm
      .getDb()
      .select()
      .from(dbm.workspacePages)
      .all()
      .find((p) => p.id === pageId)!
    expect(page.updatedAt).toBe(1000)
  })
})
