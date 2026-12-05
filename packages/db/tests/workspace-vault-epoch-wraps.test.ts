/**
 * Wraps are actually written (spec 27, ENC-294).
 *
 * The defect this closes: `saveWrap` had no caller, so a removal deleted zero wraps, moved zero, and
 * wrote `keyWrapsDeleted: 0, keyWrapsRewrapped: 0` into an audit row that says a revocation happened.
 * These tests unlock a device, which is what writes a wrap in production, and then remove a member and
 * read the counts back. Nothing here seeds a wrap by hand: a seeded wrap is what made the old tests
 * pass while the product wrote nothing.
 *
 * The empty case is a test of its own: a workspace where no device has ever unlocked still removes a
 * member. The revocation must not depend on the feature having been used before.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createWorkspace,
  initDb,
  removeMember,
  setDb,
  workspaceMembers,
  workspaceVaultRepo,
  type LearningHubDB,
} from '../src/index'
import { FIRST_EPOCH } from '@learning-hub/core/private-vault/vault-epoch'

let db: LearningHubDB
const NOW = '2026-02-01T09:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-vault-wraps-')), 'db.sqlite') })
  setDb(db)
})

function setup() {
  const created = createWorkspace(
    {
      name: 'Studio',
      slug: `studio-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@studio.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId && m.role === 'owner')!
  const addMember = (email: string, role: string) => {
    const id = `m-${Math.random().toString(36).slice(2, 10)}`
    db.insert(workspaceMembers)
      .values({
        id,
        workspaceId: created.workspaceId,
        email,
        displayName: email,
        role,
        state: 'active',
        joinedAt: NOW,
      })
      .run()
    return id
  }
  const admin = addMember('admin@studio.com', 'admin')
  const editor = addMember('editor@studio.com', 'editor')
  return { workspaceId: created.workspaceId, owner, admin, editor }
}

/** What a device does when it unlocks: one wrap, at the epoch in force, not pending. */
function unlock(workspaceId: string, custodianId: string, deviceId: string) {
  return workspaceVaultRepo.recordUnlockWrap(
    {
      id: `w-${Math.random().toString(36).slice(2, 10)}`,
      workspaceId,
      custodianId,
      deviceId,
      wrapped: `wrapped-bytes-${deviceId}`,
      at: NOW,
    },
    { db },
  )
}

const wrapsOf = (workspaceId: string, custodianId: string) =>
  workspaceVaultRepo.listWrapsForCustodian(workspaceId, custodianId, { db })

describe('a device that unlocks writes its wrap (ENC-294)', () => {
  it('writes one wrap per custodian and device at the epoch in force, and is not pending', () => {
    const { workspaceId, admin } = setup()
    expect(workspaceVaultRepo.countWraps(workspaceId, { db })).toBe(0)

    const first = unlock(workspaceId, admin, 'device-a')
    expect(first).toEqual({ epoch: FIRST_EPOCH, created: true })
    unlock(workspaceId, admin, 'device-b')

    const wraps = workspaceVaultRepo.listWraps(workspaceId, { db })
    expect(wraps).toHaveLength(2)
    expect(wraps.map((w) => w.deviceId).sort()).toEqual(['device-a', 'device-b'])
    expect(wraps.every((w) => w.epoch === FIRST_EPOCH)).toBe(true)
    // The device just opened the wrap, so it is not pending: pending is for a custodian who has not.
    expect(wraps.every((w) => w.pending === 0)).toBe(true)
  })

  it('reports the same device twice as one row, not two', () => {
    const { workspaceId, admin } = setup()
    unlock(workspaceId, admin, 'device-a')
    const again = unlock(workspaceId, admin, 'device-a')
    expect(again.created).toBe(false)
    expect(workspaceVaultRepo.listWraps(workspaceId, { db })).toHaveLength(1)
  })

  it('writes the wrap at the new epoch after a bump', () => {
    const { workspaceId, owner, admin, editor } = setup()
    unlock(workspaceId, admin, 'device-a')
    unlock(workspaceId, editor, 'device-b')
    removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )
    const after = unlock(workspaceId, admin, 'device-c')
    expect(after.epoch).toBe(FIRST_EPOCH + 1)
  })
})

describe('a removal now counts real wraps', () => {
  it('deletes exactly the removed person’s wraps and moves everyone else onto the new epoch', () => {
    const { workspaceId, owner, admin, editor } = setup()
    unlock(workspaceId, admin, 'device-a')
    unlock(workspaceId, admin, 'device-b')
    unlock(workspaceId, editor, 'device-c')

    const result = removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )

    // The defect: these two numbers used to be zero on every removal.
    expect(result.keyWrapsDeleted).toBe(1)
    expect(result.keyWrapsRewrapped).toBe(2)
    expect(result.vaultEpoch).toBe(FIRST_EPOCH + 1)
    expect(wrapsOf(workspaceId, editor)).toEqual([])
    expect(wrapsOf(workspaceId, admin).every((w) => w.epoch === FIRST_EPOCH + 1)).toBe(true)
  })

  it('still removes a member on a workspace where no device ever unlocked', () => {
    const { workspaceId, owner, editor } = setup()
    const result = removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )
    expect(result.vaultEpoch).toBe(FIRST_EPOCH + 1)
    expect(result.keyWrapsDeleted).toBe(0)
    expect(result.keyWrapsRewrapped).toBe(0)
    expect(wrapsOf(workspaceId, editor)).toEqual([])
  })
})

describe('content carries an epoch (migration 622)', () => {
  it('answers a count per epoch on a workspace with no content, without inventing rows', () => {
    const { workspaceId } = setup()
    expect(workspaceVaultRepo.contentEpochCounts(workspaceId, { db })).toEqual([])
  })
})
