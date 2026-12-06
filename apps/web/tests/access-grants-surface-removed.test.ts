/**
 * LH-AUTH: the /api/access/grants surface is removed, and the table it wrote stays where it was.
 *
 * There were two grant tables. `pageShareGrants` is the one `pageAccessFor` resolves from, so it
 * decides page access. `accessGrants` was written by POST /api/access/grants, which took the
 * viewer's member id from the client as a claim, and nothing in the product called it; the only
 * live use of the table is the delete in the member-removal path. The route was removed rather
 * than migrated. This file holds three things: the surface stays gone, nothing outside the
 * member-removal path touches the table, and the resolver still reads only `pageShareGrants`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  getDb,
  listPageAccessGrants,
  pageAccessFor,
  removeMember,
  setAccessGrant,
  setPageGrant,
  workspaceMembers,
} from '@learning-hub/db'
import { ownerActorId, ownerHeaders, seatOwnerIn } from './helpers/principal'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grants-')), 'db.sqlite')

const ROOT = join(WEB, '../..')
const MEMBER = 'mem-grants-removed-1'

describe('the removed surface', () => {
  it('has no handler, no app shim, and no hub registration', () => {
    expect(existsSync(join(ROOT, 'apps/web/src/server/handlers/access/grants/route.ts'))).toBe(
      false,
    )
    expect(existsSync(join(ROOT, 'apps/web/app/api/access/grants/route.ts'))).toBe(false)
    const registry = readFileSync(join(ROOT, 'apps/web/src/hub/handlers-registry.ts'), 'utf8')
    expect(registry).not.toContain("'access/grants'")
    expect(registry).not.toContain('handlers/access/grants')
  })

  it('leaves accessGrants reachable only from the member-removal path', () => {
    // Every file allowed to name the table, and why.
    const allowed = new Set([
      'packages/db/src/repos/access-grants.ts', // the repo itself, unused by the web app
      'packages/db/src/repos/index.ts', // its export
      'packages/db/src/repos/workspace-admin.ts', // PRM-104 rule 2: delete on member removal
      'packages/db/src/schema.ts', // the table definition, before the schema was split
      // The table definition, in the split schema: one file, named, because the allowance is a
      // list of files and a directory is not a file.
      'packages/db/src/schema/26-workspace-tenancy-and-admin-bundle-9-slice-9.ts',
      'packages/db/src/migrations/492-access-grants.ts', // the migration that created it
      'packages/db/src/migrations/index.ts', // the migration list
    ])
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue
        const full = join(dir, name)
        if (statSync(full).isDirectory()) walk(full)
        else if (/\.tsx?$/.test(name) && /accessGrants/.test(readFileSync(full, 'utf8'))) {
          const rel = full.slice(ROOT.length + 1)
          if (!allowed.has(rel)) offenders.push(rel)
        }
      }
    }
    walk(join(ROOT, 'apps/web/src'))
    walk(join(ROOT, 'packages/db/src'))
    walk(join(ROOT, 'packages/core/src'))
    expect(offenders).toEqual([])

    // And inside the one live path it is a delete, never a write or a read.
    const admin = readFileSync(join(ROOT, 'packages/db/src/repos/workspace-admin.ts'), 'utf8')
    expect(admin).toContain('tx.delete(accessGrants)')
    expect(admin).not.toMatch(/(insert|update|select)[\s\S]{0,80}accessGrants/)
  })
})

describe('what still works', () => {
  let H: {
    workspaces: typeof import('@/server/handlers/workspaces/route')
    pages: typeof import('@/server/handlers/pages/route')
  }
  let workspaceId = ''
  let pageId = ''

  beforeAll(async () => {
    H = {
      workspaces: await import('@/server/handlers/workspaces/route'),
      pages: await import('@/server/handlers/pages/route'),
    }
    const req = (path: string, method = 'GET', body?: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method,
        headers: {
          ...ownerHeaders(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const created = await (
      await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'Grants' }))
    ).json()
    workspaceId = created.workspace.id as string
    await seatOwnerIn(workspaceId)
    const actor = ownerActorId()
    getDb()
      .insert(workspaceMembers)
      .values({
        id: actor,
        workspaceId,
        email: 'owner@grants.test',
        displayName: 'Owner',
        role: 'owner',
        state: 'active',
        joinedAt: new Date().toISOString(),
        actorId: actor,
      })
      .run()
    // A second member, the one a grant would name.
    getDb()
      .insert(workspaceMembers)
      .values({
        id: MEMBER,
        workspaceId,
        email: 'member@grants.test',
        displayName: 'Member',
        role: 'viewer',
        state: 'active',
        joinedAt: new Date().toISOString(),
        actorId: 'actor-grants-member-1',
      })
      .run()
    const page = await (
      await H.pages.POST(req(`pages?workspaceId=${workspaceId}`, 'POST', { title: 'Granted' }))
    ).json()
    pageId = page.page.id as string
  })

  it('a row in accessGrants decides nothing; a row in pageShareGrants decides', () => {
    setAccessGrant({
      workspaceId,
      actorId: ownerActorId(),
      pageId,
      scope: 'page',
      principalKind: 'user',
      principalId: MEMBER,
      role: 'editor',
    })
    expect(pageAccessFor({ pageId, workspaceId, principalId: MEMBER })).toEqual({
      role: null,
      source: 'none',
      grantId: null,
      denied: false,
    })
    setPageGrant({ pageId, principalId: MEMBER, level: 'edit' })
    expect(pageAccessFor({ pageId, workspaceId, principalId: MEMBER })).toMatchObject({
      role: 'editor',
    })
  })

  it('member removal still deletes the accessGrants rows in the same transaction', () => {
    // Written here too, so this test does not depend on the one above having run first.
    setAccessGrant({
      workspaceId,
      actorId: ownerActorId(),
      pageId,
      scope: 'page',
      principalKind: 'user',
      principalId: MEMBER,
      role: 'editor',
    })
    expect(listPageAccessGrants(workspaceId, pageId)).toHaveLength(1)
    removeMember({ workspaceId, actorId: ownerActorId(), memberId: MEMBER, branch: 'archive' })
    expect(listPageAccessGrants(workspaceId, pageId)).toEqual([])
  })
})
