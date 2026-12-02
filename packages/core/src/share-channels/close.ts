/**
 * @file close.ts
 * @description Taking a published channel down (spec 10.109, WDN-001).
 *
 * Closing is the publisher's exit. The link stops working for new people, the
 * people already subscribed keep exactly what they have, and no further update
 * flows. A takedown that reached into a learner's deck would be a recall, and
 * this product does not do recalls — so closing changes the channel's state and
 * nothing else.
 *
 * Closing is one-way: a closed channel stays closed, and publishing again means
 * a new channel with a new link. That is the share-link rotation discipline
 * applied to the whole channel, and it is why the confirm says so plainly.
 *
 * Pure: persistence lives in packages/db.
 */
import type { ChannelManifest } from './engine'

/** The honest answer a dead link gets: what happened, and none of the content. */
export const CLOSED_CHANNEL_MESSAGE = 'This deck is no longer shared.'

/** Has this channel been taken down? */
export function isChannelClosed(
  manifest: Pick<ChannelManifest, 'closedAt'> | null | undefined,
): boolean {
  return typeof manifest?.closedAt === 'string' && manifest.closedAt !== ''
}

/**
 * Close a channel. Idempotent: closing a closed channel keeps its original
 * `closedAt`, so a retried request cannot rewrite when the publisher acted.
 */
export function closeChannel(
  manifest: ChannelManifest,
  now: string = new Date().toISOString(),
): ChannelManifest {
  if (isChannelClosed(manifest)) return manifest
  return { ...manifest, closedAt: now }
}

/**
 * What the confirm must state before the publisher acts, in the order the
 * consequences land: the link dies for new people, the people who already
 * subscribed keep their copies, and this cannot be undone by reopening — only
 * by publishing a new channel.
 *
 * Structured rather than prose: the words are the reader's, from the lane
 * catalog, and every host renders the same three facts.
 */
export interface TakedownConfirm {
  title: string
  /** New subscriptions stop; the link is dead. */
  linkCloses: true
  /** Current subscribers keep what they have; nothing is recalled. */
  copiesStay: true
  /** A closed channel stays closed. */
  oneWay: true
  closedAt: string
}

export function takedownConfirm(
  manifest: ChannelManifest,
  now: string = new Date().toISOString(),
): TakedownConfirm {
  return {
    title: manifest.title,
    linkCloses: true,
    copiesStay: true,
    oneWay: true,
    closedAt: now,
  }
}
