/**
 * A member removal revokes vault access (spec 27, ENC-294): the epoch moves, the removed person's key
 * wraps are deleted, and everyone who stays is moved onto the new epoch, all in the removal's own
 * transaction. Nothing written after the removal opens with a wrap the removed person still holds.
 *
 * The limits are part of the claim, not a footnote: the person keeps what they could already read and
 * a copy of the key they kept outside the wraps still works. Rotating the workspace key itself is a
 * separate, approved decision and is not done here.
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
  workspaceKeyWraps,
  workspaceMembers,
  workspaceVaultRepo,
  type LearningHubDB,
} from '../src/index'
import { FIRST_EPOCH, wrapCanRead } from '@learning-hub/core/private-vault/vault-epoch'

let db: LearningHubDB
const NOW = '2026-02-01T09:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-vault-epoch-')), 'db.sqlite') })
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

/** One wrapped key per person and device, as the ceremony would leave it. */
function seedWrap(workspaceId: string, custodianId: string, deviceId: string, epoch: number) {
  workspaceVaultRepo.saveWrap({
    id: `w-${Math.random().toString(36).slice(2, 10)}`,
    workspaceId,
    custodianId,
    deviceId,
    epoch,
    wrapped: 'wrapped-bytes',
    createdAt: NOW,
  })
}

const wrapsOf = (workspaceId: string, custodianId: string) =>
  workspaceVaultRepo.listWrapsForCustodian(workspaceId, custodianId, { db })

describe('member removal revokes the vault (ENC-294)', () => {
  it('bumps the epoch, deletes the removed person’s wraps and re-wraps everyone else', () => {
    const { workspaceId, owner, admin, editor } = setup()
    seedWrap(workspaceId, admin, 'device-a', FIRST_EPOCH)
    seedWrap(workspaceId, editor, 'device-b', FIRST_EPOCH)
    seedWrap(workspaceId, editor, 'device-c', FIRST_EPOCH)
    expect(workspaceVaultRepo.currentEpoch(workspaceId, { db })).toBe(FIRST_EPOCH)

    const result = removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )

    expect(result.vaultEpoch).toBe(FIRST_EPOCH + 1)
    expect(result.keyWrapsDeleted).toBe(2)
    expect(result.keyWrapsRewrapped).toBe(1)

    // The epoch history says what happened and who it was about.
    const epochs = workspaceVaultRepo.listEpochs(workspaceId, { db })
    expect(epochs).toHaveLength(1)
    expect(epochs[0]).toMatchObject({
      epoch: FIRST_EPOCH + 1,
      previousEpoch: FIRST_EPOCH,
      reason: 'member_removed',
      subjectId: editor,
      actorId: owner.id,
    })

    // Their wraps are gone at every epoch; the person who stayed has one, on the new epoch.
    expect(wrapsOf(workspaceId, editor)).toEqual([])
    const kept = wrapsOf(workspaceId, admin)
    expect(kept).toHaveLength(1)
    expect(kept[0]!.epoch).toBe(FIRST_EPOCH + 1)
  })

  it('leaves the removed member unable to open anything written after the removal', () => {
    const { workspaceId, owner, admin, editor } = setup()
    seedWrap(workspaceId, admin, 'device-a', FIRST_EPOCH)
    seedWrap(workspaceId, editor, 'device-b', FIRST_EPOCH)

    // The wrap they held when they were removed, as they still have it on their own device.
    const theirOldWrap = wrapsOf(workspaceId, editor)[0]!
    removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )
    const afterRemoval = workspaceVaultRepo.currentEpoch(workspaceId, { db })

    // Content written from now on carries the new epoch and their old wrap cannot open it.
    expect(wrapCanRead(theirOldWrap, { epoch: afterRemoval })).toBe(false)
    // Content they could already read stays readable to them, which is the stated limit.
    expect(wrapCanRead(theirOldWrap, { epoch: FIRST_EPOCH })).toBe(true)
    // The person who stayed can open the new content.
    expect(wrapCanRead(wrapsOf(workspaceId, admin)[0]!, { epoch: afterRemoval })).toBe(true)
  })

  it('keeps one wrap per person and device when a person had several for one device', () => {
    const { workspaceId, owner, admin, editor } = setup()
    seedWrap(workspaceId, admin, 'device-a', FIRST_EPOCH)
    seedWrap(workspaceId, admin, 'device-a', FIRST_EPOCH + 5)

    removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )

    const kept = wrapsOf(workspaceId, admin)
    expect(kept).toHaveLength(1)
    expect(kept[0]!.epoch).toBe(FIRST_EPOCH + 1)
    expect(
      db
        .select()
        .from(workspaceKeyWraps)
        .all()
        .filter((w) => w.workspaceId === workspaceId),
    ).toHaveLength(1)
  })
})
