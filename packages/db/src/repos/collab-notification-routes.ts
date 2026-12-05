/**
 * Per-content notification overrides and the collab event ledger (spec 09, COL-090, COL-394, COL-395,
 * COL-455).
 *
 * Two things live here:
 *
 *   - The overrides. A person who turns one deck down meant that deck, so an override is keyed by
 *     (owner, content kind, content key) and wins over the class default. Setting `none` is a real
 *     answer and is stored as one, not as a deleted row: "I turned this off" and "I never chose" are
 *     different states, and only one of them should survive a later default change.
 *   - The ledger write. A collab event is recorded whether it was delivered or dropped, with the closed
 *     class, the target and the reason (COL-090 rules 2 and 6). The log is the complete record; delivery
 *     is a consequence of it, never the other way round.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  routeCollabEvent,
  type DeliveryChannel,
  type RouteDecision,
  type RouteOverride,
} from '@learning-hub/core/collab-notifications'
import { notificationLog, notificationRoutes } from '../schema'
import { getDb, type LearningHubDB } from '../client'

export interface ContentRoute {
  readonly contentKind: string
  readonly contentKey: string
  readonly channel: DeliveryChannel
}

/** The overrides one person has set, optionally for one kind of content. */
export function routesFor(
  ownerId: string,
  opts: { db?: LearningHubDB; contentKind?: string } = {},
): ContentRoute[] {
  const db = opts.db ?? getDb()
  const where = opts.contentKind
    ? and(
        eq(notificationRoutes.ownerId, ownerId),
        eq(notificationRoutes.contentKind, opts.contentKind),
      )
    : eq(notificationRoutes.ownerId, ownerId)
  return db
    .select()
    .from(notificationRoutes)
    .where(where)
    .orderBy(desc(notificationRoutes.updatedAt))
    .all()
    .map((row) => ({
      contentKind: row.contentKind,
      contentKey: row.contentKey,
      channel: row.channel as DeliveryChannel,
    }))
}

/** Sets or replaces one override. Returns the stored route. */
export function setRoute(
  input: {
    readonly ownerId: string
    readonly contentKind: string
    readonly contentKey: string
    readonly channel: DeliveryChannel
    readonly now?: Date
  },
  opts: { db?: LearningHubDB } = {},
): ContentRoute {
  const db = opts.db ?? getDb()
  const updatedAt = (input.now ?? new Date()).toISOString()
  db.insert(notificationRoutes)
    .values({
      ownerId: input.ownerId,
      contentKind: input.contentKind,
      contentKey: input.contentKey,
      channel: input.channel,
      updatedAt,
    })
    .onConflictDoUpdate({
      target: [
        notificationRoutes.ownerId,
        notificationRoutes.contentKind,
        notificationRoutes.contentKey,
      ],
      set: { channel: input.channel, updatedAt },
    })
    .run()
  return { contentKind: input.contentKind, contentKey: input.contentKey, channel: input.channel }
}

/** Removes one override, returning to the class default. True when a row was removed. */
export function clearRoute(
  input: { readonly ownerId: string; readonly contentKind: string; readonly contentKey: string },
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const gone = db
    .delete(notificationRoutes)
    .where(
      and(
        eq(notificationRoutes.ownerId, input.ownerId),
        eq(notificationRoutes.contentKind, input.contentKind),
        eq(notificationRoutes.contentKey, input.contentKey),
      ),
    )
    .returning({ id: notificationRoutes.id })
    .all()
  return gone.length > 0
}

export interface CollabEventInput {
  readonly eventClass: string
  readonly target: { readonly kind: string; readonly id: string } | null
  readonly recipientId: string
  readonly selfCaused: boolean
  readonly hasAccess: boolean
  readonly quietHours?: boolean
  readonly title: string
  readonly body?: string
  readonly actionUrl?: string
  readonly now?: Date
}

export interface CollabEventOutcome {
  readonly decision: RouteDecision
  readonly logged: true
}

/**
 * Decides one collab event and records it, in that order. The decision comes from the core rule with
 * this person's overrides; the ledger row carries the class, the target and the reason either way, so a
 * dropped event is still findable and a support reader can say why it never arrived.
 */
export function routeAndLogCollabEvent(
  input: CollabEventInput,
  opts: { db?: LearningHubDB } = {},
): CollabEventOutcome {
  const db = opts.db ?? getDb()
  const overrides: RouteOverride[] = routesFor(input.recipientId, { db }).map((route) => ({
    contentKey: route.contentKey,
    channel: route.channel,
  }))
  const decision = routeCollabEvent({
    eventClass: input.eventClass,
    target: input.target,
    selfCaused: input.selfCaused,
    hasAccess: input.hasAccess,
    overrides,
    quietHours: input.quietHours,
  })
  db.insert(notificationLog)
    .values({
      channel: decision.channel,
      title: input.title,
      body: input.body ?? '',
      actionUrl: input.actionUrl,
      decision: decision.deliver ? 'deliver' : `suppress_${decision.reason}`,
      eventClass: decision.eventClass ?? 'unknown',
      targetKind: input.target?.kind ?? null,
      targetId: input.target?.id ?? null,
      reason: decision.reason,
      createdAt: (input.now ?? new Date()).toISOString(),
    })
    .run()
  return { decision, logged: true }
}

export interface CollabLogRow {
  readonly id: number
  readonly eventClass: string | null
  readonly targetId: string | null
  readonly decision: string
  readonly reason: string | null
  readonly createdAt: string
}

/** The ledger rows, newest first, for the per-content screen and for support. */
export function listCollabLog(
  opts: { db?: LearningHubDB; eventClass?: string; limit?: number } = {},
): CollabLogRow[] {
  const db = opts.db ?? getDb()
  const limit = Math.max(1, Math.min(opts.limit ?? 50, 200))
  const base = db
    .select({
      id: notificationLog.id,
      eventClass: notificationLog.eventClass,
      targetId: notificationLog.targetId,
      decision: notificationLog.decision,
      reason: notificationLog.reason,
      createdAt: notificationLog.createdAt,
    })
    .from(notificationLog)
  return opts.eventClass
    ? base
        .where(eq(notificationLog.eventClass, opts.eventClass))
        .orderBy(desc(notificationLog.id))
        .limit(limit)
        .all()
    : base.orderBy(desc(notificationLog.id)).limit(limit).all()
}
