/**
 * The write side of the workspace audit log (PRM-040, PRM-042, PRM-043, PRM-044, PRM-047) and
 * the chain, retention and saved-filter operations around it.
 *
 * Every writer goes through {@link appendAuditEvent}: it validates the actor, links the new row
 * to the one before it, and inserts, inside the caller's transaction when there is one. The log
 * itself is append-only in SQLite (migration 415 triggers), so nothing here edits a row. The
 * only delete is the retention run, and the trigger lets it remove only events older than the
 * 30 day minimum.
 *
 * Reading stays in `workspace-audit-read.ts`.
 */
import { and, asc, count, desc, eq, gte, isNull, lt } from 'drizzle-orm'
import {
  AUDIT_RETENTION_DEFAULT_DAYS,
  AUDIT_VERIFY_CAP,
  DENIAL_BANNER_WINDOW_MS,
  DENIAL_REPEAT_WINDOW_MS,
  auditEventHash,
  AUDIT_GENESIS_HASH,
  checkAuditActor,
  clampRetentionDays,
  decideDenial,
  verifyAuditChain,
  type AuditChainFields,
  type AuditChainVerdict,
} from '@learning-hub/core/access/index'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import {
  resolveRoleCapabilities,
  type BuiltinRole,
  type WorkspaceAuditAction,
} from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  auditSavedFilters,
  workspaceAuditLog,
  workspaceMembers,
  workspaceRoles,
  workspaceSettings,
  workspaces,
} from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }
type AuditRowDb = typeof workspaceAuditLog.$inferSelect

const BUILTIN: readonly string[] = ['owner', 'admin', 'editor', 'commenter', 'viewer']
const DAY_MS = 86_400_000

/** What a member can do: built-in role or custom role id, resolved in one place (ADX-002). */
export function loadMemberCapabilities(
  workspaceId: string,
  memberId: string | null | undefined,
  opts: { db?: LearningHubDB } = {},
): {
  active: boolean
  role: string | null
  capabilities: readonly string[]
  memberId: string | null
} {
  const db = opts.db ?? getDb()
  if (!memberId) return { active: false, role: null, capabilities: [], memberId: null }
  const m = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .get()
  if (!m || m.removedAt || m.state !== 'active') {
    return { active: false, role: null, capabilities: [], memberId: null }
  }
  let base: BuiltinRole | null = null
  let caps: readonly string[] | undefined
  if (BUILTIN.includes(m.role)) {
    base = m.role as BuiltinRole
  } else {
    const custom = db.select().from(workspaceRoles).where(eq(workspaceRoles.id, m.role)).get()
    if (custom && custom.workspaceId === workspaceId) {
      base = custom.baseRole as BuiltinRole
      caps = custom.capabilities
    }
  }
  const held = base ? resolveRoleCapabilities({ baseRole: base, capabilities: caps }) : []
  return { active: true, role: m.role, capabilities: held, memberId: m.id }
}

/** One workspace setting as stored JSON, or the fallback. */
export function readWorkspaceSettingValue<T>(
  db: LearningHubDB,
  workspaceId: string,
  key: string,
  fallback: T,
): T {
  const row = db
    .select()
    .from(workspaceSettings)
    .where(and(eq(workspaceSettings.workspaceId, workspaceId), eq(workspaceSettings.key, key)))
    .get()
  return row ? (row.value as T) : fallback
}

export function auditRetentionDays(workspaceId: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  return clampRetentionDays(
    readWorkspaceSettingValue<number>(
      db,
      workspaceId,
      'auditRetentionDays',
      AUDIT_RETENTION_DEFAULT_DAYS,
    ),
  )
}

/** A stored row as the fields the chain hashes. */
export function toChainFields(r: AuditRowDb): AuditChainFields {
  return {
    id: r.id,
    workspaceId: r.workspaceId,
    actor: r.actor,
    actorType: r.actorType,
    actorTokenId: r.actorTokenId,
    onBehalfOf: r.onBehalfOf,
    action: r.action,
    target: r.target,
    targetTitle: r.targetTitle,
    capabilityId: r.capabilityId,
    surface: r.surface,
    surfaceDetail: r.surfaceDetail,
    oldValue: r.oldValue,
    newValue: r.newValue,
    at: r.at,
    prevHash: r.prevHash,
  }
}

export interface AppendAuditInput {
  /**
   * The workspace the change happened in, or null when the record is not about a workspace. The
   * chain key is (scope, scopeKey) and defaults to the workspace, so every existing caller keeps its
   * chain.
   */
  workspaceId?: string | null
  /** What kind of key the chain hangs off: a workspace, a principal, or a piece of content. */
  scope?: AuditScope
  /** The key itself. Defaults to workspaceId when scope is 'workspace'. */
  scopeKey?: string
  actor: string
  action: WorkspaceAuditAction | (string & {})
  target: string
  oldValue?: unknown
  newValue?: unknown
  at?: string
  actorType?: string
  actorTokenId?: string | null
  onBehalfOf?: string | null
  surface?: string
  surfaceDetail?: string | null
  targetTitle?: string | null
  capabilityId?: string | null
  /** Raw client details. Stored only as salted hashes, and only when the workspace turned it on. */
  clientMeta?: { ip?: string | null; userAgent?: string | null }
}

/**
 * Write one audit event linked to the one before it (PRM-043 rule 1). Call it inside the
 * transaction of the change it describes (PRM-040 rule 5); on a plain handle it opens its own,
 * so the read of the last row and the insert cannot interleave with another writer.
 * Returns the new event id.
 */
export type AuditScope = 'workspace' | 'principal' | 'content'

export function appendAuditEvent(db: LearningHubDB, input: AppendAuditInput): number {
  const scope: AuditScope = input.scope ?? 'workspace'
  const scopeKey = input.scopeKey ?? input.workspaceId ?? ''
  if (!scopeKey) throw new ValidationError('an audit event needs a chain key')
  if (scope === 'workspace' && !input.workspaceId)
    throw new ValidationError('a workspace audit event names its workspace')
  const checked = checkAuditActor({
    actor: input.actor,
    actorType: input.actorType,
    actorTokenId: input.actorTokenId,
    onBehalfOf: input.onBehalfOf,
    surface: input.surface,
    surfaceDetail: input.surfaceDetail,
    targetTitle: input.targetTitle,
  })
  if (!checked.ok) throw new ValidationError(checked.reason)
  return withTransaction((tx) => {
    // The newest row of this chain, not of this workspace: a principal row chains onto the last
    // principal row for the same principal, and a workspace row onto the last row of that workspace.
    const last = tx
      .select()
      .from(workspaceAuditLog)
      .where(
        and(eq(workspaceAuditLog.scope, scope), eq(workspaceAuditLog.scopeKey, scopeKey)),
      )
      .orderBy(desc(workspaceAuditLog.id))
      .limit(1)
      .get()
    const prevHash = last ? auditEventHash(toChainFields(last)) : AUDIT_GENESIS_HASH
    let clientMetaJson: string | null = null
    // The client-meta switch is a workspace setting, so a row with no workspace has no switch to
    // read: `readWorkspaceSettingValue` takes a workspace id, and a null one matches no settings row
    // (SQL `workspace_id = null` is never true). A principal-scoped event therefore records no client
    // meta, which is the default for every workspace that never turned it on.
    if (
      input.clientMeta &&
      input.workspaceId &&
      readWorkspaceSettingValue<boolean>(
        tx as unknown as LearningHubDB,
        input.workspaceId,
        'auditClientMeta',
        false,
      )
    ) {
      // Salted with the workspace id so the same address hashes differently in two workspaces.
      const salted = (v: string | null | undefined) =>
        v ? sha256Hex(`${input.workspaceId}|${v}`) : null
      clientMetaJson = JSON.stringify({
        ip: salted(input.clientMeta.ip),
        userAgent: salted(input.clientMeta.userAgent),
      })
    }
    const row = tx
      .insert(workspaceAuditLog)
      .values({
        workspaceId: input.workspaceId ?? null,
        scope,
        scopeKey,
        actor: input.actor,
        action: input.action,
        target: input.target,
        oldValue: input.oldValue ?? null,
        newValue: input.newValue ?? null,
        at: input.at ?? new Date().toISOString(),
        actorType: checked.actorType,
        actorTokenId: checked.actorTokenId,
        onBehalfOf: checked.onBehalfOf,
        surface: checked.surface,
        surfaceDetail: checked.surfaceDetail,
        targetTitle: checked.targetTitle,
        capabilityId: input.capabilityId ?? null,
        prevHash,
        clientMetaJson,
      })
      .returning({ id: workspaceAuditLog.id })
      .get()
    return row.id
  }, db)
}

// ─── Verify (PRM-043) ───────────────────────────────────────────────────────

export interface AuditVerifyResult extends AuditChainVerdict {
  verifiedAt: string
}

/**
 * Walk the newest events of a workspace and report the first break. A break writes one
 * `audit.chain_broken` event naming the id and both hashes (once per break); nothing is repaired.
 * The result is remembered so the screen can say when the log was last checked.
 */
export function verifyWorkspaceAuditChain(
  workspaceId: string,
  opts: Opts & { cap?: number } = {},
): AuditVerifyResult {
  const db = opts.db ?? getDb()
  const cap = opts.cap ?? AUDIT_VERIFY_CAP
  const at = opts.now ?? new Date().toISOString()
  const newest = db
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .orderBy(desc(workspaceAuditLog.id))
    .limit(cap + 1)
    .all()
    .reverse()
  const legacy = db
    .select({ n: count() })
    .from(workspaceAuditLog)
    .where(and(eq(workspaceAuditLog.workspaceId, workspaceId), isNull(workspaceAuditLog.prevHash)))
    .get()!.n
  const trimmed = !!db
    .select({ id: workspaceAuditLog.id })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        eq(workspaceAuditLog.action, 'audit.retention_run'),
      ),
    )
    .limit(1)
    .get()
  const verdict = verifyAuditChain(newest.map(toChainFields), cap, { trimmedByRetention: trimmed })
  const result: AuditVerifyResult = {
    ...verdict,
    // The loaded window may start mid-log; the count of rows before the chain is exact.
    legacyRows: legacy,
    verifiedAt: at,
  }
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    if (verdict.firstBreak) {
      const already = tx
        .select({ newValue: workspaceAuditLog.newValue })
        .from(workspaceAuditLog)
        .where(
          and(
            eq(workspaceAuditLog.workspaceId, workspaceId),
            eq(workspaceAuditLog.action, 'audit.chain_broken'),
          ),
        )
        .all()
        .some(
          (r) =>
            (r.newValue as { firstBreakId?: number } | null)?.firstBreakId ===
            verdict.firstBreak!.firstBreakId,
        )
      if (!already) {
        appendAuditEvent(t, {
          workspaceId,
          actor: 'system',
          actorType: 'system',
          surfaceDetail: 'audit-verify',
          action: 'audit.chain_broken',
          target: String(verdict.firstBreak.firstBreakId),
          newValue: verdict.firstBreak,
          at,
        })
      }
    }
    const value = { at, checked: verdict.checked, ok: verdict.ok, capped: verdict.capped }
    // The note lives in workspace_settings, which belongs to a workspace row.
    if (
      !tx.select({ id: workspaces.id }).from(workspaces).where(eq(workspaces.id, workspaceId)).get()
    ) {
      return
    }
    tx.insert(workspaceSettings)
      .values({ workspaceId, key: 'audit.lastVerify', value, updatedAt: at, updatedBy: 'system' })
      .onConflictDoUpdate({
        target: [workspaceSettings.workspaceId, workspaceSettings.key],
        set: { value, updatedAt: at },
      })
      .run()
  }, db)
  return result
}

export function lastAuditVerify(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): { at: string; checked: number; ok: boolean; capped: boolean } | null {
  const db = opts.db ?? getDb()
  return readWorkspaceSettingValue<{
    at: string
    checked: number
    ok: boolean
    capped: boolean
  } | null>(db, workspaceId, 'audit.lastVerify', null)
}

// ─── Retention (PRM-041) ────────────────────────────────────────────────────

/** Start of the UTC day `days` before `nowMs`: whole days only, never a partial day (rule 4). */
export function retentionCutoff(nowMs: number, days: number): string {
  const d = new Date(nowMs - clampRetentionDays(days) * DAY_MS)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString()
}

/**
 * Delete events older than the workspace's retention window, whole days only, and write one
 * `audit.retention_run` summary with the count (PRM-041 rule 4). A run that deletes nothing
 * writes nothing, so a daily job leaves no noise. The delete trigger (415) refuses anything
 * younger than 30 days even if a caller passes a bad cutoff.
 */
export function runAuditRetention(
  workspaceId: string,
  opts: Opts & { nowMs?: number } = {},
): { deleted: number; cutoff: string; days: number } {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const days = auditRetentionDays(workspaceId, { db })
  const cutoff = retentionCutoff(nowMs, days)
  return withTransaction((tx) => {
    // The chain survives only if the oldest rows go as one block, so the cut is an id boundary:
    // everything before the first event that is still inside the window. Events are written in
    // time order, so that is the same set as "older than the cutoff" except when a clock moved.
    const firstKept = tx
      .select({ id: workspaceAuditLog.id })
      .from(workspaceAuditLog)
      .where(and(eq(workspaceAuditLog.workspaceId, workspaceId), gte(workspaceAuditLog.at, cutoff)))
      .orderBy(asc(workspaceAuditLog.id))
      .limit(1)
      .get()
    const where = and(
      eq(workspaceAuditLog.workspaceId, workspaceId),
      lt(workspaceAuditLog.at, cutoff),
      firstKept ? lt(workspaceAuditLog.id, firstKept.id) : undefined,
    )
    const doomed = tx.select({ n: count() }).from(workspaceAuditLog).where(where).get()!.n
    if (doomed === 0) return { deleted: 0, cutoff, days }
    tx.delete(workspaceAuditLog).where(where).run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId,
      actor: 'system',
      actorType: 'system',
      surfaceDetail: 'audit-retention',
      action: 'audit.retention_run',
      target: workspaceId,
      newValue: { deleted: doomed, before: cutoff, days },
      at: new Date(nowMs).toISOString(),
    })
    return { deleted: doomed, cutoff, days }
  }, db)
}

// ─── Denied attempts (PRM-047) ──────────────────────────────────────────────

export interface RecordDenialInput {
  workspaceId: string
  actor: string
  capabilityId: string
  /** The role the decision resolved and the source of the decision (PRM-005), as plain strings. */
  resolvedRole: string | null
  decisionSource: string
  kind: 'read' | 'action'
  surface?: string
  target?: string
}

/**
 * Record a denial when the rules say to. Sensitive actions only, one event per actor per
 * capability per minute, and one `denials.repeated` after five in ten minutes. The request body
 * never reaches this function, so it cannot be stored (rule 6).
 */
export function recordDenial(
  input: RecordDenialInput,
  opts: Opts & { nowMs?: number } = {},
): { recorded: boolean; repeated: boolean; reason: string } {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const nowIso = new Date(nowMs).toISOString()
  return withTransaction((tx) => {
    const since = new Date(nowMs - DENIAL_REPEAT_WINDOW_MS).toISOString()
    const recent = tx
      .select()
      .from(workspaceAuditLog)
      .where(
        and(
          eq(workspaceAuditLog.workspaceId, input.workspaceId),
          eq(workspaceAuditLog.actor, input.actor),
          eq(workspaceAuditLog.capabilityId, input.capabilityId),
          gte(workspaceAuditLog.at, since),
        ),
      )
      .orderBy(desc(workspaceAuditLog.id))
      .all()
    const denied = recent.filter((r) => r.action === 'denied')
    const repeated = recent.filter((r) => r.action === 'denials.repeated')
    // Sampled-out attempts are counted on the newest recorded event, so five fast attempts
    // still count as five (rule 5 counts denials, not events).
    const attempts =
      denied.reduce(
        (n, r) => n + 1 + ((r.newValue as { suppressed?: number } | null)?.suppressed ?? 0),
        0,
      ) +
      readWorkspaceSettingValue<number>(
        tx as unknown as LearningHubDB,
        input.workspaceId,
        suppressedKey(input),
        0,
      )
    const decision = decideDenial({
      capabilityId: input.capabilityId,
      kind: input.kind,
      nowMs,
      lastRecordedMs: denied[0] ? Date.parse(denied[0].at) : null,
      attemptsInRepeatWindow: attempts,
      repeatedAlreadyRaisedMs: repeated[0] ? Date.parse(repeated[0].at) : null,
    })
    const t = tx as unknown as LearningHubDB
    if (decision.reason === 'sampled_out') {
      // A sampled-out attempt writes no row (and the log forbids UPDATE), so it is counted in a
      // settings counter that the next recorded event carries and clears.
      bumpSuppressed(t, input, nowIso)
    }
    if (decision.record) {
      appendAuditEvent(t, {
        workspaceId: input.workspaceId,
        actor: input.actor,
        action: 'denied',
        target: input.target ?? input.workspaceId,
        capabilityId: input.capabilityId,
        newValue: {
          capability: input.capabilityId,
          role: input.resolvedRole,
          source: input.decisionSource,
          suppressed: takeSuppressed(t, input),
        },
        surface: input.surface,
        at: nowIso,
      })
    }
    if (decision.raiseRepeated) {
      appendAuditEvent(t, {
        workspaceId: input.workspaceId,
        actor: input.actor,
        action: 'denials.repeated',
        target: input.capabilityId,
        capabilityId: input.capabilityId,
        newValue: { capability: input.capabilityId, windowMinutes: 10, count: attempts + 1 },
        surface: input.surface,
        at: nowIso,
      })
    }
    return { recorded: decision.record, repeated: decision.raiseRepeated, reason: decision.reason }
  }, db)
}

const suppressedKey = (i: { actor: string; capabilityId: string }) =>
  `audit.denied.${i.actor}.${i.capabilityId}`

function bumpSuppressed(
  tx: LearningHubDB,
  input: { workspaceId: string; actor: string; capabilityId: string },
  at: string,
): void {
  const n = readWorkspaceSettingValue<number>(tx, input.workspaceId, suppressedKey(input), 0) + 1
  tx.insert(workspaceSettings)
    .values({
      workspaceId: input.workspaceId,
      key: suppressedKey(input),
      value: n,
      updatedAt: at,
      updatedBy: 'system',
    })
    .onConflictDoUpdate({
      target: [workspaceSettings.workspaceId, workspaceSettings.key],
      set: { value: n, updatedAt: at },
    })
    .run()
}

/** Read and clear the suppressed counter so the next recorded event carries it once. */
function takeSuppressed(
  tx: LearningHubDB,
  input: { workspaceId: string; actor: string; capabilityId: string },
): number {
  const n = readWorkspaceSettingValue<number>(tx, input.workspaceId, suppressedKey(input), 0)
  if (n > 0) {
    tx.delete(workspaceSettings)
      .where(
        and(
          eq(workspaceSettings.workspaceId, input.workspaceId),
          eq(workspaceSettings.key, suppressedKey(input)),
        ),
      )
      .run()
  }
  return n
}

/** The banner on the security page: repeated denials in the last 24 hours (PRM-047 UI). */
export function repeatedDenialsSummary(
  workspaceId: string,
  opts: { db?: LearningHubDB; nowMs?: number } = {},
): { count: number; capabilities: string[]; latestAt: string | null } {
  const db = opts.db ?? getDb()
  const since = new Date((opts.nowMs ?? Date.now()) - DENIAL_BANNER_WINDOW_MS).toISOString()
  const rows = db
    .select()
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        eq(workspaceAuditLog.action, 'denials.repeated'),
        gte(workspaceAuditLog.at, since),
      ),
    )
    .orderBy(desc(workspaceAuditLog.id))
    .all()
  return {
    count: rows.length,
    capabilities: [...new Set(rows.map((r) => r.capabilityId).filter((c): c is string => !!c))],
    latestAt: rows[0]?.at ?? null,
  }
}

// ─── Saved filters (PRM-045 rule 5) ─────────────────────────────────────────

export const AUDIT_SAVED_FILTER_LIMIT = 20
const FILTER_KEYS = ['actors', 'actions', 'target', 'from', 'to'] as const

/** Keep only the known filter keys, so a saved filter stores a query and never results. */
export function cleanSavedFilter(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const k of FILTER_KEYS) {
    const v = raw[k]
    if ((k === 'actors' || k === 'actions') && Array.isArray(v)) {
      out[k] = v.filter((x): x is string => typeof x === 'string').slice(0, 50)
    } else if (typeof v === 'string' && v !== '') {
      out[k] = v.slice(0, 200)
    }
  }
  return out
}

export function listSavedAuditFilters(
  workspaceId: string,
  principalId: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(auditSavedFilters)
    .where(
      and(
        eq(auditSavedFilters.workspaceId, workspaceId),
        eq(auditSavedFilters.principalId, principalId),
      ),
    )
    .orderBy(asc(auditSavedFilters.name))
    .all()
}

export function saveAuditFilter(
  input: {
    workspaceId: string
    principalId: string
    name: string
    filter: Record<string, unknown>
  },
  opts: Opts = {},
) {
  const db = opts.db ?? getDb()
  const name = input.name.trim().slice(0, 80)
  if (!name) throw new ValidationError('a saved filter needs a name')
  const existing = listSavedAuditFilters(input.workspaceId, input.principalId, { db })
  const same = existing.find((f) => f.name === name)
  if (!same && existing.length >= AUDIT_SAVED_FILTER_LIMIT) {
    throw new ValidationError(`at most ${AUDIT_SAVED_FILTER_LIMIT} saved filters`)
  }
  const filter = cleanSavedFilter(input.filter)
  const at = opts.now ?? new Date().toISOString()
  const id = same?.id ?? crypto.randomUUID().replace(/-/g, '')
  db.insert(auditSavedFilters)
    .values({
      id,
      workspaceId: input.workspaceId,
      principalId: input.principalId,
      name,
      filterJson: filter,
      createdAt: at,
    })
    .onConflictDoUpdate({
      target: [
        auditSavedFilters.workspaceId,
        auditSavedFilters.principalId,
        auditSavedFilters.name,
      ],
      set: { filterJson: filter },
    })
    .run()
  return { id, name, filter }
}

export function deleteAuditFilter(
  input: { workspaceId: string; principalId: string; id: string },
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const res = db
    .delete(auditSavedFilters)
    .where(
      and(
        eq(auditSavedFilters.id, input.id),
        eq(auditSavedFilters.workspaceId, input.workspaceId),
        eq(auditSavedFilters.principalId, input.principalId),
      ),
    )
    .run()
  return (res as { changes?: number }).changes !== 0
}

// ─── Page reads (PRM-039) ───────────────────────────────────────────────────

/**
 * Record one page read when the workspace turned read auditing on. Stores the principal, the page
 * and the time only: no scroll, no duration, no device (rule 2). An anonymous link read is never
 * recorded (rule 3). Returns whether an event was written.
 */
export function recordPageRead(
  input: { workspaceId: string; principalId: string | null; pageId: string; anonymous?: boolean },
  opts: Opts = {},
): boolean {
  const db = opts.db ?? getDb()
  if (input.anonymous || !input.principalId) return false
  if (!readWorkspaceSettingValue<boolean>(db, input.workspaceId, 'auditReads', false)) return false
  appendAuditEvent(db, {
    workspaceId: input.workspaceId,
    actor: input.principalId,
    action: 'page.read',
    target: input.pageId,
    at: opts.now,
  })
  return true
}

/** A member's own read events, newest first (rule 5, the transparency half). */
export function listMyReads(
  workspaceId: string,
  memberId: string,
  opts: { db?: LearningHubDB; limit?: number } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: workspaceAuditLog.id,
      pageId: workspaceAuditLog.target,
      at: workspaceAuditLog.at,
    })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        eq(workspaceAuditLog.actor, memberId),
        eq(workspaceAuditLog.action, 'page.read'),
      ),
    )
    .orderBy(desc(workspaceAuditLog.id))
    .limit(Math.min(opts.limit ?? 100, 500))
    .all()
}
