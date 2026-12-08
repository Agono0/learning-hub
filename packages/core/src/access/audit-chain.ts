/**
 * Audit event shape, actor attribution and the hash chain (PRM-043, PRM-044, PRM-042).
 *
 * Pure: no database, no clock. The repo passes rows in id order and gets back a verdict.
 *
 * The chain: every event stores `prevHash`, the hex SHA-256 of the previous event's canonical
 * JSON in the same workspace. The first event of a workspace stores 64 zeros. Verification walks
 * the rows in id order and reports the FIRST break. It is tamper evidence, not tamper
 * prevention (PRM-043 rule 6): a person who can rewrite the whole file can rewrite the chain.
 *
 * Rows written before the chain existed carry no `prevHash` (null). They are legacy rows: they
 * are skipped, never reported as a break, and the chain starts at the first row that has a hash.
 * A retention run that deletes the oldest days leaves the oldest remaining row pointing at a row
 * that is gone; that anchor is accepted as-is, and the result says the walk started there.
 */
import { canonicalJson, sha256Hex } from '../crypto-sync'

/** 64 zeros: the `prevHash` of the first event in a workspace (PRM-043 rule 2). */
export const AUDIT_GENESIS_HASH = '0'.repeat(64)

export const AUDIT_VERIFY_CAP = 50_000

/** PRM-040 rule 3: a closed set. */
export const AUDIT_SURFACES = ['web', 'native', 'cli', 'mcp', 'worker', 'system'] as const
export type AuditSurface = (typeof AUDIT_SURFACES)[number]

/** PRM-044: who acted. */
export const AUDIT_ACTOR_TYPES = ['principal', 'token', 'system'] as const
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number]

export const AUDIT_TITLE_SNAPSHOT_MAX = 200

export function isAuditSurface(v: string): v is AuditSurface {
  return (AUDIT_SURFACES as readonly string[]).includes(v)
}

/** The fields that go into an event's canonical JSON. Order does not matter; keys are sorted. */
export interface AuditChainFields {
  id: number
  /**
   * The workspace the event belongs to, or null for a row that is not workspace-scoped: a principal
   * row chains onto the last principal row for the same principal, and `workspace_audit_log.workspace_id`
   * is a nullable column because that row has no workspace. The hash already carries the null
   * (`auditEventHash` passes `row.workspaceId` through), so this is the type telling the truth about
   * a value the chain has always included.
   */
  workspaceId: string | null
  actor: string
  actorType: string
  actorTokenId: string | null
  onBehalfOf: string | null
  action: string
  target: string
  targetTitle: string | null
  capabilityId: string | null
  surface: string
  surfaceDetail: string | null
  oldValue: unknown
  newValue: unknown
  at: string
  prevHash: string | null
}

/** The hash a later event stores as its `prevHash` (PRM-043 rule 1). */
export function auditEventHash(row: AuditChainFields): string {
  return sha256Hex(
    canonicalJson({
      id: row.id,
      workspaceId: row.workspaceId,
      actor: row.actor,
      actorType: row.actorType,
      actorTokenId: row.actorTokenId ?? null,
      onBehalfOf: row.onBehalfOf ?? null,
      action: row.action,
      target: row.target,
      targetTitle: row.targetTitle ?? null,
      capabilityId: row.capabilityId ?? null,
      surface: row.surface,
      surfaceDetail: row.surfaceDetail ?? null,
      oldValue: row.oldValue ?? null,
      newValue: row.newValue ?? null,
      at: row.at,
      prevHash: row.prevHash ?? null,
    }),
  )
}

export interface AuditChainBreak {
  /** The id of the first row whose `prevHash` does not match the row before it. */
  firstBreakId: number
  expected: string
  found: string | null
  reason: 'hash_mismatch' | 'missing_hash' | 'bad_genesis'
}

export interface AuditChainVerdict {
  ok: boolean
  checked: number
  /** True when more rows existed than the cap and only the newest ones were walked. */
  capped: boolean
  cap: number
  /** The id the walk started at; later than the first row when legacy, retention or the cap applied. */
  startedAtId: number | null
  /** Rows before the chain began (written before PRM-043). Not breaks. */
  legacyRows: number
  firstBreak: AuditChainBreak | null
  /** Plain words for the settings line (PRM-043 rule 6). */
  note: 'tamper_evidence_only'
}

/**
 * Walk rows in id order and report the first break (PRM-043 rule 3). When there are more than
 * `cap` rows, only the newest `cap` are walked and the verdict says so (rule 5): the oldest row
 * walked is the anchor and its own `prevHash` is not checked against anything.
 */
export function verifyAuditChain(
  rowsAscending: readonly AuditChainFields[],
  cap: number = AUDIT_VERIFY_CAP,
  opts: { trimmedByRetention?: boolean } = {},
): AuditChainVerdict {
  // A legacy row after a chained row is a break: the writer always sets a hash.
  let firstChained = rowsAscending.findIndex((r) => r.prevHash !== null && r.prevHash !== undefined)
  if (firstChained < 0) firstChained = rowsAscending.length
  const chained = rowsAscending.slice(firstChained)
  const capped = chained.length > cap
  const walk = capped ? chained.slice(chained.length - cap) : chained
  const base: Omit<AuditChainVerdict, 'ok' | 'firstBreak'> = {
    checked: walk.length,
    capped,
    cap,
    startedAtId: walk.length > 0 ? walk[0]!.id : null,
    legacyRows: firstChained,
    note: 'tamper_evidence_only',
  }
  if (walk.length === 0) return { ...base, ok: true, firstBreak: null }
  const isWorkspaceFirst = !capped && firstChained === 0 && !opts.trimmedByRetention
  const first = walk[0]!
  if (isWorkspaceFirst && first.prevHash !== AUDIT_GENESIS_HASH) {
    // The first event of a workspace must start from zeros. A retention run leaves a non-zero
    // anchor, so the caller says when the workspace has had one and this check is skipped.
    return {
      ...base,
      ok: false,
      firstBreak: {
        firstBreakId: first.id,
        expected: AUDIT_GENESIS_HASH,
        found: first.prevHash,
        reason: 'bad_genesis',
      },
    }
  }
  for (let i = 1; i < walk.length; i += 1) {
    const prev = walk[i - 1]!
    const row = walk[i]!
    const expected = auditEventHash(prev)
    if (row.prevHash === null || row.prevHash === undefined) {
      return {
        ...base,
        ok: false,
        firstBreak: { firstBreakId: row.id, expected, found: null, reason: 'missing_hash' },
      }
    }
    if (row.prevHash !== expected) {
      return {
        ...base,
        ok: false,
        firstBreak: {
          firstBreakId: row.id,
          expected,
          found: row.prevHash,
          reason: 'hash_mismatch',
        },
      }
    }
  }
  return { ...base, ok: true, firstBreak: null }
}

/**
 * Shape and clean the fields of a new event before it is written (PRM-044 rule 4, PRM-042
 * rules 5 and 6). Returns the refusal reason or the cleaned values.
 */
export function checkAuditActor(input: {
  actor: string
  actorType?: string
  actorTokenId?: string | null
  onBehalfOf?: string | null
  surface?: string
  surfaceDetail?: string | null
  targetTitle?: string | null
}):
  | {
      ok: true
      actorType: AuditActorType
      actorTokenId: string | null
      onBehalfOf: string | null
      surface: AuditSurface
      surfaceDetail: string | null
      targetTitle: string | null
    }
  | { ok: false; reason: string } {
  const actor = input.actor?.trim()
  if (!actor) return { ok: false, reason: 'an audit event needs an actor' }
  const actorType = (input.actorType ?? (actor === 'system' ? 'system' : 'principal')) as string
  if (!(AUDIT_ACTOR_TYPES as readonly string[]).includes(actorType)) {
    return { ok: false, reason: `unknown actor type "${actorType}"` }
  }
  const surface = input.surface ?? (actorType === 'system' ? 'system' : 'web')
  if (!isAuditSurface(surface)) return { ok: false, reason: `unknown surface "${surface}"` }
  if (actorType === 'token') {
    if (!input.actorTokenId) return { ok: false, reason: 'a token action names the token' }
    if (!input.onBehalfOf) {
      return { ok: false, reason: 'a token action names the principal that created the token' }
    }
  }
  if (actorType === 'system' && !input.surfaceDetail) {
    return { ok: false, reason: 'a system action names the job' }
  }
  return {
    ok: true,
    actorType: actorType as AuditActorType,
    actorTokenId: actorType === 'token' ? (input.actorTokenId ?? null) : null,
    onBehalfOf: actorType === 'token' ? (input.onBehalfOf ?? null) : null,
    surface,
    surfaceDetail: input.surfaceDetail ?? null,
    targetTitle: snapshotTitle(input.targetTitle),
  }
}

/** PRM-042 rule 6: plain text, control characters removed, at most 200 characters. */
export function snapshotTitle(title: string | null | undefined): string | null {
  if (title === null || title === undefined) return null

  const clean = title
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (clean === '') return null
  return Array.from(clean).slice(0, AUDIT_TITLE_SNAPSHOT_MAX).join('')
}

/** PRM-044 rule 6 and the actor column: `Dana (token: nightly export)` or `System (retention job)`. */
export function actorLabel(input: {
  actor: string
  actorType: string
  actorTokenLabel?: string | null
  creatorName?: string | null
  surfaceDetail?: string | null
}): { kind: AuditActorType; name: string; detail: string | null } {
  if (input.actorType === 'system') {
    return { kind: 'system', name: 'System', detail: input.surfaceDetail ?? null }
  }
  if (input.actorType === 'token') {
    return {
      kind: 'token',
      name: input.creatorName ?? input.actor,
      detail: input.actorTokenLabel ?? null,
    }
  }
  return { kind: 'principal', name: input.actor, detail: null }
}
