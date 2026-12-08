/**
 * Workspace rules repository (WS-1, migration 662): the stored facts the rule modules in
 * `core/workspace/*` decide over. This file reads and writes rows and asks core; it decides nothing.
 *
 * Every write that changes what a member can do lands with its audit entry in one transaction,
 * the same invariant `workspace-admin.ts` keeps (ADX-001 rule 10).
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  setTerms,
  recordAcceptance,
  type WorkspaceTerms,
} from '@learning-hub/core/workspace/terms-acceptance'
import {
  retentionPaused,
  type LegalHold,
  type Suspension,
  type SuspensionReason,
} from '@learning-hub/core/workspace/suspension'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  workspaceDomains,
  workspaceInvites,
  workspaceLegalHolds,
  workspaceSuspensions,
  workspaceTerms,
  workspaceTermsAcceptances,
} from '../schema'
import { requireCapability, writeAudit } from './workspace-admin'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

export interface StoredAcceptance {
  memberId: string
  version: number
  acceptedAt: string
  timezone: string
  invitationId: string
}

export function readSuspension(workspaceId: string, opts: Opts = {}): Suspension | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceSuspensions)
    .where(eq(workspaceSuspensions.workspaceId, workspaceId))
    .get()
  return row
    ? { reason: row.reason as SuspensionReason, sinceMs: row.sinceMs, endsAtMs: row.endsAtMs }
    : null
}

type HoldRow = typeof workspaceLegalHolds.$inferSelect

/** The four stored facts a hold decision reads, from whichever row carries them. */
function toLegalHold(row: HoldRow): LegalHold {
  return {
    authorityRef: row.authorityRef,
    endsAtMs: row.endsAtMs,
    openEnded: row.openEnded,
    sinceMs: row.sinceMs,
  }
}

/**
 * The hold that covers what was asked about, or null (#6371).
 *
 * A hold names one workspace or the install, and a hold on the install covers every workspace, so a
 * workspace asks for its own row first and the install's after that: its own row is the specific
 * answer, and the install's covers a workspace that has none. `readLegalHold(null)` asks about the
 * install itself.
 *
 * Null is still the only answer this tree gives in production: nothing writes
 * `workspace_legal_holds` (`LEGAL_HOLD_HAS_WRITER` in `core/workspace/suspension`), so a row exists
 * only where a test seeded it. Both halves are read here so every refusal asks the same question.
 */
export function readLegalHold(workspaceId: string | null, opts: Opts = {}): LegalHold | null {
  const db = opts.db ?? getDb()
  if (workspaceId !== null) {
    const own = db
      .select()
      .from(workspaceLegalHolds)
      .where(eq(workspaceLegalHolds.workspaceId, workspaceId))
      .get()
    if (own) return toLegalHold(own)
  }
  const install = db
    .select()
    .from(workspaceLegalHolds)
    .where(isNull(workspaceLegalHolds.workspaceId))
    .get()
  return install ? toLegalHold(install) : null
}

/**
 * The workspaces whose retention is paused right now, which is what a legal hold does and the only
 * thing it does (SUS-002 rule 2: a hold freezes deletion and retention, and leaves reading, writing
 * and export alone). A sweep asks this before it deletes on a clock; nothing else asks it.
 *
 * A hold with an end date stops pausing once that date has passed, and an open-ended hold pauses
 * until someone lifts it. Both are `retentionPaused`'s answer, not this file's.
 *
 * In production this set is always empty, because a hold row exists only where a test seeded one
 * (`LEGAL_HOLD_HAS_WRITER`): the filter in `purgeSourceTrash` therefore skips nothing today. It
 * stays because the day a writer lands, the sweep must already be asking.
 */
export function workspacesWithRetentionPaused(nowMs: number, opts: Opts = {}): Set<string> {
  const db = opts.db ?? getDb()
  const rows = db.select().from(workspaceLegalHolds).all()
  const paused = new Set<string>()
  for (const row of rows) {
    // The install's own row names no workspace; `installRetentionPaused` answers for it.
    if (row.workspaceId === null) continue
    if (retentionPaused(toLegalHold(row), nowMs)) paused.add(row.workspaceId)
  }
  return paused
}

/**
 * True when the install itself is under a hold that is pausing retention right now (#6371). A hold
 * that names the install covers every workspace, so a sweep that asks the per-workspace set above
 * has to ask this too, or an install-wide hold would pause nothing.
 */
export function installRetentionPaused(nowMs: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceLegalHolds)
    .where(isNull(workspaceLegalHolds.workspaceId))
    .get()
  return row ? retentionPaused(toLegalHold(row), nowMs) : false
}

export function readCurrentTerms(workspaceId: string, opts: Opts = {}): WorkspaceTerms | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceTerms)
    .where(eq(workspaceTerms.workspaceId, workspaceId))
    .orderBy(desc(workspaceTerms.version))
    .get()
  return row ? { version: row.version, text: row.text, setBy: row.setBy, setAt: row.setAt } : null
}

export function listTermsAcceptances(workspaceId: string, opts: Opts = {}): StoredAcceptance[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      memberId: workspaceTermsAcceptances.memberId,
      version: workspaceTermsAcceptances.version,
      acceptedAt: workspaceTermsAcceptances.acceptedAt,
      timezone: workspaceTermsAcceptances.timezone,
      invitationId: workspaceTermsAcceptances.invitationId,
    })
    .from(workspaceTermsAcceptances)
    .where(eq(workspaceTermsAcceptances.workspaceId, workspaceId))
    .all()
}

/**
 * The public surfaces this install can tell are public for a workspace: a join link exists while an
 * invitation is open or a domain has joining on. Sites, forms and export links are not tracked per
 * workspace, so they are not listed (a surface that is not listed is not claimed).
 */
export function listPublicSurfaces(workspaceId: string, opts: Opts = {}): 'join-link'[] {
  const db = opts.db ?? getDb()
  const openInvite = db
    .select({ id: workspaceInvites.id })
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, workspaceId),
        isNull(workspaceInvites.revokedAt),
        isNull(workspaceInvites.acceptedAt),
      ),
    )
    .get()
  const joinDomain = db
    .select({ id: workspaceDomains.id })
    .from(workspaceDomains)
    .where(
      and(eq(workspaceDomains.workspaceId, workspaceId), eq(workspaceDomains.joinEnabled, true)),
    )
    .get()
  return openInvite || joinDomain ? ['join-link'] : []
}

/** Owner sets or replaces the terms; the version increments and the words are never edited. */
export function setWorkspaceTerms(
  input: { workspaceId: string; actorId: string; text: string },
  opts: Opts = {},
): WorkspaceTerms {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const actor = requireCapability(t, input.workspaceId, input.actorId, 'settings.workspace')
    const current = readCurrentTerms(input.workspaceId, { db: t })
    const decision = setTerms({
      actorIsOwner: actor.role === 'owner',
      actorId: input.actorId,
      currentVersion: current?.version ?? 0,
      text: input.text,
      setAt: now,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.insert(workspaceTerms)
      .values({ workspaceId: input.workspaceId, ...decision.terms })
      .run()
    writeAudit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.settings.changed',
      target: 'workspace.terms',
      newValue: { version: decision.terms.version },
    })
    return decision.terms
  }, db)
}

/** The owner pauses their own workspace's hosted work; reads, exports and downloads stay. */
export function suspendByOwnerRequest(
  input: { workspaceId: string; actorId: string },
  opts: Opts = {},
): Suspension {
  const db = opts.db ?? getDb()
  const now = Date.parse(opts.now ?? new Date().toISOString())
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    requireCapability(t, input.workspaceId, input.actorId, 'settings.workspace')
    if (readSuspension(input.workspaceId, { db: t }))
      throw new ValidationError('this workspace is already suspended')
    const suspension: Suspension = { reason: 'owner-request', sinceMs: now, endsAtMs: null }
    tx.insert(workspaceSuspensions)
      .values({
        workspaceId: input.workspaceId,
        reason: suspension.reason,
        sinceMs: suspension.sinceMs,
        endsAtMs: null,
        setBy: input.actorId,
      })
      .run()
    writeAudit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.settings.changed',
      target: 'workspace.suspension',
      newValue: { reason: suspension.reason },
    })
    return suspension
  }, db)
}

/**
 * Lift a suspension. The owner may lift only the one they asked for (`WHO_CAN_LIFT`): the others
 * belong to an operator or to billing and stay in place.
 */
export function liftOwnerSuspension(
  input: { workspaceId: string; actorId: string },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    requireCapability(t, input.workspaceId, input.actorId, 'settings.workspace')
    const current = readSuspension(input.workspaceId, { db: t })
    if (!current) throw new ValidationError('this workspace is not suspended')
    if (current.reason !== 'owner-request')
      throw new ValidationError('this suspension is not the owner’s to lift')
    tx.delete(workspaceSuspensions)
      .where(eq(workspaceSuspensions.workspaceId, input.workspaceId))
      .run()
    writeAudit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.settings.changed',
      target: 'workspace.suspension',
      oldValue: { reason: current.reason },
    })
  }, db)
}

/** The workspace an invite token belongs to and its terms, before the invite is accepted. */
export function termsGateForInviteToken(
  token: string,
  opts: Opts = {},
): { workspaceId: string; invitationId: string; terms: WorkspaceTerms } | null {
  const db = opts.db ?? getDb()
  const invite = db
    .select({ id: workspaceInvites.id, workspaceId: workspaceInvites.workspaceId })
    .from(workspaceInvites)
    .where(eq(workspaceInvites.tokenHash, sha256Hex(token)))
    .get()
  if (!invite) return null
  const terms = readCurrentTerms(invite.workspaceId, { db })
  return terms ? { workspaceId: invite.workspaceId, invitationId: invite.id, terms } : null
}

/** Record that a member explicitly accepted the current terms through one invitation. */
export function recordTermsAcceptance(
  input: {
    workspaceId: string
    memberId: string
    invitationId: string
    timezone: string
    explicitlyAccepted: boolean
  },
  opts: Opts = {},
): StoredAcceptance {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const decision = recordAcceptance({
    terms: readCurrentTerms(input.workspaceId, { db }),
    memberId: input.memberId,
    acceptedAt: now,
    timezone: input.timezone,
    invitationId: input.invitationId,
    explicitlyAccepted: input.explicitlyAccepted,
  })
  if (!decision.ok) throw new ValidationError(decision.reason)
  db.insert(workspaceTermsAcceptances)
    .values({
      id: crypto.randomUUID().replace(/-/g, ''),
      workspaceId: input.workspaceId,
      ...decision.record,
    })
    .onConflictDoNothing()
    .run()
  return decision.record
}
