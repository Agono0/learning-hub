/**
 * Inbound webhook storage (lane L7c, spec 14.6 WHK-007): receivers, their sealed secrets and
 * the idempotency ledger.
 *
 * The path token is the address and half the credential: only its SHA-256 hash is stored, so a
 * database copy does not hand out live URLs, and a rotation stops the old path resolving at
 * once (rule 10). The signature secret is sealed with the same per-install AES-256-GCM key the
 * outbound secrets use (`webhook-seal`); no read function here returns it, only the creation
 * and rotation results carry the new values once (mirrors WHK-001 rule 3).
 */
import { and, asc, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { generateSecret } from '@learning-hub/core/webhooks'
import {
  generatePathToken,
  hashPathToken,
  InboundWebhookError,
  INBOUND_LIMITS,
  validateLabel,
  type InboundScheme,
} from '@learning-hub/core/webhooks/inbound'
import { getDb, type LearningHubDB } from '../client'
import { inboundCalls, inboundEndpoints, type InboundEndpointRow } from '../schema'
import { seal, unseal } from './webhooks'

const newId = (p: string) => `${p}_${randomUUID().replace(/-/g, '').slice(0, 20)}`

/** What a read route may return: the URL's token and the secret appear nowhere (rule 5 of WHK-001's list rule). */
export type PublicInboundEndpoint = Omit<InboundEndpointRow, 'pathTokenHash' | 'secretEnc'>

function view(r: InboundEndpointRow): PublicInboundEndpoint {
  const { pathTokenHash: _h, secretEnc: _s, ...rest } = r
  return rest
}

export function createInboundEndpoint(
  input: { workspaceId: string; label: string; scheme: InboundScheme; now?: number },
  db: LearningHubDB = getDb(),
): { endpoint: PublicInboundEndpoint; pathToken: string; secret: string | null } {
  const label = validateLabel(input.label)
  const count = db
    .select({ id: inboundEndpoints.id })
    .from(inboundEndpoints)
    .where(eq(inboundEndpoints.workspaceId, input.workspaceId))
    .all().length
  if (count >= INBOUND_LIMITS.endpointsPerWorkspace)
    throw new InboundWebhookError(
      'endpoint_limit',
      `A workspace holds at most ${INBOUND_LIMITS.endpointsPerWorkspace} inbound endpoints`,
    )
  const pathToken = generatePathToken()
  const secret = input.scheme === 'signature' ? generateSecret() : null
  const row: InboundEndpointRow = {
    id: newId('whi'),
    workspaceId: input.workspaceId,
    label,
    scheme: input.scheme,
    pathTokenHash: hashPathToken(pathToken),
    secretEnc: secret === null ? null : seal(secret, db),
    enabled: true,
    lastCalledAt: null,
    lastStatus: null,
    createdAt: input.now ?? Date.now(),
  }
  db.insert(inboundEndpoints).values(row).run()
  return { endpoint: view(row), pathToken, secret }
}

export function listInboundEndpoints(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): PublicInboundEndpoint[] {
  return db
    .select()
    .from(inboundEndpoints)
    .where(eq(inboundEndpoints.workspaceId, workspaceId))
    .orderBy(asc(inboundEndpoints.createdAt), asc(inboundEndpoints.id))
    .all()
    .map(view)
}

function ownedRow(id: string, workspaceId: string, db: LearningHubDB): InboundEndpointRow {
  const row = db.select().from(inboundEndpoints).where(eq(inboundEndpoints.id, id)).get()
  // Rule 8: an endpoint is per workspace; another workspace's id is a plain not-found.
  if (!row || row.workspaceId !== workspaceId)
    throw new InboundWebhookError('not_found', 'Endpoint not found')
  return row
}

export function setInboundEnabled(
  id: string,
  workspaceId: string,
  enabled: boolean,
  db: LearningHubDB = getDb(),
): PublicInboundEndpoint {
  ownedRow(id, workspaceId, db)
  db.update(inboundEndpoints).set({ enabled }).where(eq(inboundEndpoints.id, id)).run()
  return view(ownedRow(id, workspaceId, db))
}

export function deleteInboundEndpoint(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): void {
  ownedRow(id, workspaceId, db)
  db.delete(inboundCalls).where(eq(inboundCalls.endpointId, id)).run()
  db.delete(inboundEndpoints).where(eq(inboundEndpoints.id, id)).run()
}

/**
 * New path token (and a new secret when the scheme signs): the old path stops resolving on the
 * next read, because only the new hash is stored (rule 10).
 */
export function rotateInboundEndpoint(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { endpoint: PublicInboundEndpoint; pathToken: string; secret: string | null } {
  const row = ownedRow(id, workspaceId, db)
  const pathToken = generatePathToken()
  const secret = row.scheme === 'signature' ? generateSecret() : null
  db.update(inboundEndpoints)
    .set({
      pathTokenHash: hashPathToken(pathToken),
      secretEnc: secret === null ? null : seal(secret, db),
    })
    .where(eq(inboundEndpoints.id, id))
    .run()
  return { endpoint: view(ownedRow(id, workspaceId, db)), pathToken, secret }
}

/** Resolve a live path token to its endpoint. An unknown or disabled path is nothing. */
export function endpointByPathToken(
  token: string,
  db: LearningHubDB = getDb(),
): InboundEndpointRow | null {
  const row = db
    .select()
    .from(inboundEndpoints)
    .where(eq(inboundEndpoints.pathTokenHash, hashPathToken(token)))
    .get()
  if (!row || !row.enabled) return null
  return row
}

/** The secrets the verifier may trust for this endpoint (unsealed on demand, never listed). */
export function secretsForInbound(row: InboundEndpointRow, db: LearningHubDB = getDb()): string[] {
  return row.secretEnc === null ? [] : [unseal(row.secretEnc, db)]
}

export type ClaimResult =
  { kind: 'claimed' } | { kind: 'duplicate'; eventId: string; calledAt: number }

/**
 * Claim one (endpoint, idempotency key) pair (rule 6). The first call wins the insert; a retry
 * reads the winner's event id back, so the sender's retry is safe and one event is emitted.
 */
export function claimCall(
  input: { endpointId: string; idemKey: string; eventId: string; status: string; now?: number },
  db: LearningHubDB = getDb(),
): ClaimResult {
  const calledAt = input.now ?? Date.now()
  const wrote = db
    .insert(inboundCalls)
    .values({
      endpointId: input.endpointId,
      idemKey: input.idemKey,
      eventId: input.eventId,
      calledAt,
      status: input.status,
    })
    .onConflictDoNothing()
    .run()
  if (wrote.changes > 0) return { kind: 'claimed' }
  const existing = db
    .select()
    .from(inboundCalls)
    .where(
      and(eq(inboundCalls.endpointId, input.endpointId), eq(inboundCalls.idemKey, input.idemKey)),
    )
    .get()
  return { kind: 'duplicate', eventId: existing!.eventId, calledAt: existing!.calledAt }
}

/** The list's last-call line (rule 7): time and outcome, never the body. */
export function recordCallStatus(
  id: string,
  status: 'ok' | 'rejected',
  now?: number,
  db: LearningHubDB = getDb(),
): void {
  db.update(inboundEndpoints)
    .set({ lastCalledAt: now ?? Date.now(), lastStatus: status })
    .where(eq(inboundEndpoints.id, id))
    .run()
}
