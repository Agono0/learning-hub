/**
 * Enforcement actions and appeals (spec SOC-505). Rules live in `@learning-hub/core/moderation`;
 * this file reads and writes `enforcement_actions` and writes the matching row into the moderation
 * log, so no action can skip the log. Content removal is the only action that cannot be undone, a
 * suspension blocks writing and never reviewing, and an appeal is decided by someone else.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  actionState,
  applyAction,
  canAppeal,
  canDecideAppeal,
  canLift,
  mayWrite,
  type AppealState,
  type EnforcementAction,
  type EnforcementError,
  type EnforcementKind,
  type EnforcementState,
} from '@learning-hub/core/moderation'
import { can as guildCan, type GroupRole } from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { enforcementActions, guildMembers } from '../schema'
import { appendLog } from './moderation-log'

export type EnforcementRowError =
  EnforcementError | { code: 'not_found' } | { code: 'not_moderator' }

export interface ActionView extends EnforcementAction {
  id: string
  guildId: number
  state: EnforcementState
  appealBody: string | null
  appealDecidedBy: string | null
}

function toCore(row: typeof enforcementActions.$inferSelect): EnforcementAction {
  return {
    id: row.id,
    target: row.target,
    kind: row.kind,
    reason: row.reason,
    appliedBy: row.appliedBy,
    expiresAt: row.expiresAt,
    appealState: row.appealState as AppealState,
    liftedAt: row.liftedAt,
    createdAt: row.createdAt,
  }
}

function toView(row: typeof enforcementActions.$inferSelect, now: number): ActionView {
  const core = toCore(row)
  return {
    ...core,
    guildId: row.guildId,
    state: actionState(core, now),
    appealBody: row.appealBody,
    appealDecidedBy: row.appealDecidedBy,
  }
}

function guildRoleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

function isModerator(guildId: number, alias: string, db: LearningHubDB): boolean {
  return guildCan(guildRoleOf(guildId, alias, db), 'remove_message')
}

/** Applies one action and writes its log row in the same call. */
export function applyEnforcement(
  input: {
    id: string
    guildId: number
    target: string
    kind: string
    reason: string
    appliedBy: string
    expiresAt?: number | null
    logId: string
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; action: ActionView } | { ok: false; error: EnforcementRowError } {
  const db = database ?? getDb()
  if (!isModerator(input.guildId, input.appliedBy, db)) {
    return { ok: false, error: { code: 'not_moderator' } }
  }
  if (input.appliedBy === input.target) return { ok: false, error: { code: 'self_review' } }
  const made = applyAction(input, now)
  if (!made.ok) return made
  db.insert(enforcementActions)
    .values({
      id: made.action.id,
      guildId: input.guildId,
      target: made.action.target,
      kind: made.action.kind,
      reason: made.action.reason,
      appliedBy: made.action.appliedBy,
      expiresAt: made.action.expiresAt,
      createdAt: now,
    })
    .run()
  appendLog(
    {
      id: input.logId,
      guildId: input.guildId,
      actorId: input.appliedBy,
      actorRole:
        guildRoleOf(input.guildId, input.appliedBy, db) === 'leader'
          ? 'senior_moderator'
          : 'moderator',
      targetKind: 'member',
      targetId: made.action.target,
      kind: made.action.kind === 'remove_content' ? 'remove_message' : made.action.kind,
      reason: made.action.reason,
      after: JSON.stringify({ expiresAt: made.action.expiresAt }),
    },
    now,
    db,
  )
  const row = db
    .select()
    .from(enforcementActions)
    .where(eq(enforcementActions.id, made.action.id))
    .get()!
  return { ok: true, action: toView(row, now) }
}

/** One account's actions with their state, and whether they may still write. */
export function statusFor(
  guildId: number,
  target: string,
  now: number,
  database?: LearningHubDB,
): { actions: ActionView[]; canWrite: boolean } {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(enforcementActions)
    .where(and(eq(enforcementActions.guildId, guildId), eq(enforcementActions.target, target)))
    .orderBy(desc(enforcementActions.createdAt))
    .all()
  const core = rows.map((r) => toCore(r))
  return {
    actions: rows.map((r) => toView(r, now)),
    canWrite: mayWrite(core, target, now),
  }
}

/** Every open appeal in the group, for a moderator who may decide one. */
export function openAppeals(
  guildId: number,
  viewer: string,
  now: number,
  database?: LearningHubDB,
): ActionView[] | null {
  const db = database ?? getDb()
  if (!isModerator(guildId, viewer, db)) return null
  return db
    .select()
    .from(enforcementActions)
    .where(and(eq(enforcementActions.guildId, guildId), eq(enforcementActions.appealState, 'open')))
    .orderBy(desc(enforcementActions.createdAt))
    .all()
    .map((r) => toView(r, now))
}

/** A person appeals once, for a mute, a suspend or a removal, within 14 days. */
export function openAppeal(
  input: { id: string; guildId: number; target: string; body: string },
  now: number,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: EnforcementRowError } {
  const db = database ?? getDb()
  const row = db.select().from(enforcementActions).where(eq(enforcementActions.id, input.id)).get()
  if (!row || row.guildId !== input.guildId) return { ok: false, error: { code: 'not_found' } }
  if (row.target !== input.target) return { ok: false, error: { code: 'not_moderator' } }
  const allowed = canAppeal(toCore(row), now)
  if (!allowed.ok) return allowed
  if (!input.body.trim()) return { ok: false, error: { code: 'reason_required' } }
  db.update(enforcementActions)
    .set({ appealState: 'open', appealBody: input.body.trim() })
    .where(eq(enforcementActions.id, input.id))
    .run()
  return { ok: true }
}

/** The appeal is decided by a moderator who did not take the original action. */
export function decideAppeal(
  input: { id: string; guildId: number; decider: string; decision: 'upheld' | 'overturned' },
  now: number,
  database?: LearningHubDB,
): { ok: true; action: ActionView } | { ok: false; error: EnforcementRowError } {
  const db = database ?? getDb()
  const row = db.select().from(enforcementActions).where(eq(enforcementActions.id, input.id)).get()
  if (!row || row.guildId !== input.guildId) return { ok: false, error: { code: 'not_found' } }
  if (!isModerator(input.guildId, input.decider, db)) {
    return { ok: false, error: { code: 'not_moderator' } }
  }
  const allowed = canDecideAppeal(toCore(row), input.decider)
  if (!allowed.ok) return allowed
  db.update(enforcementActions)
    .set({ appealState: input.decision, appealDecidedBy: input.decider })
    .where(eq(enforcementActions.id, input.id))
    .run()
  const after = db
    .select()
    .from(enforcementActions)
    .where(eq(enforcementActions.id, input.id))
    .get()!
  return { ok: true, action: toView(after, now) }
}

/** Lifting restores what was removed, except content, which stays removed. */
export function liftAction(
  input: { id: string; guildId: number; actor: string; logId: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; action: ActionView } | { ok: false; error: EnforcementRowError } {
  const db = database ?? getDb()
  const row = db.select().from(enforcementActions).where(eq(enforcementActions.id, input.id)).get()
  if (!row || row.guildId !== input.guildId) return { ok: false, error: { code: 'not_found' } }
  if (!isModerator(input.guildId, input.actor, db)) {
    return { ok: false, error: { code: 'not_moderator' } }
  }
  const allowed = canLift(toCore(row))
  if (!allowed.ok) return allowed
  db.update(enforcementActions)
    .set({ liftedAt: now, liftedBy: input.actor })
    .where(eq(enforcementActions.id, input.id))
    .run()
  appendLog(
    {
      id: input.logId,
      guildId: input.guildId,
      actorId: input.actor,
      actorRole:
        guildRoleOf(input.guildId, input.actor, db) === 'leader' ? 'senior_moderator' : 'moderator',
      targetKind: 'member',
      targetId: row.target,
      kind: 'restore',
      reason: `lifted a ${row.kind}`,
    },
    now,
    db,
  )
  const after = db
    .select()
    .from(enforcementActions)
    .where(eq(enforcementActions.id, input.id))
    .get()!
  return { ok: true, action: toView(after, now) }
}

export type { EnforcementKind }
