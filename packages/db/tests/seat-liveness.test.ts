/**
 * One liveness rule for a workspace member row (#8305).
 *
 * The seat rule is "active, not removed, end date still ahead" (`liveMemberRow`), and every helper
 * that answers a question about a member row asks it. Before this, `memberWorkspaces` and
 * `memberIdForActor` asked only "not removed", so a suspended or lapsed seat still supplied a write
 * scope and still handed the admin panel a `selfMemberId`; `memberActorId` asked nothing at all, so a
 * removed row still satisfied a member claim.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { ownerIdentity, workspaceMembers } from '../src/schema'
import {
  createWorkspace,
  memberActorId,
  memberIdForActor,
  memberWorkspaces,
} from '../src/repos/workspace-admin'

let db: LearningHubDB
let workspaceId: string

const OWNER = 'actor-owner'
const LIVE = 'actor-live'
const SUSPENDED = 'actor-suspended'
const LAPSED = 'actor-lapsed'
const REMOVED = 'actor-removed'

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-seat-liveness-'))
  db = await initDb({ path: join(tmp, 's.db') })
  setDb(db)
  workspaceId = createWorkspace(
    {
      name: 'Liveness',
      creatorId: OWNER,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db },
  ).workspaceId
  // The install owner, so the owner branch of `memberWorkspaces` has an owner to recognise.
  db.insert(ownerIdentity)
    .values({
      id: 'oi-1',
      actorId: OWNER,
      ownerMode: 'fresh',
      pairingId: 'pairing-1',
      createdAt: '2026-01-01T00:00:00.000Z',
    })
    .run()

  const row = (id: string, actorId: string, extra: Record<string, unknown> = {}) => ({
    id,
    workspaceId,
    actorId,
    email: `${id}@example.test`,
    displayName: id,
    role: 'member',
    state: 'active' as const,
    joinedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  })
  db.insert(workspaceMembers)
    .values([
      row('m-live', LIVE),
      row('m-suspended', SUSPENDED, { state: 'suspended' }),
      row('m-lapsed', LAPSED, { endsAt: '2026-01-01' }),
      row('m-removed', REMOVED, { removedAt: '2026-02-01T00:00:00.000Z' }),
    ])
    .run()
})

describe('a live seat', () => {
  it('is a workspace the account acts in, and a member row it may be assumed by', () => {
    expect(memberWorkspaces(LIVE)).toEqual([{ workspaceId, role: 'member' }])
    expect(memberIdForActor(workspaceId, LIVE)).toBe('m-live')
    expect(memberActorId(workspaceId, 'm-live')).toBe(LIVE)
  })
})

describe('a seat that is not live', () => {
  it('is a suspended seat', () => {
    expect(memberWorkspaces(SUSPENDED)).toEqual([])
    expect(memberIdForActor(workspaceId, SUSPENDED)).toBeNull()
    expect(memberActorId(workspaceId, 'm-suspended')).toBeUndefined()
  })

  it('is a lapsed seat', () => {
    expect(memberWorkspaces(LAPSED)).toEqual([])
    expect(memberIdForActor(workspaceId, LAPSED)).toBeNull()
    expect(memberActorId(workspaceId, 'm-lapsed')).toBeUndefined()
  })

  it('is a removed seat', () => {
    expect(memberWorkspaces(REMOVED)).toEqual([])
    expect(memberIdForActor(workspaceId, REMOVED)).toBeNull()
    expect(memberActorId(workspaceId, 'm-removed')).toBeUndefined()
  })
})

describe('the install owner', () => {
  it('keeps their workspace even when their own seat row is suspended', () => {
    // `principalActive` grants the owner any live workspace whatever their seat row says (#7089), so
    // their write scope must not disappear with it.
    db.update(workspaceMembers)
      .set({ state: 'suspended' })
      .where(eq(workspaceMembers.actorId, OWNER))
      .run()
    expect(memberWorkspaces(OWNER).map((seat) => seat.workspaceId)).toContain(workspaceId)
  })
})
