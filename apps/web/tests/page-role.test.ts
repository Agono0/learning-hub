/**
 * `pageAccessFor` (spec 04 PGS-320, used by spec 09 COL-431 and COL-433): who may do what on a page.
 * It replaced `pageRoleFor`, a second resolver that read every grant row as an allow, so a deny never
 * applied. These tests were `pageRoleFor`'s and now pin the one resolver.
 *
 * They are the definition: owner, each grant level, a grant on an
 * ancestor, a grant on the page itself, and an actor with no relationship at all.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-page-role-')), 'db.sqlite')

let db: typeof import('@learning-hub/db')
let workspaceId: string
let rootId: string
let childId: string
let grandchildId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  // A fresh test database has no owner yet; the owner test needs one to mean anything.
  db.db
    .insert(db.ownerIdentity)
    .values({
      id: 'owner-row',
      actorId: 'owner-actor',
      ownerMode: 'fresh',
      pairingId: 'pairing-1',
      createdAt: new Date().toISOString(),
    })
    .run()
  workspaceId = db.createPageWorkspace('Roles', db.db).id
  rootId = db.createStoredPage({ workspaceId, title: 'Root' }).id
  childId = db.createStoredPage({ workspaceId, title: 'Child', parentId: rootId }).id
  grandchildId = db.createStoredPage({ workspaceId, title: 'Grandchild', parentId: childId }).id
})

const role = (pageId: string, actorId: string) => {
  const out = db.pageAccessFor({ pageId, workspaceId, principalId: actorId })
  if (typeof out === 'string') throw new Error('unexpected depth error')
  return out
}

describe('pageAccessFor', () => {
  it('gives the owner the widest role on any page', () => {
    const owner = db.getOwnerActorId({ db: db.db })
    expect(owner).toBe('owner-actor')
    const out = role(grandchildId, owner ?? '')
    expect(out.role).toBe('owner')
    expect(out.source).toBe('workspace')
  })

  it('gives an actor with no relationship no role at all', () => {
    const out = role(childId, 'stranger')
    expect(out.role).toBeNull()
    expect(out.source).toBe('none')
  })

  it.each([
    // `pageRoleFor` said owner for a full grant; the resolver every page route uses says admin.
    ['full', 'admin'],
    ['edit', 'editor'],
    ['comment', 'commenter'],
    ['view', 'viewer'],
  ] as const)('maps a %s grant on the page itself to %s', (level, expected) => {
    const actorId = `actor-${level}`
    db.setPageGrant({ pageId: childId, principalId: actorId, level })
    const out = role(childId, actorId)
    expect(out.role).toBe(expected)
    expect(out.source).toBe('page')
  })

  it('lets a grant on an ancestor reach a page below it', () => {
    db.setPageGrant({ pageId: rootId, principalId: 'actor-tree', level: 'edit', scope: 'tree' })
    const out = role(grandchildId, 'actor-tree')
    expect(out.role).toBe('editor')
    // The grant that decided is the ancestor's, and the source says it was inherited from the tree.
    expect(out.source).toBe('tree')
  })

  it('prefers a grant on the page over a wider grant on an ancestor', () => {
    db.setPageGrant({ pageId: rootId, principalId: 'actor-both', level: 'full' })
    db.setPageGrant({ pageId: childId, principalId: 'actor-both', level: 'view' })
    const out = role(childId, 'actor-both')
    expect(out.role).toBe('viewer')
    expect(out.source).toBe('page')
  })

  it('does not let one actor’s grant reach another actor', () => {
    db.setPageGrant({ pageId: childId, principalId: 'actor-a', level: 'edit' })
    expect(role(childId, 'actor-b').role).toBeNull()
  })

  it('answers a page in another workspace with no role', () => {
    const other = db.createPageWorkspace('Other', db.db).id
    const out = db.pageAccessFor({ pageId: childId, workspaceId: other, principalId: 'stranger' })
    if (typeof out === 'string') throw new Error(`unexpected depth error: ${out}`)
    expect(out.role).toBeNull()
  })

  it('lets a deny on the page beat a grant on an ancestor', () => {
    db.setPageGrant({ pageId: rootId, principalId: 'actor-deny', level: 'edit' })
    db.setPageGrant({ pageId: childId, principalId: 'actor-deny', level: 'view', effect: 'deny' })
    const out = db.pageAccessFor({
      pageId: childId,
      workspaceId,
      principalId: 'actor-deny',
    })
    expect(typeof out === 'string' ? out : out.role).toBeNull()
  })
})
