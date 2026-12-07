/**
 * Webhook storage (lane L7, spec 14.6): endpoints, sealed secrets, deliveries, the pull
 * event stream and the failure counters.
 *
 * Secrets are sealed with AES-256-GCM under a random per-install key kept in
 * `install_secrets` (a device-local table that never syncs), so a copy of the endpoints
 * table alone does not reveal them. No read function here returns a secret: only
 * `secretsForDelivery`, used by the delivery worker, unseals, and the creation and
 * rotation results carry the new value once (WHK-001 rule 3).
 */
import { and, asc, desc, eq, gte, isNotNull, lt, sql } from 'drizzle-orm'
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto'
import {
  WEBHOOK_LIMITS,
  WebhookError,
  activeSecrets,
  DELIVERY_BODY_RETENTION_MS,
  deliveryKey,
  replayDeliveryKey,
  generateSecret,
  recordDelivery,
  reenable,
  rotateSecret,
  validateEndpointUrl,
  validateSubscription,
  type HealthState,
} from '@learning-hub/core/webhooks'
import { encodeCursor, pageAfter } from '@learning-hub/core/publicapi'
import { getDb, type LearningHubDB } from '../client'
import { claimDueRetryRow } from './retry-claim'
import {
  hubEvents,
  installSecrets,
  webhookDeliveries,
  webhookEndpoints,
  workspaceAuditLog,
  type HubEventRow,
  type WebhookDeliveryRow,
  type WebhookEndpointRow,
} from '../schema'
import { withTransaction } from '../transaction'

/** Events stay in the pull stream this long (WHK-005 rule 2, `proposal`: 7 days). */
export const EVENT_RETENTION_MS = 7 * 24 * 3_600_000

const newId = (p: string) => `${p}_${randomUUID().replace(/-/g, '').slice(0, 20)}`

// ─── Sealing ─────────────────────────────────────────────────────────────────

function installKey(db: LearningHubDB): Buffer {
  const found = db
    .select()
    .from(installSecrets)
    .where(eq(installSecrets.name, 'webhook-seal'))
    .get()
  if (found) return Buffer.from(found.value, 'base64')
  const key = randomBytes(32)
  db.insert(installSecrets)
    .values({ name: 'webhook-seal', value: key.toString('base64'), createdAt: Date.now() })
    .onConflictDoNothing()
    .run()
  const again = db
    .select()
    .from(installSecrets)
    .where(eq(installSecrets.name, 'webhook-seal'))
    .get()
  return Buffer.from(again!.value, 'base64')
}

export function seal(plain: string, db: LearningHubDB = getDb()): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', installKey(db), iv)
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()])
  return `v1.${iv.toString('base64')}.${c.getAuthTag().toString('base64')}.${body.toString('base64')}`
}

export function unseal(sealed: string, db: LearningHubDB = getDb()): string {
  const [v, iv, tag, body] = sealed.split('.')
  if (v !== 'v1' || !iv || !tag || !body)
    throw new WebhookError('seal_bad', 'Unreadable sealed value')
  const d = createDecipheriv('aes-256-gcm', installKey(db), Buffer.from(iv, 'base64'))
  d.setAuthTag(Buffer.from(tag, 'base64'))
  return Buffer.concat([d.update(Buffer.from(body, 'base64')), d.final()]).toString('utf8')
}

// ─── Endpoints ───────────────────────────────────────────────────────────────

/** What a read route may return: no secrets, only whether a previous one is still valid. */
export type PublicEndpoint = Omit<WebhookEndpointRow, 'secretEnc' | 'secretPrevEnc'> & {
  rotating: boolean
}

function view(r: WebhookEndpointRow, now: number): PublicEndpoint {
  const { secretEnc: _a, secretPrevEnc: _b, ...rest } = r
  return { ...rest, rotating: r.secretPrevEnc !== null && (r.secretPrevExpiresAt ?? 0) > now }
}

export function createEndpoint(
  input: {
    workspaceId: string
    url: string
    events: string[]
    allowLoopback?: boolean
    ownHosts?: string[]
    now?: number
  },
  db: LearningHubDB = getDb(),
): { endpoint: PublicEndpoint; secret: string } {
  const now = input.now ?? Date.now()
  const url = validateEndpointUrl(input.url, {
    allowLoopback: input.allowLoopback === true,
    ...(input.ownHosts ? { ownHosts: input.ownHosts } : {}),
  })
  const events = validateSubscription(input.events)
  const n = db
    .select({ n: sql<number>`count(*)` })
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, input.workspaceId))
    .get()?.n
  if ((n ?? 0) >= WEBHOOK_LIMITS.endpointsPerWorkspace)
    throw new WebhookError(
      'endpoint_limit',
      `A workspace holds at most ${WEBHOOK_LIMITS.endpointsPerWorkspace} endpoints`,
    )
  const secret = generateSecret()
  const row: WebhookEndpointRow = {
    id: newId('whk'),
    workspaceId: input.workspaceId,
    url: url.href,
    secretEnc: seal(secret, db),
    secretPrevEnc: null,
    secretPrevExpiresAt: null,
    events,
    enabled: true,
    allowLoopback: input.allowLoopback === true,
    failureCount: 0,
    failingSince: null,
    failureThreshold: null,
    disabledAt: null,
    disabledReason: null,
    lastDeliveryAt: null,
    lastFailureReason: null,
    createdAt: now,
  }
  db.insert(webhookEndpoints).values(row).run()
  return { endpoint: view(row, now), secret }
}

function raw(id: string, workspaceId: string, db: LearningHubDB): WebhookEndpointRow | null {
  return (
    db
      .select()
      .from(webhookEndpoints)
      .where(and(eq(webhookEndpoints.id, id), eq(webhookEndpoints.workspaceId, workspaceId)))
      .get() ?? null
  )
}

export function listEndpoints(
  workspaceId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): PublicEndpoint[] {
  return db
    .select()
    .from(webhookEndpoints)
    .where(eq(webhookEndpoints.workspaceId, workspaceId))
    .orderBy(asc(webhookEndpoints.createdAt))
    .all()
    .map((r) => view(r, now))
}

export function getEndpoint(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): PublicEndpoint | null {
  const r = raw(id, workspaceId, db)
  return r ? view(r, now) : null
}

export function updateEndpoint(
  id: string,
  workspaceId: string,
  patch: {
    url?: string
    events?: string[]
    enabled?: boolean
    failureThreshold?: number | null
    ownHosts?: string[]
  },
  db: LearningHubDB = getDb(),
  now = Date.now(),
): PublicEndpoint | null {
  const cur = raw(id, workspaceId, db)
  if (!cur) return null
  const set: Partial<WebhookEndpointRow> = {}
  if (patch.url !== undefined)
    set.url = validateEndpointUrl(patch.url, {
      allowLoopback: cur.allowLoopback,
      ...(patch.ownHosts ? { ownHosts: patch.ownHosts } : {}),
    }).href
  if (patch.events !== undefined) set.events = validateSubscription(patch.events)
  if (patch.failureThreshold !== undefined) {
    if (
      patch.failureThreshold !== null &&
      (!Number.isInteger(patch.failureThreshold) || patch.failureThreshold < 1)
    )
      throw new WebhookError('threshold_invalid', 'The threshold is a whole number of at least 1')
    set.failureThreshold = patch.failureThreshold
  }
  if (patch.enabled === false) set.enabled = false
  if (patch.enabled === true) {
    // Re-enabling clears the counters and replays nothing (WHK-004 rule 4); the secret stays.
    const h = reenable(health(cur))
    set.enabled = true
    set.failureCount = h.failureCount
    set.failingSince = null
    set.disabledAt = null
    set.disabledReason = null
  }
  if (Object.keys(set).length > 0)
    db.update(webhookEndpoints).set(set).where(eq(webhookEndpoints.id, id)).run()
  return getEndpoint(id, workspaceId, db, now)
}

export function deleteEndpoint(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): boolean {
  const cur = raw(id, workspaceId, db)
  if (!cur) return false
  withTransaction((tx) => {
    tx.delete(webhookDeliveries).where(eq(webhookDeliveries.endpointId, id)).run()
    tx.delete(webhookEndpoints).where(eq(webhookEndpoints.id, id)).run()
  }, db)
  return true
}

/** Rotate: the new secret is returned once; the old one stays valid for the overlap. */
export function rotateEndpointSecret(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): { endpoint: PublicEndpoint; secret: string } | null {
  const cur = raw(id, workspaceId, db)
  if (!cur) return null
  const next = generateSecret()
  const slots = rotateSecret({ secret: unseal(cur.secretEnc, db) }, now, next)
  db.update(webhookEndpoints)
    .set({
      secretEnc: seal(slots.secret, db),
      secretPrevEnc: seal(slots.prev!, db),
      secretPrevExpiresAt: slots.prevExpiresAt!,
    })
    .where(eq(webhookEndpoints.id, id))
    .run()
  return { endpoint: getEndpoint(id, workspaceId, db, now)!, secret: next }
}

/** For the delivery worker only: the secrets valid right now, newest first. */
export function secretsForDelivery(
  id: string,
  db: LearningHubDB = getDb(),
  now = Date.now(),
): string[] {
  const r = db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, id)).get()
  if (!r) return []
  return activeSecrets(
    {
      secret: unseal(r.secretEnc, db),
      prev: r.secretPrevEnc ? unseal(r.secretPrevEnc, db) : undefined,
      prevExpiresAt: r.secretPrevExpiresAt ?? undefined,
    },
    now,
  )
}

/** Enabled endpoints in a workspace subscribed to an event. */
export function endpointsForEvent(
  workspaceId: string,
  event: string,
  db: LearningHubDB = getDb(),
): WebhookEndpointRow[] {
  return db
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.workspaceId, workspaceId), eq(webhookEndpoints.enabled, true)))
    .all()
    .filter((e) => e.events.includes(event))
}

function health(r: WebhookEndpointRow): HealthState {
  return {
    failureCount: r.failureCount,
    failingSince: r.failingSince ?? undefined,
    disabledAt: r.disabledAt ?? undefined,
    disabledReason: r.disabledReason ?? undefined,
    threshold: r.failureThreshold ?? undefined,
  }
}

// ─── Deliveries ──────────────────────────────────────────────────────────────

/**
 * Record one attempt and fold it into the endpoint health in the same transaction.
 * Returns `justDisabled` true exactly once so the caller sends one notification.
 */
export function recordAttempt(
  input: {
    endpointId: string
    eventId: string
    attempt: number
    ok: boolean
    responseStatus?: number
    durationMs?: number
    test?: boolean
    reason?: string
    nextAttemptAt?: number | null
    body?: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): { delivery: WebhookDeliveryRow; justDisabled: boolean } {
  const now = input.now ?? Date.now()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const ep = t
      .select()
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.id, input.endpointId))
      .get()
    if (!ep) throw new WebhookError('endpoint_missing', 'No such endpoint')
    const delivery: WebhookDeliveryRow = {
      id: newId('dlv'),
      endpointId: input.endpointId,
      eventId: input.eventId,
      deliveryKey: deliveryKey(input.endpointId, input.eventId),
      attempt: input.attempt,
      status: input.ok ? 'succeeded' : input.nextAttemptAt != null ? 'retrying' : 'failed',
      responseStatus: input.responseStatus ?? null,
      durationMs: input.durationMs ?? null,
      isTest: input.test === true,
      nextAttemptAt: input.nextAttemptAt ?? null,
      body: input.body ?? null,
      createdAt: now,
    }
    t.insert(webhookDeliveries).values(delivery).run()
    const upd = recordDelivery(health(ep), {
      ok: input.ok,
      now,
      ...(input.test === true ? { test: true } : {}),
      ...(input.reason ? { reason: input.reason } : {}),
    })
    t.update(webhookEndpoints)
      .set({
        failureCount: upd.state.failureCount,
        failingSince: upd.state.failingSince ?? null,
        enabled: upd.state.disabledAt === undefined,
        disabledAt: upd.state.disabledAt ?? null,
        disabledReason: upd.state.disabledReason ?? null,
        ...(input.test === true ? {} : { lastDeliveryAt: now }),
        ...(!input.ok && input.test !== true
          ? {
              lastFailureReason: (input.reason ?? `status ${input.responseStatus ?? 'none'}`).slice(
                0,
                200,
              ),
            }
          : {}),
      })
      .where(eq(webhookEndpoints.id, input.endpointId))
      .run()
    return { delivery, justDisabled: upd.justDisabled }
  }, db)
}

export function listDeliveries(
  endpointId: string,
  limit = 50,
  db: LearningHubDB = getDb(),
): WebhookDeliveryRow[] {
  return db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.endpointId, endpointId))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(Math.min(200, Math.max(1, limit)))
    .all()
}

/** The stored endpoint row, for the delivery worker (it holds sealed secrets: never return it to a caller). */
export function endpointRow(id: string, db: LearningHubDB = getDb()): WebhookEndpointRow | null {
  return db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, id)).get() ?? null
}

/**
 * Claim a due retry delivery (L7): close its marker, conditionally, so only the sweep that wins
 * the row sends it. The marker is still closed before the send, which is this path's existing
 * at-least-once rule (a crash between the send and `recordAttempt` can repeat a delivery, and the
 * receiver dedupes on the delivery key); what the condition adds is that two workers reading the
 * same due list cannot both send the same attempt.
 */
export function claimDueDelivery(id: string, now: number, db: LearningHubDB = getDb()): boolean {
  return claimDueRetryRow(db, webhookDeliveries, id, { status: 'failed', nextAttemptAt: null }, now)
}

/** Deliveries waiting for a retry that is now due. */
export function dueDeliveries(now: number, db: LearningHubDB = getDb()): WebhookDeliveryRow[] {
  return db
    .select()
    .from(webhookDeliveries)
    .where(
      and(
        eq(webhookDeliveries.status, 'retrying'),
        sql`${webhookDeliveries.nextAttemptAt} <= ${now}`,
      ),
    )
    .orderBy(asc(webhookDeliveries.nextAttemptAt))
    .all()
}

// ─── The event stream (pull side) ────────────────────────────────────────────

export function appendEvent(
  input: { workspaceId: string; type: string; data: unknown; now?: number; id?: string },
  db: LearningHubDB = getDb(),
): HubEventRow {
  const row: HubEventRow = {
    id: input.id ?? newId('evt'),
    workspaceId: input.workspaceId,
    type: input.type,
    data: input.data,
    createdAt: input.now ?? Date.now(),
  }
  db.insert(hubEvents).values(row).run()
  return row
}

/** One page after a cursor, oldest first, optionally narrowed to some event types. */
export function readEvents(
  workspaceId: string,
  opts: { cursor?: string; limit?: number; types?: string[]; now?: number },
  db: LearningHubDB = getDb(),
): { events: HubEventRow[]; next: string | null } | { error: 'bad_cursor' } {
  const now = opts.now ?? Date.now()
  const all = db
    .select()
    .from(hubEvents)
    .where(
      and(
        eq(hubEvents.workspaceId, workspaceId),
        gte(hubEvents.createdAt, now - EVENT_RETENTION_MS),
      ),
    )
    .orderBy(asc(hubEvents.createdAt), asc(hubEvents.id))
    .all()
    .filter((e) => !opts.types || opts.types.length === 0 || opts.types.includes(e.type))
  const page = pageAfter(
    all.map((e) => ({ ...e, t: e.createdAt })),
    opts.cursor,
    opts.limit ?? 50,
  )
  if ('error' in page) return page
  return { events: page.items.map(({ t: _t, ...e }) => e as HubEventRow), next: page.next }
}

/** Preview of replaying a backlog to an endpoint: count and range, nothing sent (WHK-004 rule 5). */
export function backlogPreview(
  workspaceId: string,
  endpointEvents: string[],
  since: number,
  db: LearningHubDB = getDb(),
): { count: number; from: number | null; to: number | null } {
  const rows = db
    .select({ t: hubEvents.createdAt, type: hubEvents.type })
    .from(hubEvents)
    .where(and(eq(hubEvents.workspaceId, workspaceId), gte(hubEvents.createdAt, since)))
    .orderBy(asc(hubEvents.createdAt))
    .all()
    .filter((r) => endpointEvents.includes(r.type))
  return { count: rows.length, from: rows[0]?.t ?? null, to: rows[rows.length - 1]?.t ?? null }
}

/**
 * Delete events past retention. Returns how many went.
 *
 * Install-wide by design: retention is a time rule over `hub_events`, and every workspace's events
 * age out the same way. That is right for a maintenance sweep and dangerous behind a route - a
 * session-facing caller would delete other workspaces' events - so anything but the sweep needs a
 * workspaceId filter before it may call this.
 *
 * NO CALL SITE YET. The maintenance sweep is not on main.
 */
export function pruneEvents(now: number, db: LearningHubDB = getDb()): number {
  return db
    .delete(hubEvents)
    .where(lt(hubEvents.createdAt, now - EVENT_RETENTION_MS))
    .run().changes
}

// ─── Management surfaces (WMG-001 to WMG-003, spec 14.20) ───────────────────

/** One delivery row of one endpoint, or null when it is not there (WMG-002). */
export function getDelivery(
  endpointId: string,
  deliveryId: string,
  db: LearningHubDB = getDb(),
): WebhookDeliveryRow | null {
  return (
    db
      .select()
      .from(webhookDeliveries)
      .where(
        and(eq(webhookDeliveries.id, deliveryId), eq(webhookDeliveries.endpointId, endpointId)),
      )
      .get() ?? null
  )
}

/**
 * Queue a delivery again (WMG-002 rule 5): a fresh `retrying` row due now, carrying the
 * stored body and a derived delivery key, so the next worker sweep re-sends it, the row
 * still links back to the event, and a receiver that de-duplicates on the key can tell the
 * replay apart. Refused once the body was trimmed to metadata per the retention rule
 * (WMG-002 rule 4).
 */
export function replayDelivery(
  endpointId: string,
  deliveryId: string,
  o: { now?: number } = {},
  db: LearningHubDB = getDb(),
): WebhookDeliveryRow {
  const now = o.now ?? Date.now()
  const cur = getDelivery(endpointId, deliveryId, db)
  if (!cur) throw new WebhookError('delivery_missing', 'No such delivery')
  if (cur.body === null)
    throw new WebhookError(
      'payload_trimmed',
      'The stored payload is gone per the retention rule; re-publish the event instead',
    )
  const marker = cur.deliveryKey.indexOf(':replay:')
  const baseKey = marker === -1 ? cur.deliveryKey : cur.deliveryKey.slice(0, marker)
  const prior =
    db
      .select({ n: sql<number>`count(*)` })
      .from(webhookDeliveries)
      .where(
        and(
          eq(webhookDeliveries.endpointId, endpointId),
          sql`${webhookDeliveries.deliveryKey} LIKE ${baseKey + ':replay:%'}`,
        ),
      )
      .get()?.n ?? 0
  const row: WebhookDeliveryRow = {
    id: newId('dlv'),
    endpointId,
    eventId: cur.eventId,
    deliveryKey: replayDeliveryKey(baseKey, prior + 1),
    attempt: 0,
    status: 'retrying',
    responseStatus: null,
    durationMs: null,
    isTest: cur.isTest,
    nextAttemptAt: now,
    body: cur.body,
    createdAt: now,
  }
  db.insert(webhookDeliveries).values(row).run()
  return row
}

/**
 * Trim stored bodies older than the retention window to metadata (WMG-002 rule 3). The
 * worker calls it on each sweep; returns how many rows were trimmed.
 */
export function trimDeliveryBodies(o: { now?: number } = {}, db: LearningHubDB = getDb()): number {
  const now = o.now ?? Date.now()
  return db
    .update(webhookDeliveries)
    .set({ body: null })
    .where(
      and(
        lt(webhookDeliveries.createdAt, now - DELIVERY_BODY_RETENTION_MS),
        isNotNull(webhookDeliveries.body),
      ),
    )
    .run().changes
}

/** One audit row for a management action; always inside the action's transaction. */
function writeWebhookAudit(
  tx: LearningHubDB,
  entry: { workspaceId: string; actor: string; action: string; target: string; at: string },
): void {
  tx.insert(workspaceAuditLog)
    .values({
      workspaceId: entry.workspaceId,
      actor: entry.actor,
      action: entry.action,
      target: entry.target,
      oldValue: null,
      newValue: null,
      at: entry.at,
    })
    .run()
}

/**
 * Owner disable and enable (WMG-003 rule 4). Disabling stops deliveries at once and keeps
 * the endpoint and its log; enabling clears the failure counters like a re-enable after
 * dead-lettering and replays nothing (WHK-004 rule 4). Both write one audit row with the
 * actor and the time in the same transaction (WMG-003 rules 5 and 8).
 */
export function setEndpointEnabled(
  id: string,
  workspaceId: string,
  enabled: boolean,
  o: { actor: string; reason?: string; now?: number },
  db: LearningHubDB = getDb(),
): PublicEndpoint | null {
  const now = o.now ?? Date.now()
  const cur = raw(id, workspaceId, db)
  if (!cur) return null
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    if (enabled) {
      const h = reenable(health(cur))
      t.update(webhookEndpoints)
        .set({
          enabled: true,
          failureCount: h.failureCount,
          failingSince: null,
          disabledAt: null,
          disabledReason: null,
        })
        .where(eq(webhookEndpoints.id, id))
        .run()
    } else {
      t.update(webhookEndpoints)
        .set({
          enabled: false,
          disabledAt: now,
          disabledReason: (o.reason ?? 'manual').slice(0, 200),
        })
        .where(eq(webhookEndpoints.id, id))
        .run()
    }
    writeWebhookAudit(t, {
      workspaceId,
      actor: o.actor,
      action: enabled ? 'webhook.enabled' : 'webhook.disabled',
      target: id,
      at: new Date(now).toISOString(),
    })
  }, db)
  return getEndpoint(id, workspaceId, db, now)
}

/**
 * Rotate with the audit row (WMG-003 rules 1 and 5): the new secret is returned once, the
 * old one keeps verifying for the overlap window, and one workspace audit entry lands in
 * the same transaction.
 */
export function rotateEndpointSecretAudited(
  id: string,
  workspaceId: string,
  o: { actor: string; now?: number },
  db: LearningHubDB = getDb(),
): { endpoint: PublicEndpoint; secret: string } | null {
  const now = o.now ?? Date.now()
  const cur = raw(id, workspaceId, db)
  if (!cur) return null
  const next = generateSecret()
  const slots = rotateSecret({ secret: unseal(cur.secretEnc, db) }, now, next)
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    t.update(webhookEndpoints)
      .set({
        secretEnc: seal(slots.secret, t),
        secretPrevEnc: seal(slots.prev!, t),
        secretPrevExpiresAt: slots.prevExpiresAt!,
      })
      .where(eq(webhookEndpoints.id, id))
      .run()
    writeWebhookAudit(t, {
      workspaceId,
      actor: o.actor,
      action: 'webhook.secret.rotated',
      target: id,
      at: new Date(now).toISOString(),
    })
  }, db)
  return { endpoint: getEndpoint(id, workspaceId, db, now)!, secret: next }
}

export { encodeCursor }
