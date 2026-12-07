/**
 * Tax exemption claims (TXE-001, spec 15.45): the rows and the transaction.
 *
 * The decisions are the core's (`tax-exemption`): only the owner files, a claim needs its kind,
 * authority and evidence, it starts pending, only a pending claim is decided, and a decision never
 * stores its reasoning. This file gives each decision a row and an audit entry in one transaction.
 *
 * A verified claim applies from the next invoice. `exemptionForInvoice` answers for one invoice by
 * its issue time, so an invoice issued before the verification keeps charging tax (rule 4) and the
 * only way to change a past invoice is the correction path, not this table.
 */
import { and, desc, eq, sql } from 'drizzle-orm'
import {
  recordVerification,
  fileExemptionClaim,
  type ExemptionClaim,
  type ExemptionState,
} from '@learning-hub/core/billing/tax-exemption'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { taxExemptionClaims } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

export interface TaxExemptionClaimRecord {
  id: string
  kind: string
  authorityId: string
  evidenceRef: string
  state: 'pending' | 'verified' | 'rejected'
  verifiedAt: string | null
  createdAt: string
}

function toRecord(row: typeof taxExemptionClaims.$inferSelect): TaxExemptionClaimRecord {
  return {
    id: row.id,
    kind: row.kind,
    authorityId: row.authorityId,
    evidenceRef: row.evidenceRef,
    state: row.state,
    verifiedAt: row.verifiedAt ?? null,
    createdAt: row.createdAt,
  }
}

/** Every claim of a workspace, newest first. */
export function listTaxExemptionClaims(
  workspaceId: string,
  opts: Opts = {},
): TaxExemptionClaimRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(taxExemptionClaims)
    .where(eq(taxExemptionClaims.workspaceId, workspaceId))
    .orderBy(desc(sql`rowid`))
    .all()
    .map(toRecord)
}

export interface FileClaimInput {
  workspaceId: string
  actorId: string
  actorIsOwner: boolean
  claim: ExemptionClaim
}

/** File a claim. It is stored pending; an open claim blocks a second one so there is one to decide. */
export function fileTaxExemptionClaim(
  input: FileClaimInput,
  opts: Opts = {},
): TaxExemptionClaimRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const decided = fileExemptionClaim({
      actorIsOwner: input.actorIsOwner,
      actorId: input.actorId,
      claim: input.claim,
    })
    if (!decided.ok) throw new ValidationError(decided.reason.key)
    const open = t
      .select()
      .from(taxExemptionClaims)
      .where(
        and(
          eq(taxExemptionClaims.workspaceId, input.workspaceId),
          eq(taxExemptionClaims.state, 'pending'),
        ),
      )
      .get()
    if (open) throw new ValidationError('a claim is already waiting for its outcome')
    const row: typeof taxExemptionClaims.$inferInsert = {
      id: `txc_${crypto.randomUUID()}`,
      workspaceId: input.workspaceId,
      kind: decided.claim.kind,
      authorityId: decided.claim.authorityId,
      evidenceRef: decided.claim.evidenceRef,
      state: 'pending',
      verifiedAt: null,
      createdAt: now,
    }
    t.insert(taxExemptionClaims).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decided.audit.action,
      target: row.id!,
      newValue: { kind: row.kind, authorityId: row.authorityId },
      at: now,
    })
    return toRecord(
      t.select().from(taxExemptionClaims).where(eq(taxExemptionClaims.id, row.id!)).get()!,
    )
  }, db)
}

export interface RecordOutcomeInput {
  workspaceId: string
  claimId: string
  verified: boolean
  decidedBy: 'provider' | 'manual-review'
}

/**
 * Store the outcome of the verification, which happens outside the app (rule 2). Only a pending
 * claim takes one. The outcome and the instant are stored; the reasoning is not, and there is no
 * field to put it in. The owner never calls this: nothing the owner sends can verify their own claim.
 */
export function recordTaxExemptionOutcome(
  input: RecordOutcomeInput,
  opts: Opts = {},
): TaxExemptionClaimRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(taxExemptionClaims)
      .where(
        and(
          eq(taxExemptionClaims.workspaceId, input.workspaceId),
          eq(taxExemptionClaims.id, input.claimId),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no such claim')
    const decided = recordVerification({
      current: row.state as ExemptionState,
      verified: input.verified,
      decidedBy: input.decidedBy,
    })
    if (!decided.ok) throw new ValidationError(decided.reason.key)
    t.update(taxExemptionClaims)
      .set({ state: decided.state, verifiedAt: decided.state === 'verified' ? now : null })
      .where(eq(taxExemptionClaims.id, input.claimId))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: `system:${input.decidedBy}`,
      action: decided.audit.action,
      target: input.claimId,
      newValue: { state: decided.state },
      at: now,
    })
    return toRecord(
      t.select().from(taxExemptionClaims).where(eq(taxExemptionClaims.id, input.claimId)).get()!,
    )
  }, db)
}

/**
 * What a workspace's invoice issued at `issuedAt` is taxed as: the newest claim that was verified
 * before that instant. A claim verified afterwards, pending or rejected leaves the invoice taxed.
 */
export function exemptionForInvoice(
  workspaceId: string,
  issuedAt: string,
  opts: Opts = {},
): { state: ExemptionState; kind?: string } {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(taxExemptionClaims)
    .where(
      and(
        eq(taxExemptionClaims.workspaceId, workspaceId),
        eq(taxExemptionClaims.state, 'verified'),
      ),
    )
    .all()
    .filter((r) => r.verifiedAt !== null && r.verifiedAt < issuedAt)
    .sort((a, b) => (a.verifiedAt! < b.verifiedAt! ? 1 : -1))
  const hit = rows[0]
  return hit ? { state: 'verified', kind: hit.kind } : { state: 'none' }
}
