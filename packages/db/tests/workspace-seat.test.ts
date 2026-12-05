/**
 * A user who creates a workspace can use it straight away. The seat check behind every scoped
 * route (`actorOwnsOrBelongs`) must see the creator's own member row and the install owner's
 * page workspaces, otherwise create returns 200 and the next request answers 403 wrong_workspace.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createPageWorkspace,
  createWorkspace,
  initDb,
  principalLookup,
  type LearningHubDB,
} from '../src/index'
import { createApiKey } from '../src/repos/api-keys'
import { ownerIdentity, workspaceMembers, workspaces } from '../src/schema'

let db: LearningHubDB
const NOW = '2026-12-01T10:00:00.000Z'
const OWNER = 'actor-owner-0000000000000001'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-seat-')), 's.db') })
  db.insert(ownerIdentity)
    .values({
      id: 'oi-1',
      actorId: OWNER,
      ownerMode: 'fresh',
      pairingId: 'p-1',
      createdAt: NOW,
    })
    .run()
})

describe('the creator has a seat in a workspace they just created', () => {
  it('create-tenant: a non-owner creator is seated through the member row they were given', () => {
    const creator = 'actor-creator-000000000000002'
    const { workspaceId } = createWorkspace(
      {
        name: 'Study group',
        slug: `study-${Math.random().toString(36).slice(2, 8)}`,
        creatorId: creator,
        creatorEmail: 'c@example.com',
        creatorLanguage: 'en',
      },
      { db, now: NOW },
    )
    expect(principalLookup({ db }).actorOwnsOrBelongs(creator, workspaceId)).toBe(true)
    expect(
      principalLookup({ db }).actorOwnsOrBelongs('actor-stranger-00000000000003', workspaceId),
    ).toBe(false)
  })

  it('create: the install owner can use a page workspace right after creating it', () => {
    const ws = createPageWorkspace('Reading list', db)
    expect(principalLookup({ db }).actorOwnsOrBelongs(OWNER, ws.id)).toBe(true)
  })

  it('the owner is refused on a page workspace that does not exist (a different id)', () => {
    const ws = createPageWorkspace('Real one', db)
    expect(principalLookup({ db }).actorOwnsOrBelongs(OWNER, ws.id)).toBe(true)
    expect(principalLookup({ db }).actorOwnsOrBelongs(OWNER, `${ws.id}-other`)).toBe(false)
  })

  it('create: nobody but the owner is seated in a page workspace', () => {
    const ws = createPageWorkspace('Private notes', db)
    expect(principalLookup({ db }).actorOwnsOrBelongs('actor-stranger-00000000000003', ws.id)).toBe(
      false,
    )
  })

  it('a deleted page workspace seats nobody', () => {
    const ws = createPageWorkspace('Gone soon', db)
    db.$client.prepare('UPDATE page_workspaces SET deleted_at = ? WHERE id = ?').run(1, ws.id)
    expect(principalLookup({ db }).actorOwnsOrBelongs(OWNER, ws.id)).toBe(false)
  })

  it('a member row from before migration 431 (actor_id null) keeps the access it had', () => {
    const { workspaceId } = createWorkspace(
      {
        name: 'Old team',
        slug: `old-${Math.random().toString(36).slice(2, 8)}`,
        creatorId: 'actor-founder-0000000000004',
        creatorEmail: 'f@example.com',
        creatorLanguage: 'en',
      },
      { db, now: NOW },
    )
    const memberId = 'member-pre431-0000000000005'
    db.insert(workspaceMembers)
      .values({
        id: memberId,
        workspaceId,
        email: 'old@example.com',
        displayName: 'Old',
        role: 'member',
        state: 'active',
        joinedAt: NOW,
        actorId: null,
      })
      .run()
    const lookup = principalLookup({ db })
    // Reached by its own id, exactly as before the change: the id match is kept as a fallback.
    expect(lookup.actorOwnsOrBelongs(memberId, workspaceId)).toBe(true)
    // A null actor_id is never a wildcard: an unrelated actor does not get in through it.
    expect(lookup.actorOwnsOrBelongs('actor-unrelated-000000000006', workspaceId)).toBe(false)
  })

  it('an inactive pre-431 member row seats nobody', () => {
    const { workspaceId } = createWorkspace(
      {
        name: 'Paused team',
        slug: `paused-${Math.random().toString(36).slice(2, 8)}`,
        creatorId: 'actor-founder-0000000000007',
        creatorEmail: 'g@example.com',
        creatorLanguage: 'en',
      },
      { db, now: NOW },
    )
    const memberId = 'member-pre431-0000000000008'
    db.insert(workspaceMembers)
      .values({
        id: memberId,
        workspaceId,
        email: 'gone@example.com',
        displayName: 'Gone',
        role: 'member',
        state: 'suspended',
        joinedAt: NOW,
        actorId: null,
      })
      .run()
    expect(principalLookup({ db }).actorOwnsOrBelongs(memberId, workspaceId)).toBe(false)
  })

  const tenant = (creator: string, tag: string) =>
    createWorkspace(
      {
        name: `Tenant ${tag}`,
        slug: `${tag}-${Math.random().toString(36).slice(2, 8)}`,
        creatorId: creator,
        creatorEmail: `${tag}@example.com`,
        creatorLanguage: 'en',
      },
      { db, now: NOW },
    ).workspaceId
  const member = (
    workspaceId: string,
    id: string,
    actorId: string | null,
    over: { state?: 'active' | 'invited' | 'suspended'; removedAt?: string | null } = {},
  ) =>
    db
      .insert(workspaceMembers)
      .values({
        id,
        workspaceId,
        email: `${id}@example.com`,
        displayName: id,
        role: 'member',
        state: over.state ?? 'active',
        joinedAt: NOW,
        removedAt: over.removedAt ?? null,
        actorId,
      })
      .run()

  it('a removed member with actor_id set seats nobody', () => {
    const ws = tenant('actor-founder-0000000000010', 'removed')
    member(ws, 'm-removed-1', 'actor-removed-0000000000011', { removedAt: NOW })
    expect(principalLookup({ db }).actorOwnsOrBelongs('actor-removed-0000000000011', ws)).toBe(
      false,
    )
  })

  it('a re-invited member with two rows: the live row still seats, in either insert order', () => {
    const ws = tenant('actor-founder-0000000000012', 'reinvite')
    const actor = 'actor-returning-000000000013'
    member(ws, 'm-dead-1', actor, { removedAt: NOW })
    member(ws, 'm-live-1', actor)
    expect(principalLookup({ db }).actorOwnsOrBelongs(actor, ws)).toBe(true)
    const ws2 = tenant('actor-founder-0000000000014', 'reinvite2')
    const actor2 = 'actor-returning-000000000015'
    member(ws2, 'm-live-2', actor2)
    member(ws2, 'm-dead-2', actor2, { removedAt: NOW })
    expect(principalLookup({ db }).actorOwnsOrBelongs(actor2, ws2)).toBe(true)
  })

  it('an empty principal seats nobody, even against an empty actor_id', () => {
    const ws = tenant('actor-founder-0000000000016', 'empty')
    member(ws, 'm-empty-1', '')
    expect(principalLookup({ db }).actorOwnsOrBelongs('', ws)).toBe(false)
    expect(principalLookup({ db }).actorOwnsOrBelongs('', 'anything')).toBe(false)
  })

  it('a key on a page workspace authenticates only for a seated principal', () => {
    const page = createPageWorkspace('Key target', db)
    const lookup = principalLookup({ db })
    // The install owner is seated in its own page workspaces, so its key authenticates there and
    // its scopes still bound what it may do (PRM-004).
    const ownerKey = createApiKey(
      { workspaceId: page.id, principalId: OWNER, label: 'k', scopes: ['page:read'], now: 0 },
      db,
    )
    const res = lookup.authenticateKey(ownerKey.value, 'GET /api/pages', 5)
    expect(res.ok).toBe(true)
    expect(res.ok && res.scopes).toEqual(['page:read'])
    // A key whose principal has no seat in the page workspace is refused.
    const stranger = createApiKey(
      {
        workspaceId: page.id,
        principalId: 'actor-stranger-00000000000099',
        label: 'k-stranger',
        scopes: ['page:read'],
        now: 0,
      },
      db,
    )
    expect(lookup.authenticateKey(stranger.value, 'GET /api/pages', 5).ok).toBe(false)
    // The same owner key on a tenant workspace works.
    const ws = tenant(OWNER, 'keyok')
    const good = createApiKey(
      { workspaceId: ws, principalId: OWNER, label: 'k2', scopes: ['row:read'], now: 0 },
      db,
    )
    expect(lookup.authenticateKey(good.value, 'GET /api/v1/rows', 5).ok).toBe(true)
  })

  it('a deleted tenant workspace seats nobody; held-for-support and read-only-deleting still do', () => {
    const creator = 'actor-founder-0000000000017'
    const ws = tenant(creator, 'deleted')
    const lookup = principalLookup({ db })
    expect(lookup.actorOwnsOrBelongs(creator, ws)).toBe(true)
    expect(lookup.actorOwnsOrBelongs(OWNER, ws)).toBe(true)
    db.update(workspaces).set({ state: 'held-for-support' }).where(eq(workspaces.id, ws)).run()
    expect(lookup.actorOwnsOrBelongs(creator, ws)).toBe(true)
    db.update(workspaces).set({ state: 'read-only-deleting' }).where(eq(workspaces.id, ws)).run()
    expect(lookup.actorOwnsOrBelongs(creator, ws)).toBe(true)
    db.update(workspaces).set({ deletedAt: NOW }).where(eq(workspaces.id, ws)).run()
    expect(lookup.actorOwnsOrBelongs(creator, ws)).toBe(false)
    expect(lookup.actorOwnsOrBelongs(OWNER, ws)).toBe(false)
  })
})
