/**
 * Workspace rules (WS-1, migration 662): the stored facts the rule modules in `core/workspace/*`
 * decide over.
 *
 * The rules this file carries: terms are versioned and never edited in place, only the owner sets
 * them and only the owner lifts the suspension they asked for, a suspension that belongs to billing
 * or an operator is not the owner's to lift, the public surfaces list claims only what this install
 * can actually tell is public, and an acceptance must be explicit and must record the invitation and
 * the timezone it rode.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import {
  createWorkspace,
  initDb,
  setDb,
  workspaceRulesRepo,
  type LearningHubDB,
} from '../src/index'
import {
  workspaceDomains,
  workspaceInvites,
  workspaceLegalHolds,
  workspaceMembers,
  workspaceSuspensions,
} from '../src/schema'

let db: LearningHubDB
const now = '2026-12-07T09:00:00.000Z'

interface Fixture {
  workspaceId: string
  ownerId: string
}

async function fixture(name: string): Promise<Fixture> {
  const created = createWorkspace(
    {
      name,
      slug: `${name}-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db, now },
  ) as { workspaceId: string }
  const owner = db
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .all()
    .find((row) => row.role === 'owner')
  return { workspaceId: created.workspaceId, ownerId: owner?.id as string }
}

const invite = (
  workspaceId: string,
  token: string,
  over: { acceptedAt?: string | null; revokedAt?: string | null } = {},
) => {
  db.insert(workspaceInvites)
    .values({
      id: `inv-${Math.random().toString(36).slice(2, 10)}`,
      workspaceId,
      email: 'member@example.test',
      role: 'editor',
      tokenHash: sha256Hex(token),
      invitedBy: 'owner',
      expiresAt: '2027-01-01T00:00:00.000Z',
      acceptedAt: over.acceptedAt ?? null,
      revokedAt: over.revokedAt ?? null,
    })
    .run()
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-wsrules-')), 'a.db') })
  setDb(db)
})

describe('the terms', () => {
  it('start absent, and the first set is version one', async () => {
    const { workspaceId, ownerId } = await fixture('terms')
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })).toBeNull()
    const terms = workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'Be kind.' },
      { db, now },
    )
    expect(terms.version).toBe(1)
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })?.text).toBe('Be kind.')
  })

  it('are versioned, never edited in place', async () => {
    const { workspaceId, ownerId } = await fixture('terms-2')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'First.' },
      { db, now },
    )
    const second = workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'Second.' },
      { db, now },
    )
    expect(second.version).toBe(2)
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })?.text).toBe('Second.')
    const third = workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'Third.' },
      { db, now },
    )
    expect(third.version).toBe(3)
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })?.text).toBe('Third.')
  })

  it('cannot be set by an editor, who may not change the workspace settings', async () => {
    const { workspaceId } = await fixture('terms-4')
    const memberId = `m-${Math.random().toString(36).slice(2, 8)}`
    db.insert(workspaceMembers)
      .values({
        id: memberId,
        workspaceId,
        email: 'editor@example.test',
        displayName: 'Editor',
        role: 'editor',
      })
      .run()
    expect(() =>
      workspaceRulesRepo.setWorkspaceTerms(
        { workspaceId, actorId: memberId, text: 'Mine.' },
        { db, now },
      ),
    ).toThrow()
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })).toBeNull()
  })

  it('cannot be set by a member who does not hold the workspace settings capability', async () => {
    const { workspaceId } = await fixture('terms-3')
    expect(() =>
      workspaceRulesRepo.setWorkspaceTerms(
        { workspaceId, actorId: 'no-such-member', text: 'Mine.' },
        { db, now },
      ),
    ).toThrow()
    expect(workspaceRulesRepo.readCurrentTerms(workspaceId, { db })).toBeNull()
  })
})

describe('the suspension', () => {
  it('is absent until the owner asks for one, and carries no end date', async () => {
    const { workspaceId, ownerId } = await fixture('suspend')
    expect(workspaceRulesRepo.readSuspension(workspaceId, { db })).toBeNull()
    const suspension = workspaceRulesRepo.suspendByOwnerRequest(
      { workspaceId, actorId: ownerId },
      { db, now },
    )
    expect(suspension.reason).toBe('owner-request')
    expect(suspension.sinceMs).toBe(Date.parse(now))
    expect(suspension.endsAtMs).toBeNull()
    expect(workspaceRulesRepo.readSuspension(workspaceId, { db })?.reason).toBe('owner-request')
  })

  it('cannot be asked for twice', async () => {
    const { workspaceId, ownerId } = await fixture('suspend-2')
    workspaceRulesRepo.suspendByOwnerRequest({ workspaceId, actorId: ownerId }, { db, now })
    expect(() =>
      workspaceRulesRepo.suspendByOwnerRequest({ workspaceId, actorId: ownerId }, { db, now }),
    ).toThrow()
  })

  it('is lifted by the owner when it is the one they asked for', async () => {
    const { workspaceId, ownerId } = await fixture('suspend-3')
    workspaceRulesRepo.suspendByOwnerRequest({ workspaceId, actorId: ownerId }, { db, now })
    workspaceRulesRepo.liftOwnerSuspension({ workspaceId, actorId: ownerId }, { db, now })
    expect(workspaceRulesRepo.readSuspension(workspaceId, { db })).toBeNull()
  })

  it('is not the owner to lift when billing or an operator set it', async () => {
    const { workspaceId, ownerId } = await fixture('suspend-4')
    db.insert(workspaceSuspensions)
      .values({
        workspaceId,
        reason: 'billing',
        sinceMs: Date.parse(now),
        endsAtMs: null,
        setBy: 'system',
      })
      .run()
    expect(() =>
      workspaceRulesRepo.liftOwnerSuspension({ workspaceId, actorId: ownerId }, { db, now }),
    ).toThrow()
    expect(workspaceRulesRepo.readSuspension(workspaceId, { db })?.reason).toBe('billing')
  })

  it('cannot be lifted when there is none', async () => {
    const { workspaceId, ownerId } = await fixture('suspend-5')
    expect(() =>
      workspaceRulesRepo.liftOwnerSuspension({ workspaceId, actorId: ownerId }, { db, now }),
    ).toThrow()
  })
})

describe('the legal hold', () => {
  it('is absent unless one was recorded', async () => {
    const { workspaceId } = await fixture('hold')
    expect(workspaceRulesRepo.readLegalHold(workspaceId, { db })).toBeNull()
  })

  it('reads back the authority, the dates and whether it is open ended', async () => {
    const { workspaceId } = await fixture('hold-2')
    db.insert(workspaceLegalHolds)
      .values({
        id: 'hold-rules',
        workspaceId,
        authorityRef: 'case-2026-11',
        endsAtMs: null,
        openEnded: true,
        sinceMs: Date.parse(now),
        setBy: 'operator',
      })
      .run()
    expect(workspaceRulesRepo.readLegalHold(workspaceId, { db })).toEqual({
      authorityRef: 'case-2026-11',
      endsAtMs: null,
      openEnded: true,
      sinceMs: Date.parse(now),
    })
  })
})

describe('the public surfaces', () => {
  it('names a join link only while an invitation is open', async () => {
    const { workspaceId } = await fixture('surfaces')
    expect(workspaceRulesRepo.listPublicSurfaces(workspaceId, { db })).toEqual([])
    invite(workspaceId, 'tok-open')
    expect(workspaceRulesRepo.listPublicSurfaces(workspaceId, { db })).toEqual(['join-link'])
  })

  it('names one for a domain with joining on, and none while that switch is off', async () => {
    const { workspaceId } = await fixture('surfaces-3')
    db.insert(workspaceDomains)
      .values({
        id: `dom-${Math.random().toString(36).slice(2, 8)}`,
        workspaceId,
        domain: 'example.test',
        joinEnabled: false,
      })
      .run()
    expect(workspaceRulesRepo.listPublicSurfaces(workspaceId, { db })).toEqual([])
    db.update(workspaceDomains)
      .set({ joinEnabled: true })
      .where(eq(workspaceDomains.workspaceId, workspaceId))
      .run()
    expect(workspaceRulesRepo.listPublicSurfaces(workspaceId, { db })).toEqual(['join-link'])
  })

  it('does not name one for a revoked or an accepted invitation', async () => {
    const { workspaceId } = await fixture('surfaces-2')
    invite(workspaceId, 'tok-revoked', { revokedAt: now })
    invite(workspaceId, 'tok-accepted', { acceptedAt: now })
    expect(workspaceRulesRepo.listPublicSurfaces(workspaceId, { db })).toEqual([])
  })
})

describe('the terms gate on an invitation', () => {
  it('answers nothing for a token that belongs to no invitation', async () => {
    const { workspaceId } = await fixture('gate')
    expect(workspaceRulesRepo.termsGateForInviteToken('tok-never', { db })).toBeNull()
    invite(workspaceId, 'tok-gate')
    // The invitation exists but the workspace has set no terms, so there is nothing to accept.
    expect(workspaceRulesRepo.termsGateForInviteToken('tok-gate', { db })).toBeNull()
  })

  it('answers the workspace and the terms the invite is bound to', async () => {
    const { workspaceId, ownerId } = await fixture('gate-2')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'House rules.' },
      { db, now },
    )
    invite(workspaceId, 'tok-gate-2')
    const gate = workspaceRulesRepo.termsGateForInviteToken('tok-gate-2', { db })
    expect(gate?.workspaceId).toBe(workspaceId)
    expect(gate?.terms.text).toBe('House rules.')
    expect(gate?.invitationId).toBeTruthy()
  })
})

describe('recording an acceptance', () => {
  it('refuses an implicit one, and records an explicit one with its invitation and timezone', async () => {
    const { workspaceId, ownerId } = await fixture('accept')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'House rules.' },
      { db, now },
    )
    expect(() =>
      workspaceRulesRepo.recordTermsAcceptance(
        {
          workspaceId,
          memberId: 'member-1',
          invitationId: 'inv-1',
          timezone: 'Africa/Cairo',
          explicitlyAccepted: false,
        },
        { db, now },
      ),
    ).toThrow()
    const record = workspaceRulesRepo.recordTermsAcceptance(
      {
        workspaceId,
        memberId: 'member-1',
        invitationId: 'inv-1',
        timezone: 'Africa/Cairo',
        explicitlyAccepted: true,
      },
      { db, now },
    )
    expect(record.version).toBe(1)
    expect(record.timezone).toBe('Africa/Cairo')
    expect(record.invitationId).toBe('inv-1')
    const stored = workspaceRulesRepo.listTermsAcceptances(workspaceId, { db })
    expect(stored.map((row) => row.memberId)).toContain('member-1')
  })

  it('records the version current at the moment of accepting, not version one', async () => {
    const { workspaceId, ownerId } = await fixture('accept-4')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'First.' },
      { db, now },
    )
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'Second.' },
      { db, now },
    )
    const record = workspaceRulesRepo.recordTermsAcceptance(
      {
        workspaceId,
        memberId: 'member-1',
        invitationId: 'inv-1',
        timezone: 'Africa/Cairo',
        explicitlyAccepted: true,
      },
      { db, now },
    )
    expect(record.version).toBe(2)
    expect(record.acceptedAt).toBe(now)
  })

  it('keeps one record per member and version, the first acceptance standing', async () => {
    const { workspaceId, ownerId } = await fixture('accept-5')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'House rules.' },
      { db, now },
    )
    const input = {
      workspaceId,
      memberId: 'member-1',
      invitationId: 'inv-1',
      timezone: 'Africa/Cairo',
      explicitlyAccepted: true,
    }
    workspaceRulesRepo.recordTermsAcceptance(input, { db, now })
    workspaceRulesRepo.recordTermsAcceptance(input, {
      db,
      now: '2026-12-08T09:00:00.000Z',
    })
    const stored = workspaceRulesRepo.listTermsAcceptances(workspaceId, { db })
    expect(stored).toHaveLength(1)
    expect(stored[0].acceptedAt).toBe(now)
  })

  it('refuses an acceptance when the workspace has no terms at all', async () => {
    const { workspaceId } = await fixture('accept-2')
    expect(() =>
      workspaceRulesRepo.recordTermsAcceptance(
        {
          workspaceId,
          memberId: 'member-1',
          invitationId: 'inv-1',
          timezone: 'Africa/Cairo',
          explicitlyAccepted: true,
        },
        { db, now },
      ),
    ).toThrow()
  })

  it('refuses one that records no invitation or no timezone', async () => {
    const { workspaceId, ownerId } = await fixture('accept-3')
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId, actorId: ownerId, text: 'House rules.' },
      { db, now },
    )
    expect(() =>
      workspaceRulesRepo.recordTermsAcceptance(
        {
          workspaceId,
          memberId: 'm',
          invitationId: '  ',
          timezone: 'Africa/Cairo',
          explicitlyAccepted: true,
        },
        { db, now },
      ),
    ).toThrow()
    expect(() =>
      workspaceRulesRepo.recordTermsAcceptance(
        {
          workspaceId,
          memberId: 'm',
          invitationId: 'inv-1',
          timezone: ' ',
          explicitlyAccepted: true,
        },
        { db, now },
      ),
    ).toThrow()
  })
})
