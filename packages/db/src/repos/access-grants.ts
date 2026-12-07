/**
 * Page grants and share links (L5c, spec 11 PRM-004 to PRM-011, PRM-107).
 *
 * The rules are the pure ones in `@learning-hub/core/access`; this file loads rows, asks them, and
 * writes the audit event in the same transaction as the change (PRM-040 rule 5). Whoever changes
 * a grant must be an active member who holds `sharing.invite` or `members.role`, and may grant a
 * role only up to their own (PRM-107). A link carries viewer or commenter, never more (PRM-011).
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  checkGrantCeiling,
  checkLinkRole,
  effectiveRole,
  expiryFromChoice,
  hashLinkToken,
  newLinkToken,
  resolveLink,
  type EffectiveRole,
  type GrantEffect,
  type GrantScope,
  type LinkExpiryChoice,
  type LinkRole,
  type PageGrant,
  type PrincipalKind,
} from '@learning-hub/core/access/index'
import { BUILTIN_ROLES, type BuiltinRole } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import { accessGrants, accessLinks, workspaceMembers } from '../schema'
import { ValidationError } from '../review-service'
import { appendAuditEvent, loadMemberCapabilities } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; nowMs?: number }

export class AccessRefusal extends Error {
  constructor(
    readonly reason: string,
    readonly status: 403 | 404 = 403,
  ) {
    super(reason)
  }
}

function newId(prefix: string): string {
  const b = new Uint8Array(12)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function asBuiltin(role: string | null): BuiltinRole | null {
  return role && (BUILTIN_ROLES as readonly string[]).includes(role) ? (role as BuiltinRole) : null
}

export interface GrantView {
  id: string
  pageId: string
  scope: GrantScope
  principalKind: PrincipalKind
  principalId: string
  role: BuiltinRole
  effect: GrantEffect
  expiresAtMs: number | null
}

function toView(r: typeof accessGrants.$inferSelect): GrantView {
  return {
    id: r.id,
    pageId: r.pageId,
    scope: r.scope as GrantScope,
    principalKind: r.principalKind as PrincipalKind,
    principalId: r.principalId,
    role: r.role as BuiltinRole,
    effect: r.effect as GrantEffect,
    expiresAtMs: r.expiresAtMs,
  }
}

/** The actor behind a change: an active member who may share. Anything else is a plain refusal. */
function sharer(workspaceId: string, actorId: string, db: LearningHubDB) {
  const who = loadMemberCapabilities(workspaceId, actorId, { db })
  if (!who.active) throw new AccessRefusal('not_a_member')
  return { ...who, role: asBuiltin(who.role) }
}

export function listPageAccessGrants(
  workspaceId: string,
  pageId: string,
  opts: Opts = {},
): GrantView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(accessGrants)
    .where(and(eq(accessGrants.workspaceId, workspaceId), eq(accessGrants.pageId, pageId)))
    .orderBy(asc(accessGrants.createdAt))
    .all()
    .map(toView)
}

export interface SetGrantInput {
  workspaceId: string
  actorId: string
  pageId: string
  scope: GrantScope
  principalKind: PrincipalKind
  principalId: string
  role: string
  effect?: GrantEffect
  expiresAtMs?: number | null
  /** Title of the page now, kept in the audit event so a deleted page still reads (PRM-042). */
  pageTitle?: string | null
}

/** Create or replace the one grant a principal holds on a page. */
export function setAccessGrant(input: SetGrantInput, opts: Opts = {}): GrantView {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const actor = sharer(input.workspaceId, input.actorId, db)
  const target = asBuiltin(input.role)
  if (!target) throw new ValidationError('unknown_role')
  const effect: GrantEffect = input.effect ?? 'allow'
  const expires = input.expiresAtMs ?? null
  if (expires !== null && expires <= nowMs) throw new ValidationError('expiry_in_the_past')

  const existing = db
    .select()
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.workspaceId, input.workspaceId),
        eq(accessGrants.pageId, input.pageId),
        eq(accessGrants.principalKind, input.principalKind),
        eq(accessGrants.principalId, input.principalId),
      ),
    )
    .get()
  const ceiling = checkGrantCeiling({
    actorRole: actor.role,
    actorCapabilities: actor.capabilities,
    actorIsServiceToken: false,
    targetRole: target,
    existingRole: existing ? asBuiltin(existing.role) : null,
  })
  if (!ceiling.ok) throw new AccessRefusal(ceiling.reason)

  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const id = existing?.id ?? newId('gr')
    const row = {
      id,
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      scope: input.scope,
      principalKind: input.principalKind,
      principalId: input.principalId,
      role: target,
      effect,
      expiresAtMs: expires,
      createdBy: input.actorId,
      createdAt: existing?.createdAt ?? new Date(nowMs).toISOString(),
    }
    if (existing) {
      handle.update(accessGrants).set(row).where(eq(accessGrants.id, id)).run()
    } else {
      handle.insert(accessGrants).values(row).run()
    }
    appendAuditEvent(handle, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'grant.created',
      target: input.pageId,
      targetTitle: input.pageTitle ?? null,
      oldValue: existing ? { role: existing.role, effect: existing.effect } : null,
      newValue: {
        principal: input.principalId,
        kind: input.principalKind,
        role: target,
        effect,
        scope: input.scope,
      },
    })
    return toView(row as typeof accessGrants.$inferSelect)
  }, db)
}

export function removeAccessGrant(
  input: { workspaceId: string; actorId: string; grantId: string; pageTitle?: string | null },
  opts: Opts = {},
): boolean {
  const db = opts.db ?? getDb()
  const actor = sharer(input.workspaceId, input.actorId, db)
  const row = db
    .select()
    .from(accessGrants)
    .where(and(eq(accessGrants.id, input.grantId), eq(accessGrants.workspaceId, input.workspaceId)))
    .get()
  if (!row) return false
  const ceiling = checkGrantCeiling({
    actorRole: actor.role,
    actorCapabilities: actor.capabilities,
    actorIsServiceToken: false,
    targetRole: 'viewer',
    existingRole: asBuiltin(row.role),
  })
  if (!ceiling.ok) throw new AccessRefusal(ceiling.reason)
  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    handle.delete(accessGrants).where(eq(accessGrants.id, row.id)).run()
    appendAuditEvent(handle, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'grant.removed',
      target: row.pageId,
      targetTitle: input.pageTitle ?? null,
      oldValue: { principal: row.principalId, role: row.role, effect: row.effect },
    })
  }, db)
  return true
}

/**
 * What a member can do on a page right now (PRM-004 to PRM-008). Group ids and the page's
 * ancestors come from the caller, who owns the page tree.
 */
export function resolveMemberPageRole(
  input: {
    workspaceId: string
    memberId: string
    pageId: string
    ancestorIds?: readonly string[]
    groupIds?: readonly string[]
    pageTrashed?: boolean
  },
  opts: Opts = {},
): EffectiveRole | 'ancestor_depth_exceeded' {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const m = db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.id, input.memberId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .get()
  const workspaceRole = m && m.state === 'active' ? asBuiltin(m.role) : null
  // PRM-104: a removed or suspended member holds nothing, whatever rows are left behind.
  if (!m || m.state !== 'active') {
    return { role: null, source: 'none', grantId: null, denied: false }
  }
  const grants: PageGrant[] = db
    .select()
    .from(accessGrants)
    .where(eq(accessGrants.workspaceId, input.workspaceId))
    .all()
    .map((g) => ({ ...toView(g), pageTrashed: input.pageTrashed ?? false }))
  return effectiveRole({
    principalId: input.memberId,
    groupIds: input.groupIds ?? [],
    workspaceRole,
    pageId: input.pageId,
    ancestorIds: input.ancestorIds ?? [],
    grants,
    nowMs,
  })
}

export interface LinkView {
  id: string
  pageId: string
  role: LinkRole
  expiresAtMs: number | null
  revokedAtMs: number | null
  createdBy: string
}

function linkView(r: typeof accessLinks.$inferSelect): LinkView {
  return {
    id: r.id,
    pageId: r.pageId,
    role: r.role as LinkRole,
    expiresAtMs: r.expiresAtMs,
    revokedAtMs: r.revokedAtMs,
    createdBy: r.createdBy,
  }
}

/** Create a link. The token is returned once; only its hash is kept. */
export async function createAccessLink(
  input: {
    workspaceId: string
    actorId: string
    pageId: string
    role: string
    expiry: LinkExpiryChoice
    pageTitle?: string | null
  },
  opts: Opts = {},
): Promise<{ link: LinkView; token: string }> {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const actor = sharer(input.workspaceId, input.actorId, db)
  if (!actor.capabilities.includes('sharing.invite')) throw new AccessRefusal('no_capability')
  const checked = checkLinkRole(input.role)
  if (!checked.ok) throw new ValidationError(checked.error)
  const token = newLinkToken((n) => globalThis.crypto.getRandomValues(new Uint8Array(n)))
  const tokenHash = await hashLinkToken(token)
  const row = {
    id: newId('ln'),
    workspaceId: input.workspaceId,
    pageId: input.pageId,
    tokenHash,
    role: checked.role,
    expiresAtMs: expiryFromChoice(input.expiry, nowMs),
    revokedAtMs: null,
    createdBy: input.actorId,
    createdAt: new Date(nowMs).toISOString(),
  }
  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    handle.insert(accessLinks).values(row).run()
    appendAuditEvent(handle, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'link.created',
      target: input.pageId,
      targetTitle: input.pageTitle ?? null,
      newValue: { linkId: row.id, role: row.role, expiresAtMs: row.expiresAtMs },
    })
  }, db)
  return { link: linkView(row), token }
}

export function listAccessLinks(workspaceId: string, pageId: string, opts: Opts = {}): LinkView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(accessLinks)
    .where(and(eq(accessLinks.workspaceId, workspaceId), eq(accessLinks.pageId, pageId)))
    .orderBy(asc(accessLinks.createdAt))
    .all()
    .map(linkView)
}

export function revokeAccessLink(
  input: { workspaceId: string; actorId: string; linkId: string; pageTitle?: string | null },
  opts: Opts = {},
): boolean {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const actor = sharer(input.workspaceId, input.actorId, db)
  if (!actor.capabilities.includes('sharing.invite')) throw new AccessRefusal('no_capability')
  const row = db
    .select()
    .from(accessLinks)
    .where(and(eq(accessLinks.id, input.linkId), eq(accessLinks.workspaceId, input.workspaceId)))
    .get()
  if (!row || row.revokedAtMs !== null) return false
  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    handle.update(accessLinks).set({ revokedAtMs: nowMs }).where(eq(accessLinks.id, row.id)).run()
    appendAuditEvent(handle, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'link.revoked',
      target: row.pageId,
      targetTitle: input.pageTitle ?? null,
      oldValue: { linkId: row.id, role: row.role },
    })
  }, db)
  return true
}

/** The role a presented token carries on its page, or one "not active" answer (PRM-011 rule 4). */
export async function resolveAccessLinkToken(
  token: string,
  opts: Opts = {},
): Promise<
  { active: true; role: LinkRole; pageId: string; workspaceId: string } | { active: false }
> {
  const db = opts.db ?? getDb()
  const hash = await hashLinkToken(token)
  const row = db.select().from(accessLinks).where(eq(accessLinks.tokenHash, hash)).get()
  if (!row) return { active: false }
  const res = await resolveLink(
    token,
    [
      {
        tokenHash: row.tokenHash,
        role: row.role as LinkRole,
        expiresAtMs: row.expiresAtMs,
        revokedAtMs: row.revokedAtMs,
      },
    ],
    opts.nowMs ?? Date.now(),
  )
  return res.active
    ? { active: true, role: res.role, pageId: row.pageId, workspaceId: row.workspaceId }
    : { active: false }
}
