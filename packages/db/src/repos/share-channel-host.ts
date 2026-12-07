/**
 * Local channel hosting: persists ChannelManifests so this instance serves as
 * a real channel host (HTTP transport fetches the manifest from it), and as
 * the anchor for subscription pull requests.
 */
import { desc, eq } from 'drizzle-orm'
import {
  ChannelManifestSchema,
  publishUpdate,
  type ChannelManifest,
} from '@learning-hub/core/share-channels/engine'
import { closeChannel, isChannelClosed } from '@learning-hub/core/share-channels/close'
import { getDb, type LearningHubDB } from '../client'
import { shareChannelManifests } from '../schema'
import { withTransaction } from '../transaction'

type Db = LearningHubDB

function parseManifest(json: string): ChannelManifest {
  return ChannelManifestSchema.parse(JSON.parse(json))
}

/** Host a new channel manifest. Fails if the channelId is already hosted. */
export function hostChannel(
  manifest: ChannelManifest,
  db: Db = getDb(),
): { ok: boolean; error?: string; manifest?: ChannelManifest } {
  const checked = ChannelManifestSchema.parse(manifest)
  const existing = db
    .select({ channelId: shareChannelManifests.channelId })
    .from(shareChannelManifests)
    .where(eq(shareChannelManifests.channelId, checked.channelId))
    .get()
  if (existing) return { ok: false, error: `channel '${checked.channelId}' is already hosted` }
  db.insert(shareChannelManifests)
    .values({ channelId: checked.channelId, manifestJson: JSON.stringify(checked) })
    .run()
  return { ok: true, manifest: checked }
}

/**
 * Replace a hosted channel's manifest after its creator published a new
 * version from the library. Only an already-hosted channel can be updated,
 * so this can never silently publish a channel the instance does not host.
 */
export function setHostedChannelManifest(
  manifest: ChannelManifest,
  db: Db = getDb(),
): { ok: boolean; error?: string; manifest?: ChannelManifest } {
  const checked = ChannelManifestSchema.parse(manifest)
  const existing = db
    .select({ channelId: shareChannelManifests.channelId })
    .from(shareChannelManifests)
    .where(eq(shareChannelManifests.channelId, checked.channelId))
    .get()
  if (!existing) return { ok: false, error: `channel '${checked.channelId}' is not hosted here` }
  db.update(shareChannelManifests)
    .set({ manifestJson: JSON.stringify(checked), updatedAt: new Date().toISOString() })
    .where(eq(shareChannelManifests.channelId, checked.channelId))
    .run()
  return { ok: true, manifest: checked }
}

export function getHostedChannel(channelId: string, db: Db = getDb()): ChannelManifest | undefined {
  const row = db
    .select()
    .from(shareChannelManifests)
    .where(eq(shareChannelManifests.channelId, channelId))
    .get()
  return row ? parseManifest(row.manifestJson) : undefined
}

/** List hosted channels, newest activity first. */
export function listHostedChannels(db: Db = getDb()): {
  channelId: string
  title: string
  type: string
  currentVersion: number
  updatedAt: string
  /** Set once the publisher closed it; the link is dead from then on. */
  closedAt: string | null
}[] {
  return db
    .select()
    .from(shareChannelManifests)
    .orderBy(desc(shareChannelManifests.updatedAt))
    .all()
    .map((r) => {
      const m = parseManifest(r.manifestJson)
      return {
        channelId: m.channelId,
        title: m.title,
        type: m.type,
        currentVersion: m.currentVersion,
        updatedAt: r.updatedAt,
        closedAt: r.closedAt ?? m.closedAt ?? null,
      }
    })
}

/** Publish the next version of a hosted channel. */
export function publishHostedChannelVersion(
  input: {
    channelId: string
    items: { id: string; content: Record<string, unknown> }[]
    changelog: string
    now?: string
    /** The publisher's one-line update note (UPN-001), already prepared by the caller. */
    note?: string | null
    /** Change who can subscribe, with the version (VTB-430). Omit to keep it. */
    visibility?: ChannelManifest['visibility']
  },
  db: Db = getDb(),
): { ok: boolean; error?: string; manifest?: ChannelManifest } {
  return withTransaction((tx) => {
    const row = tx
      .select()
      .from(shareChannelManifests)
      .where(eq(shareChannelManifests.channelId, input.channelId))
      .get()
    if (!row) return { ok: false, error: `channel '${input.channelId}' is not hosted here` }
    const manifest = parseManifest(row.manifestJson)
    // A closed channel takes no further versions: reopening would be a second
    // publication, and the link people hold is dead on purpose.
    if (isChannelClosed(manifest)) return { ok: false, error: 'channel is closed' }
    const updated = publishUpdate(
      manifest,
      input.items,
      input.changelog,
      input.now,
      input.note ?? null,
    )
    const next = input.visibility ? { ...updated, visibility: input.visibility } : updated
    tx.update(shareChannelManifests)
      .set({ manifestJson: JSON.stringify(next), updatedAt: new Date().toISOString() })
      .where(eq(shareChannelManifests.channelId, input.channelId))
      .run()
    return { ok: true, manifest: next }
  }, db)
}

export function unhostChannel(
  channelId: string,
  db: Db = getDb(),
): { ok: boolean; error?: string } {
  const res = db
    .delete(shareChannelManifests)
    .where(eq(shareChannelManifests.channelId, channelId))
    .run()
  return res.changes > 0 ? { ok: true } : { ok: false, error: 'channel not hosted here' }
}

/**
 * Close a hosted channel (spec 10.109). One-way and idempotent: the manifest
 * records when the publisher acted, the link stops working for new people, and
 * subscribers keep exactly what they have. No update flows afterwards.
 */
export function closeHostedChannel(
  channelId: string,
  now: string = new Date().toISOString(),
  db: Db = getDb(),
): { ok: boolean; error?: string; manifest?: ChannelManifest } {
  return withTransaction((tx) => {
    const row = tx
      .select()
      .from(shareChannelManifests)
      .where(eq(shareChannelManifests.channelId, channelId))
      .get()
    if (!row) return { ok: false, error: `channel '${channelId}' is not hosted here` }
    const manifest = parseManifest(row.manifestJson)
    const closed = closeChannel(manifest, row.closedAt ?? now)
    if (!isChannelClosed(manifest)) {
      tx.update(shareChannelManifests)
        .set({
          manifestJson: JSON.stringify(closed),
          closedAt: closed.closedAt ?? now,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(shareChannelManifests.channelId, channelId))
        .run()
    }
    return { ok: true, manifest: closed }
  }, db)
}

/** The close mark for one hosted channel, or null when it is still open. */
export function hostedChannelClosedAt(channelId: string, db: Db = getDb()): string | null {
  const row = db
    .select({ closedAt: shareChannelManifests.closedAt })
    .from(shareChannelManifests)
    .where(eq(shareChannelManifests.channelId, channelId))
    .get()
  return row?.closedAt ?? null
}

/** Remember which library deck a hosted channel was published from. */
export function setHostedChannelSourceDeck(
  channelId: string,
  deckId: number,
  db: Db = getDb(),
): { ok: boolean } {
  const res = db
    .update(shareChannelManifests)
    .set({ sourceDeckId: deckId })
    .where(eq(shareChannelManifests.channelId, channelId))
    .run()
  return { ok: res.changes > 0 }
}

/** The channels published from one deck, open or already closed. */
export function hostedChannelsForDeck(
  deckId: number,
  db: Db = getDb(),
): { channelId: string; title: string; closedAt: string | null }[] {
  return db
    .select()
    .from(shareChannelManifests)
    .where(eq(shareChannelManifests.sourceDeckId, deckId))
    .all()
    .map((r) => {
      const m = parseManifest(r.manifestJson)
      return { channelId: r.channelId, title: m.title, closedAt: r.closedAt ?? m.closedAt ?? null }
    })
}

/**
 * Close every channel published from a deck (spec 10.109 rule 6). Called from
 * the deck delete path, in the same act, so a channel cannot outlive its deck
 * as a zombie link. Already-closed channels are left with their original
 * closedAt; the return is what was open and is now closed.
 */
export function closeHostedChannelsForDeck(
  deckId: number,
  now: string = new Date().toISOString(),
  db: Db = getDb(),
): { closed: string[] } {
  const open = hostedChannelsForDeck(deckId, db).filter((c) => c.closedAt === null)
  const closed: string[] = []
  for (const channel of open) {
    const res = closeHostedChannel(channel.channelId, now, db)
    if (res.ok) closed.push(channel.channelId)
  }
  return { closed }
}
