/**
 * The access overview read model against a real database (spec 11.103, PRM-1070 to PRM-1079).
 *
 * Every case here runs on an isolated temp database that `initDb` builds by running the migrations
 * for real, so the counts are the ones the product would show, not a fixture's idea of them.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { accessOverviewRepo, initDb, setDb, type LearningHubDB } from '../src/index'
import {
  pageShareGrants,
  pageWorkspaceMembers,
  pageWorkspaces,
  workspaceMembers,
  workspacePages,
  workspaces,
} from '../src/schema'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-overview-')), 'o.db') })
  setDb(db)

  db.insert(workspaces)
    .values([
      {
        id: 'tenant-1',
        name: 'Tenant',
        slug: 'tenant',
        createdBy: 'actor-1',
        createdWith: {},
      },
    ])
    .run()
  db.insert(workspaceMembers)
    .values([
      {
        id: 'm-1',
        workspaceId: 'tenant-1',
        email: 'a@example.com',
        displayName: 'A',
        role: 'editor',
        state: 'active',
        actorId: 'actor-1',
      },
      {
        id: 'm-2',
        workspaceId: 'tenant-1',
        email: 'paused@example.com',
        displayName: 'Paused',
        role: 'viewer',
        state: 'suspended',
        actorId: 'actor-2',
      },
    ])
    .run()

  db.insert(pageWorkspaces)
    .values([
      { id: 'pw-1', name: 'Pages', createdAt: 1 },
      { id: 'pw-2', name: 'Second', createdAt: 1 },
    ])
    .run()
  db.insert(pageWorkspaceMembers)
    .values([
      { workspaceId: 'pw-1', principalId: 'actor-1', role: 'editor', state: 'active', addedAt: 1 },
      {
        workspaceId: 'pw-2',
        principalId: 'actor-2',
        role: 'viewer',
        state: 'suspended',
        addedAt: 1,
      },
    ])
    .run()
  db.insert(workspacePages)
    .values([
      {
        id: 'pg-folder',
        workspaceId: 'pw-1',
        parentId: null,
        kind: 'doc',
        title: 'Folder',
        properties: {},
        position: 'a',
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'pg-a',
        workspaceId: 'pw-1',
        parentId: 'pg-folder',
        kind: 'doc',
        title: 'Inside',
        properties: {},
        position: 'a',
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'pg-b',
        workspaceId: 'pw-1',
        parentId: null,
        kind: 'doc',
        title: 'Root page',
        properties: {},
        position: 'b',
        createdAt: 1,
        updatedAt: 1,
      },
    ])
    .run()
  // One deny row pins `Inside` away from the person, so the count is grants and not the tree.
  db.insert(pageShareGrants)
    .values([
      {
        pageId: 'pg-a',
        principalId: 'actor-1',
        level: 'view',
        role: 'viewer',
        scope: 'page',
        effect: 'deny',
        principalKind: 'user',
        expiresAt: null,
        createdAt: 1,
      },
    ])
    .run()
})

it('lists a member tenant workspace with the role they hold', () => {
  const read = accessOverviewRepo.readAccessOverview({ principalId: 'actor-1' }, { db })
  const tenant = read.rows.find((r) => r.workspaceId === 'tenant-1')!
  expect(tenant.name).toBe('Tenant')
  expect(tenant.role).toBe('editor')
  expect(tenant.guest).toBe(false)
})

it('counts the items a person can read, from grants, on a real migrated database', () => {
  const read = accessOverviewRepo.readAccessOverview({ principalId: 'actor-1' }, { db })
  const pages = read.rows.find((r) => r.workspaceId === 'pw-1')!
  // Folder and Root page are readable through the workspace role; Inside is denied by its own row.
  expect(pages.reachableCount).toBe(2)
  const items = read.items
    .get('pw-1')!
    .map((i) => i.title)
    .sort()
  expect(items).toEqual(['Folder', 'Root page'])
})

it('hides the count of a suspended page workspace', () => {
  const read = accessOverviewRepo.readAccessOverview({ principalId: 'actor-2' }, { db })
  const row = read.rows.find((r) => r.workspaceId === 'pw-2')!
  expect(row.suspended).toBe(true)
  expect(row.reachableCount).toBeNull()
})

it('records an admin read before the view and lists it back', () => {
  accessOverviewRepo.recordOverviewRead(
    {
      workspaceId: 'tenant-1',
      adminId: 'actor-9',
      memberId: 'actor-1',
      at: '2026-12-03T10:00:00.000Z',
    },
    { db },
  )
  const rows = accessOverviewRepo.listOverviewReads({ workspaceId: 'tenant-1' }, { db })
  expect(rows[0]).toEqual({
    adminId: 'actor-9',
    memberId: 'actor-1',
    at: '2026-12-03T10:00:00.000Z',
  })
})

it('records the person own export as one line in their activity', () => {
  accessOverviewRepo.recordOverviewExport(
    { workspaceId: 'tenant-1', memberId: 'actor-1', rows: 3, at: '2026-12-03T10:05:00.000Z' },
    { db },
  )
  const rows = accessOverviewRepo.listOverviewReads({ workspaceId: 'tenant-1' }, { db })
  // The export is a different action, so it never shows up as an admin read.
  expect(rows).toHaveLength(1)
})
