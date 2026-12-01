/**
 * A user who creates a workspace can use it straight away. The seat check behind every scoped
 * route (`actorOwnsOrBelongs`) must see the creator's own member row and the install owner's
 * page workspaces, otherwise create returns 200 and the next request answers 403 wrong_workspace.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createPageWorkspace,
  createWorkspace,
  initDb,
  principalLookup,
  type LearningHubDB,
} from '../src/index'
import { ownerIdentity } from '../src/schema'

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
})
