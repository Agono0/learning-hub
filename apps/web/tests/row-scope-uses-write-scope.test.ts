/**
 * The row guards compare against the scope the write used, not against the session's pin (#7089).
 *
 * #7611 shipped `requireRowInCallerWorkspace(row.workspaceId, principal.workspaceId)` and it was
 * unsafe for the install owner: an owner who created a workspace holds a seat in it
 * (`createWorkspace` inserts their `workspaceMembers` row in the same transaction), so `writeScope`
 * answers that workspace and every row the owner writes carries it - while their session is not
 * pinned to one, so `principal.workspaceId` is null. The guard then refused the owner their own
 * goals, habits, quotes, ideas, images and palace entries on any install with a workspace.
 *
 * The fix is one side of one comparison: `writeScope(principal).workspaceId`, which is the scope
 * that put the workspace on the row in the first place. The deck guard asks the same question the
 * same way, so both are pinned here.
 *
 * Both directions are asserted, because a guard that serves everyone is as wrong as one that serves
 * no one: the unpinned owner reaches the row in their own workspace, and a member pinned elsewhere
 * is refused it.
 *
 * Nothing here was run. The command that would: `bun test apps/web/tests/row-scope-uses-write-scope.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import '@learning-hub/db/migrations'
import { getDb } from '@learning-hub/db/client'
import { createWorkspace, memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { CAP_ALL, type Principal } from '@learning-hub/core/auth/index'
import { requireRowInCallerScope } from '@/server/row-workspace'
import { requireDeckRowInCallerWorkspace } from '@/server/deck-scope'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-row-scope-')), 't.db')

/** A workspace the caller holds no seat in. */
const ELSEWHERE = 'ws-somewhere-else'

let owner: TestOwner
let ownerSeat: string
let ownerPrincipal: Principal
let memberElsewhere: Principal

beforeAll(async () => {
  owner = await makeTestOwner()
  createWorkspace(
    {
      name: 'Owner workspace',
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db: getDb() },
  )
  // The seat the workspace row gave the owner, read back rather than assumed.
  ownerSeat = memberWorkspaces(owner.actorId)[0]!.workspaceId
  // The owner's session: not pinned to a workspace, and the install owner.
  ownerPrincipal = {
    actorId: owner.actorId,
    workspaceId: null,
    capabilities: [CAP_ALL],
    isOwner: true,
    via: 'session',
  } as Principal
  // A member session pinned to a workspace that is not the owner's.
  memberElsewhere = {
    actorId: 'actor-member-elsewhere',
    workspaceId: ELSEWHERE,
    capabilities: [],
    isOwner: false,
    via: 'session',
  } as Principal
})

describe('the unpinned owner reaches the rows they wrote', () => {
  it('serves a row in the workspace the owner created', () => {
    expect(() => requireRowInCallerScope(ownerSeat, ownerPrincipal)).not.toThrow()
  })

  it('serves a deck in the workspace the owner created', () => {
    expect(() => requireDeckRowInCallerWorkspace(ownerPrincipal, ownerSeat)).not.toThrow()
  })

  it('still serves an install-level row, which is what the owner writes with no seat', () => {
    expect(() => requireRowInCallerScope(null, ownerPrincipal)).not.toThrow()
  })
})

describe('a member pinned elsewhere is still refused', () => {
  it('refuses a row in another workspace', () => {
    expect(() => requireRowInCallerScope(ownerSeat, memberElsewhere)).toThrow()
  })

  it('refuses a deck in another workspace', () => {
    expect(() => requireDeckRowInCallerWorkspace(memberElsewhere, ownerSeat)).toThrow()
  })

  it('serves a row in their own workspace', () => {
    expect(() => requireRowInCallerScope(ELSEWHERE, memberElsewhere)).not.toThrow()
  })
})
