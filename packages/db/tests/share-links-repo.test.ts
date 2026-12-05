/**
 * Share links (spec 11 PRM-010, PRM-100). The token is minted once and stored only as a
 * hash; resolution answers one way for unknown, revoked and expired links and refuses a
 * page in the trash; a read never touches the page's updated_at.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createShareLink,
  initDb,
  listShareLinks,
  pageWorkspaces,
  resolveShareLink,
  revokeShareLink,
  setDb,
  shareLinks,
  touchShareLinkLastUsed,
  workspaceAuditLog,
  workspacePageBodies,
  workspacePages,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-share-')), 'db.sqlite') })
  setDb(db)
})

function seedPage(trashed = false, properties: Record<string, unknown> = {}): string {
  const ws = `ws-${Math.random().toString(36).slice(2, 8)}`
  db.insert(pageWorkspaces).values({ id: ws, name: 'Studio', createdAt: 1 }).run()
  const id = `page-${Math.random().toString(36).slice(2, 8)}`
  db.insert(workspacePages)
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
      updatedAt: 1,
      deletedAt: trashed ? 5 : null,
      deletedRootId: null,
    })
    .run()
  return id
}

describe('share links', () => {
  it('mints a token once and stores only its hash', async () => {
    const pageId = seedPage()
    const { token, id } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    expect(token.length).toBeGreaterThan(20)
    const row = db
      .select()
      .from(shareLinks)
      .all()
      .find((r) => r.id === id)!
    expect(row.tokenHash).not.toContain(token)
    expect(row.tokenHash.length).toBe(64)
  })

  it('resolves a live link to its page', async () => {
    const pageId = seedPage()
    const { token } = await createShareLink(
      { pageId, role: 'commenter', createdBy: 'u1' },
      { db, now: 10 },
    )
    const resolved = await resolveShareLink(token, { db, now: 20 })
    expect(resolved).toMatchObject({ pageId, role: 'commenter' })
  })

  it('resolves the reader content: title, blocks, language and workspace name', async () => {
    const pageId = seedPage(false, { language: 'ar-EG' })
    db.insert(workspacePageBodies)
      .values({ pageId, blocks: [{ type: 'paragraph', text: 'Salam' }], updatedAt: 1 })
      .run()
    const { token } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    const resolved = (await resolveShareLink(token, { db, now: 20 }))!
    expect(resolved.title).toBe('Handbook')
    expect(resolved.language).toBe('ar-EG')
    expect(resolved.workspaceName).toBe('Studio')
    expect(resolved.blocks).toEqual([{ type: 'paragraph', text: 'Salam' }])
  })

  it('writes one share_link.used audit row with the sampled touch', async () => {
    const pageId = seedPage()
    const { id, token } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    const first = (await resolveShareLink(token, { db, now: 20 }))!
    // No workspace id: the sampled touch still runs, but writes no audit row.
    expect(
      touchShareLinkLastUsed({ linkId: id, lastUsedAt: first.lastUsedAt }, { db, now: 20 }),
    ).toBe(true)
    expect(
      db
        .select()
        .from(workspaceAuditLog)
        .all()
        .filter((r) => r.action === 'share_link.used'),
    ).toHaveLength(0)

    // Past the five-minute window, the same sample writes the audit row.
    const second = (await resolveShareLink(token, { db, now: 400_000 }))!
    expect(
      touchShareLinkLastUsed(
        {
          linkId: id,
          lastUsedAt: second.lastUsedAt,
          workspaceId: second.workspaceId,
          pageId: second.pageId,
        },
        { db, now: 400_000 },
      ),
    ).toBe(true)
    const rows = db
      .select()
      .from(workspaceAuditLog)
      .all()
      .filter((r) => r.action === 'share_link.used')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ actor: 'system:share-link', target: pageId })
  })

  it('answers null for an unknown, revoked or expired token', async () => {
    const pageId = seedPage()
    expect(await resolveShareLink('not-a-token', { db, now: 20 })).toBeNull()
    const revoked = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    revokeShareLink({ linkId: revoked.id }, { db, now: 15 })
    expect(await resolveShareLink(revoked.token, { db, now: 20 })).toBeNull()
    const expired = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1', expiresAtMs: 100 },
      { db, now: 10 },
    )
    expect(await resolveShareLink(expired.token, { db, now: 200 })).toBeNull()
  })

  it('refuses a token whose page is in the trash (rule 5)', async () => {
    const pageId = seedPage(true)
    const { token } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    expect(await resolveShareLink(token, { db, now: 20 })).toBeNull()
  })

  it('samples last_used_at instead of writing on every read', async () => {
    const pageId = seedPage()
    const { id, token } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    const first = (await resolveShareLink(token, { db, now: 20 }))!
    expect(
      touchShareLinkLastUsed({ linkId: id, lastUsedAt: first.lastUsedAt }, { db, now: 20 }),
    ).toBe(true)
    const second = (await resolveShareLink(token, { db, now: 30 }))!
    expect(
      touchShareLinkLastUsed({ linkId: id, lastUsedAt: second.lastUsedAt }, { db, now: 30 }),
    ).toBe(false)
  })

  it('lists live links for a page without ever returning a token', async () => {
    const pageId = seedPage()
    const { id } = await createShareLink(
      { pageId, role: 'viewer', createdBy: 'u1' },
      { db, now: 10 },
    )
    const listed = listShareLinks(pageId, { db })
    expect(listed.map((l) => l.id)).toContain(id)
    expect(Object.keys(listed[0]!)).not.toContain('token')
  })
})
