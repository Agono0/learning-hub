/**
 * Member removal moves the person's content (spec 11 PRM-103) and the owner is
 * never removable (PRM-104 rule 6).
 *
 * The move happens in the same transaction as the removal, so a failure leaves
 * nobody's pages owned by a principal with no access. The audit event carries
 * counts per content type, never every id (PRM-103 rule 5).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createWorkspace,
  initDb,
  listWorkspaceAudit,
  pageWorkspaces,
  removeMember,
  setDb,
  workspaceMembers,
  workspacePages,
  type LearningHubDB,
} from '../src/index'
import { ValidationError } from '../src/review-service'

let db: LearningHubDB
const NOW = '2026-02-01T09:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-reassign-')), 'db.sqlite') })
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

function addPage(workspaceId: string, ownerPrincipalId: string | null): string {
  const existing = db
    .select()
    .from(pageWorkspaces)
    .all()
    .some((w) => w.id === workspaceId)
  if (!existing)
    db.insert(pageWorkspaces).values({ id: workspaceId, name: 'Studio', createdAt: 1 }).run()
  const id = `page-${Math.random().toString(36).slice(2, 10)}`
  db.insert(workspacePages)
    .values({
      id,
      workspaceId,
      parentId: null,
      kind: 'doc',
      title: 'Handbook',
      icon: null,
      cover: null,
      properties: {},
      position: 'a',
      locked: false,
      ownerPrincipalId,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      deletedRootId: null,
    })
    .run()
  return id
}

describe('removal moves the member’s content (PRM-103)', () => {
  it('reassigns their pages to the chosen principal and keeps the page ids', () => {
    const { workspaceId, owner, admin, editor } = setup()
    const pageId = addPage(workspaceId, editor)
    const result = removeMember(
      {
        workspaceId,
        actorId: owner.id,
        memberId: editor,
        branch: 'transfer',
        reassignTo: admin,
      },
      { db, now: NOW },
    )
    expect(result.reassigned.pages).toBe(1)
    const page = db
      .select()
      .from(workspacePages)
      .all()
      .find((p) => p.id === pageId)!
    expect(page.ownerPrincipalId).toBe(admin)
    expect(page.id).toBe(pageId)
  })

  it('records counts per content type in the audit event, not the ids', () => {
    const { workspaceId, owner, admin, editor } = setup()
    addPage(workspaceId, editor)
    addPage(workspaceId, editor)
    removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'transfer', reassignTo: admin },
      { db, now: NOW },
    )
    const entry = listWorkspaceAudit(workspaceId, { db }).find(
      (a) => a.action === 'member.removed',
    )!
    const recorded = JSON.stringify(entry)
    expect(recorded).toContain('"pages":2')
    expect(recorded).not.toContain('page-')
  })

  it('refuses a removal that would leave content without a target', () => {
    const { workspaceId, owner, editor } = setup()
    addPage(workspaceId, editor)
    expect(() =>
      removeMember(
        { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
        { db, now: NOW },
      ),
    ).toThrow(ValidationError)
  })

  it('still removes a member who owns nothing without a target', () => {
    const { workspaceId, owner, editor } = setup()
    const result = removeMember(
      { workspaceId, actorId: owner.id, memberId: editor, branch: 'archive' },
      { db, now: NOW },
    )
    expect(result.reassigned.pages).toBe(0)
  })
})

describe('the owner is never removable (PRM-104 rule 6)', () => {
  it('refuses even when a second owner exists', () => {
    const { workspaceId, owner } = setup()
    const second = `m-${Math.random().toString(36).slice(2, 10)}`
    db.insert(workspaceMembers)
      .values({
        id: second,
        workspaceId,
        email: 'second@studio.com',
        displayName: 'Second',
        role: 'owner',
        state: 'active',
        joinedAt: NOW,
      })
      .run()
    expect(() =>
      removeMember(
        { workspaceId, actorId: second, memberId: owner.id, branch: 'archive' },
        { db, now: NOW },
      ),
    ).toThrow(/owner cannot be removed/)
  })
})
