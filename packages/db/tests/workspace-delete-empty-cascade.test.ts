/**
 * The one-step empty delete must clear every table that points at the workspace.
 *
 * `deleteEmptyWorkspace` (ADX-006, WCR-004) cleared three of the thirteen tables whose foreign key
 * points at `workspaces.id` - settings, members and slug redirects - and none of the thirteen
 * declares ON DELETE, so the other ten stayed. The reachable case is an invite that was sent and
 * never accepted: `workspaceEmptinessCounts` counts members beyond the owner, not pending invites,
 * so that workspace reads as empty, the delete passes every rule, and `tx.delete(workspaces)` then
 * throws `FOREIGN KEY constraint failed`. Because the whole thing runs inside `withTransaction`, the
 * throw rolls the clears back: the damage is not the forms bug's half-delete, it is a workspace that
 * cannot be deleted by any path, and the owner is told nothing they can act on.
 *
 * What this file pins:
 *  - the reachable case deletes, and leaves nothing behind in any of the thirteen;
 *  - a canceled scheduled delete does not make an empty workspace undeletable;
 *  - a legal hold and a suspension refuse the delete with a stated reason and leave the workspace
 *    whole (SUS-001 rule 7, SUS-002). Those two are deliberately not cleared: the row is the state
 *    that freezes deletion, and erasing it to let the delete through would destroy the reason it
 *    existed;
 *  - the child list comes from the schema, not from a list kept here, so a fourteenth child is
 *    measured rather than remembered.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/sqlite-core'
import { isWorkspaceEmpty } from '@learning-hub/core/workspace'
import * as schema from '../src/schema'
import {
  cancelWorkspaceDelete,
  changeWorkspaceSlug,
  createCustomRole,
  createInvite,
  createWorkspace,
  deleteEmptyWorkspace,
  initDb,
  inviteMailRepo,
  isSlugAvailable,
  limitWarningsRepo,
  registerDomain,
  scheduleWorkspaceDelete,
  workspaceEmptinessCounts,
  workspaceLegalHolds,
  workspaceMembers,
  workspaceRulesRepo,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

const NOW = '2026-01-10T12:00:00.000Z'

function setup() {
  const created = createWorkspace(
    {
      name: 'Team',
      slug: `team-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@team.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  return { created, owner }
}

/** Every table whose foreign key points at `workspaces.id`, read from the schema. */
function workspaceChildren(): { table: string; onDelete?: string }[] {
  const children: { table: string; onDelete?: string }[] = []
  for (const value of Object.values(schema)) {
    if (typeof value !== 'object' || value === null) continue
    let config
    try {
      config = getTableConfig(value as never)
    } catch {
      continue
    }
    for (const fk of config.foreignKeys ?? []) {
      const target = getTableConfig(fk.reference().foreignTable as never).name
      if (target === 'workspaces') children.push({ table: config.name, onDelete: fk.onDelete })
    }
  }
  return children
}

/** The child tables that still hold a row for this workspace. */
function childrenWithRows(workspaceId: string): string[] {
  const withRows: string[] = []
  for (const { table } of workspaceChildren()) {
    const rows = db.all<{ n: number }>(
      sql`select count(*) as n from ${sql.raw(table)} where workspace_id = ${workspaceId}`,
    )
    if ((rows[0]?.n ?? 0) > 0) withRows.push(table)
  }
  return withRows.sort()
}

/** An invite that was sent and never accepted: the row, and the mail event that proves it went. */
function inviteNobodyAccepted(workspaceId: string, ownerId: string) {
  const invite = createInvite(
    { workspaceId, actorId: ownerId, email: 'pending@x.com', role: 'viewer' },
    { db, now: NOW },
  )
  inviteMailRepo.appendMailEvent(
    workspaceId,
    {
      inviteId: invite.inviteId,
      address: 'pending@x.com',
      state: 'sent',
      bounceKind: null,
      actorId: ownerId,
      source: 'invite-send',
      at: NOW,
    },
    { db },
  )
  return invite
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ws-delete-')), 'ws.db') })
})

describe('the empty delete clears the workspace whole', () => {
  it('deletes a workspace whose only trace is an invite nobody accepted', () => {
    const { created, owner } = setup()
    inviteNobodyAccepted(created.workspaceId, owner.id)
    // The counts do not see a pending invite, so this workspace reads as empty and takes the
    // one-step path. Before the fix, that path threw FOREIGN KEY constraint failed and rolled back.
    expect(isWorkspaceEmpty(workspaceEmptinessCounts(created.workspaceId, { db }))).toBe(true)

    const done = deleteEmptyWorkspace(
      { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
      { db },
    )

    expect(done.deleted).toBe(true)
    expect(done.slugFreed).toBe(created.slug)
    expect(childrenWithRows(created.workspaceId)).toEqual([])
    expect(isSlugAvailable(created.slug, NOW, db)).toBe(true)
  })

  it('a canceled scheduled delete does not make an empty workspace undeletable', () => {
    const { created, owner } = setup()
    scheduleWorkspaceDelete(
      { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
      { db, now: NOW },
    )
    cancelWorkspaceDelete({ workspaceId: created.workspaceId, actorId: owner.id }, { db, now: NOW })
    // The canceled attempt leaves its row behind, and that row points at the workspace.
    expect(childrenWithRows(created.workspaceId)).toContain('workspace_deletions')

    const done = deleteEmptyWorkspace(
      { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
      { db },
    )

    expect(done.deleted).toBe(true)
    expect(childrenWithRows(created.workspaceId)).toEqual([])
  })

  it('clears every child the schema points at workspaces, in one transaction', () => {
    const { created, owner } = setup()
    const id = created.workspaceId
    createCustomRole(
      {
        workspaceId: id,
        actorId: owner.id,
        name: 'Reviewer',
        baseRole: 'viewer',
        capabilities: ['content.read'],
      },
      { db },
    )
    const invite = inviteNobodyAccepted(id, owner.id)
    registerDomain({ workspaceId: id, actorId: owner.id, domain: 'team.example' }, { db })
    scheduleWorkspaceDelete(
      { workspaceId: id, actorId: owner.id, typedName: 'Team' },
      { db, now: NOW },
    )
    cancelWorkspaceDelete({ workspaceId: id, actorId: owner.id }, { db, now: NOW })
    workspaceRulesRepo.setWorkspaceTerms(
      { workspaceId: id, actorId: owner.id, text: 'Be kind.' },
      { db, now: NOW },
    )
    workspaceRulesRepo.recordTermsAcceptance(
      {
        workspaceId: id,
        memberId: owner.id,
        invitationId: invite.inviteId,
        timezone: 'Africa/Cairo',
        explicitlyAccepted: true,
      },
      { db, now: NOW },
    )
    limitWarningsRepo.writeLedgerEntry(
      id,
      { limitKey: 'members', lastNotifiedState: 'approaching', dismissedForApproach: false },
      { db },
    )
    changeWorkspaceSlug(
      {
        workspaceId: id,
        newSlug: `team-moved-${Math.random().toString(36).slice(2, 8)}`,
        actorId: owner.id,
      },
      { db, now: NOW },
    )

    // One row in every child table that is not deliberately kept. This list is the fixture's own
    // statement of what it seeded, and the schema decides what is counted.
    expect(childrenWithRows(id)).toEqual([
      'invite_mail_events',
      'limit_warning_ledger',
      'workspace_deletions',
      'workspace_domains',
      'workspace_invites',
      'workspace_members',
      'workspace_roles',
      'workspace_settings',
      'workspace_slug_redirects',
      'workspace_terms',
      'workspace_terms_acceptances',
    ])

    const done = deleteEmptyWorkspace(
      { workspaceId: id, actorId: owner.id, typedName: 'Team' },
      { db },
    )

    expect(done.deleted).toBe(true)
    expect(childrenWithRows(id)).toEqual([])
  })
})

describe('the states that keep a workspace from being deleted', () => {
  it('refuses a legal hold by name and keeps the workspace whole (SUS-002)', () => {
    const { created, owner } = setup()
    const id = created.workspaceId
    db.insert(workspaceLegalHolds)
      .values({
        id: 'hold-empty-cascade',
        workspaceId: id,
        authorityRef: 'CASE-42',
        endsAtMs: null,
        openEnded: true,
        sinceMs: Date.parse(NOW),
        setBy: 'operator',
      })
      .run()

    let message = ''
    try {
      deleteEmptyWorkspace({ workspaceId: id, actorId: owner.id, typedName: 'Team' }, { db })
    } catch (error) {
      message = (error as Error).message
    }

    expect(message).toMatch(/legal hold/i)
    // SUS-002 rule 5: the authority reference is the operator's view, not the owner's message.
    expect(message).not.toContain('CASE-42')
    // Nothing was cleared on the way to the refusal, and the slug is still taken.
    expect(childrenWithRows(id)).toEqual([
      'workspace_legal_holds',
      'workspace_members',
      'workspace_settings',
    ])
    expect(isSlugAvailable(created.slug, NOW, db)).toBe(false)
  })

  it('refuses a suspended workspace until the suspension is lifted (SUS-001 rule 7)', () => {
    const { created, owner } = setup()
    const id = created.workspaceId
    workspaceRulesRepo.suspendByOwnerRequest(
      { workspaceId: id, actorId: owner.id },
      { db, now: NOW },
    )

    expect(() =>
      deleteEmptyWorkspace({ workspaceId: id, actorId: owner.id, typedName: 'Team' }, { db }),
    ).toThrow(/suspended/i)
    expect(childrenWithRows(id)).toContain('workspace_suspensions')

    workspaceRulesRepo.liftOwnerSuspension({ workspaceId: id, actorId: owner.id }, { db, now: NOW })
    const done = deleteEmptyWorkspace(
      { workspaceId: id, actorId: owner.id, typedName: 'Team' },
      { db },
    )

    expect(done.deleted).toBe(true)
    expect(childrenWithRows(id)).toEqual([])
  })
})
