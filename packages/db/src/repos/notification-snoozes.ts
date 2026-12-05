/**
 * Learning HUB, notification snoozes repository (migration 079, NTF-009).
 *
 * Storage only. The snooze times come from core `snoozeUntil`; whether an item
 * may be snoozed at all comes from core `canSnooze`. Both are applied here
 * before a row is written.
 */
import { and, asc, eq, isNull, lte } from 'drizzle-orm'
import { canSnooze } from '@learning-hub/core/notification-center/gate'
import {
  NOTIFICATION_CHANNEL_IDS,
  type NotificationChannelId,
} from '@learning-hub/core/notification-center/index'
import { getDb, type LearningHubDB } from '../client'
import { notificationSnoozes } from '../schema'

type Opts = { db?: LearningHubDB }

export interface SnoozeView {
  id: number
  channel: NotificationChannelId
  title: string
  body: string
  actionUrl: string | null
  until: string
}

const toView = (r: typeof notificationSnoozes.$inferSelect): SnoozeView => ({
  id: r.id,
  channel: r.channel as NotificationChannelId,
  title: r.title,
  body: r.body,
  actionUrl: r.actionUrl,
  until: r.until,
})

export type AddSnoozeResult =
  | { ok: true; snooze: SnoozeView }
  | { ok: false; problem: 'unknown-channel' | 'not-snoozable' | 'in-past' }

export function addSnooze(
  input: {
    channel: string
    title: string
    body?: string
    actionUrl?: string | null
    until: string
  },
  opts: Opts & { now?: Date } = {},
): AddSnoozeResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  if (!(NOTIFICATION_CHANNEL_IDS as readonly string[]).includes(input.channel)) {
    return { ok: false, problem: 'unknown-channel' }
  }
  const channel = input.channel as NotificationChannelId
  if (!canSnooze(channel)) return { ok: false, problem: 'not-snoozable' }
  if (!(new Date(input.until).getTime() > now.getTime())) return { ok: false, problem: 'in-past' }
  const row = db
    .insert(notificationSnoozes)
    .values({
      channel,
      title: input.title.slice(0, 200),
      body: (input.body ?? '').slice(0, 500),
      actionUrl: input.actionUrl ?? null,
      until: new Date(input.until).toISOString(),
      createdAt: now.toISOString(),
    })
    .returning()
    .get()
  return { ok: true, snooze: toView(row) }
}

/** Snoozes still waiting, soonest first. */
export function listPendingSnoozes(opts: Opts = {}): SnoozeView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(notificationSnoozes)
    .where(and(isNull(notificationSnoozes.redeliveredAt), isNull(notificationSnoozes.cancelledAt)))
    .orderBy(asc(notificationSnoozes.until))
    .all()
    .map(toView)
}

/** Pending snoozes whose time has come. */
export function listDueSnoozes(now: Date, opts: Opts = {}): SnoozeView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(notificationSnoozes)
    .where(
      and(
        isNull(notificationSnoozes.redeliveredAt),
        isNull(notificationSnoozes.cancelledAt),
        lte(notificationSnoozes.until, now.toISOString()),
      ),
    )
    .orderBy(asc(notificationSnoozes.until))
    .all()
    .map(toView)
}

/** Mark one snooze as returned. True only the first time, so it returns once. */
export function markSnoozeRedelivered(id: number, now: Date, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(notificationSnoozes)
      .set({ redeliveredAt: now.toISOString() })
      .where(
        and(
          eq(notificationSnoozes.id, id),
          isNull(notificationSnoozes.redeliveredAt),
          isNull(notificationSnoozes.cancelledAt),
        ),
      )
      .run().changes > 0
  )
}

export function cancelSnooze(id: number, now: Date, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(notificationSnoozes)
      .set({ cancelledAt: now.toISOString() })
      .where(
        and(
          eq(notificationSnoozes.id, id),
          isNull(notificationSnoozes.redeliveredAt),
          isNull(notificationSnoozes.cancelledAt),
        ),
      )
      .run().changes > 0
  )
}
