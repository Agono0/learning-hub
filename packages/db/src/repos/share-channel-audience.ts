/**
 * Channel reach, host side (spec 10.109 WDN-002).
 *
 * A host counts the people a takedown would affect without ever learning who
 * they are: each subscriber presents an opaque install id, and this table
 * records only that id with when it was first and last seen. There is no
 * handle here to leak, and no query in this module can return one.
 */
import { randomUUID } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import {
  isSubscriberIdFormat,
  takedownAudience,
  type TakedownAudience,
} from '@learning-hub/core/share-channels/audience'
import { getDb, getRawDb, type LearningHubDB, type RawSqliteHandle } from '../client'
import { shareChannelHostSubscribers } from '../schema'

type Db = LearningHubDB

/**
 * Record that this subscriber was served this channel. Upsert: the first sight
 * sets firstSeenAt and never moves again, the last sight moves on every visit.
 */
export function recordHostSubscriber(
  channelId: string,
  subscriberId: string,
  now: string = new Date().toISOString(),
  db: Db = getDb(),
): { ok: boolean } {
  if (!isSubscriberIdFormat(subscriberId)) return { ok: false }
  db.insert(shareChannelHostSubscribers)
    .values({ channelId, subscriberId, firstSeenAt: now, lastSeenAt: now })
    .onConflictDoUpdate({
      target: [shareChannelHostSubscribers.channelId, shareChannelHostSubscribers.subscriberId],
      set: { lastSeenAt: now },
    })
    .run()
  return { ok: true }
}

/** How many distinct subscribers this channel reaches, right now. */
export function countHostSubscribers(channelId: string, db: Db = getDb()): number {
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(shareChannelHostSubscribers)
    .where(eq(shareChannelHostSubscribers.channelId, channelId))
    .get()
  return row?.n ?? 0
}

/** The audience line a takedown confirm shows: a number and when it was read. */
export function hostedChannelAudience(
  channelId: string,
  db: Db = getDb(),
  now: string = new Date().toISOString(),
): TakedownAudience {
  return takedownAudience(countHostSubscribers(channelId, db), now)
}

/**
 * This subscription's opaque id, generated on first use and kept afterwards so
 * a host counts one copy once. It identifies a copy, never a person.
 */
export function ensureSubscriberId(
  channelId: string,
  opts: { database?: RawSqliteHandle } = {},
): string | null {
  const database = opts.database ?? getRawDb()
  const row = database
    .prepare('SELECT subscriber_id FROM "share_channel_subscriptions" WHERE channel_id = ?')
    .get(channelId) as { subscriber_id?: string | null } | undefined
  if (!row) return null
  if (row.subscriber_id && isSubscriberIdFormat(row.subscriber_id)) return row.subscriber_id
  const generated = randomUUID()
  database
    .prepare('UPDATE "share_channel_subscriptions" SET subscriber_id = ? WHERE channel_id = ?')
    .run(generated, channelId)
  return generated
}

/** Forget one subscriber's presence: used when they unsubscribe. */
export function forgetHostSubscriber(
  channelId: string,
  subscriberId: string,
  db: Db = getDb(),
): void {
  db.delete(shareChannelHostSubscribers)
    .where(
      and(
        eq(shareChannelHostSubscribers.channelId, channelId),
        eq(shareChannelHostSubscribers.subscriberId, subscriberId),
      ),
    )
    .run()
}
