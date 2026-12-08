/**
 * What a key may reach is its own scopes bounded by the seat of the person who minted it (#2861).
 *
 * The resolver intersects the two (`resolvePrincipal`), so the half that has to be right here is
 * the seat: an owner's is everything, a member's is their role's set, a page workspace answers from
 * its own seat table, and no seat answers nothing at all. Before this the resolver's bound was
 * owner-or-nothing, so every member's key held nothing and a key holding `page:read` was refused for
 * `content.read` with a message naming `page:read`.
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
import { CAP_ALL } from '@learning-hub/core/auth'
import { addPageWorkspaceMember } from '../src/repos/page-workspace-members'
import { ownerIdentity, workspaceMembers, workspaceRoles } from '../src/schema'

let db: LearningHubDB
const NOW = '2026-12-01T10:00:00.000Z'
const OWNER = 'actor-owner-0000000000000001'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-seat-caps-')), 's.db') })
  db.insert(ownerIdentity)
    .values({ id: 'oi-1', actorId: OWNER, ownerMode: 'fresh', pairingId: 'p-1', createdAt: NOW })
    .run()
})

const tenant = (creator: string, name: string) =>
  createWorkspace(
    {
      name,
      slug: `${name.toLowerCase().replace(/\W+/g, '-')}-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: creator,
      creatorEmail: `${creator}@example.com`,
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )

describe('a seat carries its role capabilities', () => {
  it("the owner's seat is everything", () => {
    const { workspaceId } = tenant(OWNER, 'Owned')
    expect(principalLookup({ db }).seatCapabilities(OWNER, workspaceId)).toEqual([CAP_ALL])
  })

  it("a member's seat is their role's set, resolved like the roles screen resolves it", () => {
    const { workspaceId } = tenant('actor-founder-000000000000002', 'Viewer seat')
    const actor = 'actor-viewer-000000000000003'
    db.insert(workspaceMembers)
      .values({
        id: 'member-viewer-000000000004',
        workspaceId,
        email: 'v@example.com',
        displayName: 'V',
        role: 'viewer',
        state: 'active',
        joinedAt: NOW,
        actorId: actor,
      })
      .run()
    const caps = principalLookup({ db }).seatCapabilities(actor, workspaceId)
    expect(caps).toContain('content.read')
    expect(caps).not.toContain('content.edit')
  })

  it('a custom role is the narrower set it was saved as, not its base role', () => {
    const { workspaceId } = tenant('actor-founder-000000000000005', 'Custom role seat')
    const actor = 'actor-custom-000000000000006'
    // An editor with everything but reading removed. A seat resolved from the base role instead of
    // the stored list would hand a key the powers the custom role was made to take away.
    db.insert(workspaceRoles)
      .values({
        id: 'role-read-only-000000000011',
        workspaceId,
        name: 'Reader',
        baseRole: 'editor',
        capabilities: ['content.read'],
        createdBy: OWNER,
        createdAt: NOW,
      })
      .run()
    db.insert(workspaceMembers)
      .values({
        id: 'member-custom-000000000000007',
        workspaceId,
        email: 'c@example.com',
        displayName: 'C',
        role: 'role-read-only-000000000011',
        state: 'active',
        joinedAt: NOW,
        actorId: actor,
      })
      .run()
    const caps = principalLookup({ db }).seatCapabilities(actor, workspaceId)
    expect(caps).toEqual(['content.read'])
    // The base role holds these, and the saved role took them away.
    expect(caps).not.toContain('content.create')
    expect(caps).not.toContain('content.edit')
  })

  it('a page workspace answers from its own seat table', () => {
    const ws = createPageWorkspace('Reading list', db)
    const actor = 'actor-page-viewer-000000000008'
    addPageWorkspaceMember({ workspaceId: ws.id, principalId: actor, role: 'viewer' }, { db })
    expect(principalLookup({ db }).seatCapabilities(actor, ws.id)).toContain('content.read')
  })

  it('no seat, no capabilities', () => {
    const { workspaceId } = tenant('actor-founder-000000000000009', 'Strangers')
    expect(
      principalLookup({ db }).seatCapabilities('actor-nobody-000000000000010', workspaceId),
    ).toEqual([])
    // A key with no workspace at all can only ever be the owner's, and it is not.
    expect(principalLookup({ db }).seatCapabilities('actor-nobody-000000000000010', null)).toEqual(
      [],
    )
  })
})
