/** Split from schema.ts — // ─── Shared Material Channels (lh-share/v2) ───────────────────────────────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'

// ─── Shared Material Channels (lh-share/v2) ─────────────────────────────────
// Local persistence for channel subscriptions: what the learner subscribed
// to, the merge state of every mirrored item, and one append-only record per
// sync attempt. Learner state lives ONLY in share_channel_items.learner_state
// and is never written by an incoming channel update (see core share-channels
// engine merge rules).

export const shareChannelManifests = table('share_channel_manifests', {
  channelId: text('channel_id').primaryKey(),
  /** JSON-encoded ChannelManifest (validated on read). */
  manifestJson: text('manifest_json').notNull(),
  /** 1 = written before publisher update notes existed, 2 = may carry them (spec 10.112). */
  manifestVersion: integer('manifest_version').notNull().default(1),
  hostedAt: text('hosted_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  /**
   * When the publisher closed the channel (spec 10.109). Kept beside the
   * manifest JSON so a listing can say "closed" without parsing every manifest.
   */
  closedAt: text('closed_at'),
  /**
   * The library deck this channel was published from, when it was published
   * from one (spec 10.109 rule 6). Deleting that deck closes its channels
   * first, so no channel outlives its deck as a zombie.
   */
  sourceDeckId: integer('source_deck_id'),
})

/**
 * Reports on a shared card (spec 10.108 RCE-001). Keyed by the upstream card's `source_key`, so a
 * report is about the publisher's card and never about the subscriber's copy. `reporter_user_id` is
 * kept for per-subscriber rate limiting and is hashed away in the publisher's queue.
 */
export const cardReports = table(
  'card_reports',
  {
    id: text('id').primaryKey(),
    channelId: text('channel_id').notNull(),
    sourceKey: text('source_key').notNull(),
    reporterUserId: text('reporter_user_id').notNull(),
    kind: text('kind').notNull(),
    note: text('note'),
    state: text('state').notNull().default('open'),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
  },
  (t) => [
    index('card_reports_channel_state_idx').on(t.channelId, t.state),
    index('card_reports_source_idx').on(t.channelId, t.sourceKey),
  ],
)

/** One person's digest settings (spec 09 COL-039 rule 1); migration 477 creates the table. */
export const digestSettings = table('digest_settings', {
  userId: text('user_id').primaryKey(),
  /** hourly, daily, or null when this person gets no digest. */
  frequency: text('frequency'),
  /** The local hour a daily digest lands on. */
  localHour: integer('local_hour').notNull().default(8),
  emailEnabled: integer('email_enabled').notNull().default(0),
  /** Minutes from midnight, the quiet window a digest may not land in. */
  quietStart: integer('quiet_start'),
  quietEnd: integer('quiet_end'),
  updatedAt: integer('updated_at').notNull(),
})
export type DigestSettingsRow = typeof digestSettings.$inferSelect

export const shareChannelSubscriptions = table('share_channel_subscriptions', {
  channelId: text('channel_id').primaryKey(),
  localVersion: integer('local_version').notNull().default(0),
  subscribedAt: text('subscribed_at').notNull(),
  lastSyncAt: text('last_sync_at'),
  // Denormalized display fields from the manifest, refreshed on each sync so
  // the dashboard can render without fetching the manifest.
  title: text('title').notNull().default(''),
  authorHandle: text('author_handle').notNull().default(''),
  contentType: text('content_type').notNull().default('deck'), // 'deck' | 'course'
  visibility: text('visibility').notNull().default('link'), // 'link' | 'invite'
  /** Manifest's currentVersion as last seen; > localVersion means updates wait. */
  seenVersion: integer('seen_version').notNull().default(0),
  /** Where this channel is hosted; null means local-only (no remote sync). */
  hostBaseUrl: text('host_base_url'),
  /**
   * Bearer invite token for invite-only channels, presented on every sync.
   * Kept separate from the hashed host-side invite rows: this side must send
   * the token, the host only ever stores its hash.
   */
  inviteToken: text('invite_token'),
  /**
   * This subscription's opaque install id (spec 10.109 WDN-002). Sent to the
   * host on every fetch so it can count reach; it identifies a copy, not a
   * person, and the host never sees a handle alongside it.
   */
  subscriberId: text('subscriber_id'),
  /**
   * Set when a sync found the channel closed. The subscriber's copy stays
   * exactly as it is; this only drives the "the publisher ended this share"
   * mark, because a deck that silently stops updating reads as broken sync.
   */
  closedAt: text('closed_at'),
  /**
   * Set when the learner unsubscribed (spec 10.70 USB-001 rule 4). The row stays, with when it ended
   * and what they chose for the cards, because a hard delete would make "did I ever follow that
   * deck" unanswerable.
   */
  endedAt: text('ended_at'),
  /** 'keep' (frozen local copy) or 'remove' (the imported cards were deleted, with undo). */
  endOutcome: text('end_outcome').$type<'keep' | 'remove'>(),
  /**
   * JSON rows of the cards "remove" took, kept only for the undo window (30 seconds). Null once the
   * window closes or the removal is undone; never read after that.
   */
  removedCards: text('removed_cards'),
})

export const shareChannelItems = table(
  'share_channel_items',
  {
    channelId: text('channel_id').notNull(),
    /** Channel item id for mirrored items, or `local:<uuid>` for learner-created. */
    itemKey: text('item_key').notNull(),
    /** Channel content as last synced (the merge base); null for learner-created. */
    channelContent: text('channel_content', { mode: 'json' }).$type<Record<
      string,
      unknown
    > | null>(),
    channelRevision: integer('channel_revision'),
    /** Learner's current content; may diverge from channelContent. */
    localContent: text('local_content', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    /** Learner-owned state (notes, scheduling, progress) — sacred on updates. */
    learnerState: text('learner_state', { mode: 'json' })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
  },
  (t) => [primaryKey({ columns: [t.channelId, t.itemKey] })],
)

export const shareChannelSyncRecords = table(
  'share_channel_sync_records',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    channelId: text('channel_id').notNull(),
    at: text('at').notNull(),
    fromVersion: integer('from_version').notNull(),
    toVersion: integer('to_version').notNull(),
    outcome: text('outcome').notNull(), // 'updated' | 'already-current' | 'failed'
    merge: text('merge', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    appliedVersions: text('applied_versions', { mode: 'json' }).$type<number[] | null>(),
    errorCode: text('error_code'),
    errorMessage: text('error_message'),
  },
  (t) => [index('share_channel_sync_records_channel_at_idx').on(t.channelId, t.at)],
)

/**
 * Host-side invite allowlist for invite-only channels. Only SHA-256 hashes of
 * issued tokens are stored, so a leak of this table does not yield working
 * invite links. Revoking one invite stamps `revokedAt`; the creator's secret
 * is never stored here.
 */
export const shareChannelInvites = table(
  'share_channel_invites',
  {
    channelId: text('channel_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    /** Creator-facing label, e.g. "study group A". Never a person's name. */
    label: text('label').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    revokedAt: text('revoked_at'),
  },
  (t) => [
    primaryKey({ columns: [t.channelId, t.tokenHash] }),
    index('share_channel_invites_channel_idx').on(t.channelId),
  ],
)

/** Portable channel collections (lh-share-collection/v1). */
export const channelCollections = table('channel_collections', {
  id: text('id').primaryKey(),
  /** JSON-encoded ChannelCollection (validated on read). */
  collectionJson: text('collection_json').notNull(),
  title: text('title').notNull(),
  ownerHandle: text('owner_handle').notNull(),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Subscription pull requests against locally hosted channels (lh-share/v2). */
export const channelProposals = table(
  'channel_proposals',
  {
    id: text('id').primaryKey(),
    channelId: text('channel_id').notNull(),
    authorHandle: text('author_handle').notNull(),
    title: text('title').notNull(),
    note: text('note').notNull().default(''),
    baseVersion: integer('base_version').notNull(),
    /** JSON-encoded ProposalOperation[]. */
    operationsJson: text('operations_json').notNull(),
    status: text('status').notNull().default('open'),
    acceptedVersion: integer('accepted_version'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    decidedAt: text('decided_at'),
  },
  (t) => [index('channel_proposals_channel_idx').on(t.channelId, t.status)],
)
