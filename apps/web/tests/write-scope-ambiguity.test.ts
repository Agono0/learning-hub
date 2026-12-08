/**
 * writeScope resolves one seat, the install's own for none, and refuses to guess among several
 * (#8304).
 *
 * `memberWorkspaces(actorId)[0]` ordered by `joinedAt` wrote into whichever workspace the caller
 * joined first, and nothing in the row or the response said a choice had been made. A write scope
 * that throws is found in a test; a write scope that guesses is found in someone's data weeks later.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import '@learning-hub/db/migrations'
import { getDb } from '@learning-hub/db/client'
import { createWorkspace, memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { CAP_ALL, type Principal } from '@learning-hub/core/auth/index'
import { writeScope } from '@/server/write-scope'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-write-scope-')), 't.db')

let owner: TestOwner

/** The install owner's session: not pinned to a workspace. */
const unpinned = (actorId: string): Principal =>
  ({
    actorId,
    workspaceId: null,
    capabilities: [CAP_ALL],
    isOwner: true,
    via: 'session',
  }) as Principal

const makeWorkspace = (name: string): string =>
  createWorkspace(
    {
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    },
    { db: getDb() },
  ).workspaceId

beforeAll(async () => {
  owner = await makeTestOwner()
})

describe('writeScope', () => {
  it('answers the install own content when the caller holds no seat', () => {
    expect(writeScope(unpinned(owner.actorId))).toEqual({ workspaceId: null })
  })

  it('answers the one seat the caller holds', () => {
    const only = makeWorkspace('Only workspace')
    expect(memberWorkspaces(owner.actorId).length).toBe(1)
    expect(writeScope(unpinned(owner.actorId))).toEqual({ workspaceId: only })
  })

  it('refuses to choose between two seats rather than answering the first', () => {
    makeWorkspace('Second workspace')
    expect(memberWorkspaces(owner.actorId).length).toBe(2)
    expect(() => writeScope(unpinned(owner.actorId))).toThrow(/more than one workspace/)
  })

  it('answers the pin when the session names a workspace', () => {
    const seats = memberWorkspaces(owner.actorId)
    const pinned = { ...unpinned(owner.actorId), workspaceId: seats[1]!.workspaceId } as Principal
    expect(writeScope(pinned)).toEqual({ workspaceId: seats[1]!.workspaceId })
  })
})
