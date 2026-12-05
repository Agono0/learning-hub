/**
 * Shared Material Channels — host-side sync helper.
 *
 * One channel sync over HTTP, shared by the headless server routes, the MCP
 * tools and the CLI so all three hosts behave identically: fetch the manifest
 * from the channel's recorded host, refresh the dashboard view fields, then
 * run the learner-state-preserving merge through the core SyncCoordinator.
 * Fetch is injected so runtimes without a global fetch can supply their own.
 */
import {
  HttpChannelTransport,
  InMemoryChannelTransport,
  SyncCoordinator,
  TransportError,
  type HttpChannelTransportOptions,
  type SyncRecord,
} from '@learning-hub/core/share-channels/transport'
import { isSubscriptionEnded } from '@learning-hub/core/share-channels/unsubscribe'
import { type ChannelManifest } from '@learning-hub/core/share-channels/engine'

import type { FetchLike } from './cloud-sync'
import type { DbChannelSyncStore } from './repos/share-channels'
import { ensureSubscriberId } from './repos/share-channel-audience'
import { markSubscriptionClosed, refreshSubscriptionManifestView } from './repos/share-channels'

export type { FetchLike }

/**
 * Transport options a host may pass. Default is none: https only, no loopback.
 * The only supported opt-in is loopback for local dev and tests; a caller must
 * derive it from an explicit local setting, never from request input.
 */
export type SyncTransportOptions = Pick<HttpChannelTransportOptions, 'allowHttpLoopback'>

function failureRecord(
  store: DbChannelSyncStore,
  channelId: string,
  at: string,
  errorCode: SyncRecord['errorCode'],
  errorMessage: string,
): SyncRecord {
  const version = store.getSubscription(channelId)?.localVersion ?? 0
  const record: SyncRecord = {
    channelId,
    at,
    fromVersion: version,
    toVersion: version,
    outcome: 'failed',
    errorCode,
    errorMessage,
  }
  store.appendSyncRecord(record)
  return record
}

/**
 * Sync one subscription against its host. Returns the SyncRecord written to
 * the sync log (every path records, success or failure).
 */
export async function syncSubscriptionOverHttp(
  store: DbChannelSyncStore,
  channelId: string,
  hostBaseUrl: string | null,
  fetchFn: FetchLike,
  transportOptions: SyncTransportOptions = {},
  inviteToken: string | null = null,
): Promise<SyncRecord> {
  const at = new Date().toISOString()
  // The single place a subscription is known to be over (spec 10.70 USB-001 rule 3): an unsubscribe
  // that keeps polling is a subscription with worse UX, so nothing is fetched for an ended one. Both
  // the sync path and sync-all come through here, which is why there is one predicate and not two
  // that agree today.
  const subscription = store.getSubscription(channelId)
  if (isSubscriptionEnded(subscription)) {
    const record: SyncRecord = {
      channelId,
      at,
      fromVersion: subscription?.localVersion ?? 0,
      toVersion: subscription?.localVersion ?? 0,
      outcome: 'ended',
      errorMessage: 'you are not following this deck',
    }
    store.appendSyncRecord(record)
    return record
  }
  if (!hostBaseUrl) {
    return failureRecord(
      store,
      channelId,
      at,
      'network',
      'no host recorded for this channel; pass hostBaseUrl when subscribing or syncing',
    )
  }
  const http = new HttpChannelTransport({
    baseUrl: hostBaseUrl,
    fetchFn,
    allowHttpLoopback: transportOptions.allowHttpLoopback === true,
  })
  let manifest: ChannelManifest | null
  try {
    // Present this copy's opaque id so the host can count reach without
    // learning who anyone is (spec 10.109 WDN-002).
    const subscriberId = ensureSubscriberId(channelId)
    manifest = await http.fetchManifest(channelId, {
      ...(inviteToken ? { inviteToken } : {}),
      ...(subscriberId ? { subscriberId } : {}),
    })
  } catch (err) {
    const code = err instanceof TransportError ? err.code : 'network'
    if (code === 'closed') {
      // The publisher took the channel down. Keep the learner's copy exactly as
      // it is and record the mark, so the deck list can say so instead of
      // looking like a sync that silently stopped working.
      markSubscriptionClosed(channelId, at)
    }
    return failureRecord(
      store,
      channelId,
      at,
      code,
      code === 'closed'
        ? 'the publisher ended this share'
        : err instanceof Error
          ? err.message
          : String(err),
    )
  }
  if (manifest === null) {
    const version = store.getSubscription(channelId)?.localVersion ?? 0
    const record: SyncRecord = {
      channelId,
      at,
      fromVersion: version,
      toVersion: version,
      outcome: 'already-current',
    }
    store.appendSyncRecord(record)
    return record
  }
  // Keep the dashboard view honest even when the merge that follows fails.
  refreshSubscriptionManifestView({
    channelId,
    title: manifest.title,
    authorHandle: manifest.authorHandle,
    contentType: manifest.type,
    visibility: manifest.visibility,
    seenVersion: manifest.currentVersion,
  })
  const coordinator = new SyncCoordinator({
    transport: new InMemoryChannelTransport([manifest]),
    store,
  })
  return coordinator.syncChannel(channelId)
}

/** Sync every hosted subscription; local-only ones record a skipped failure. */
export async function syncAllSubscriptions(
  store: DbChannelSyncStore,
  rows: { channelId: string; hostBaseUrl: string | null; inviteToken?: string | null }[],
  fetchFn: FetchLike,
  transportOptions: SyncTransportOptions = {},
): Promise<{
  at: string
  checked: number
  updated: number
  alreadyCurrent: number
  failed: number
  ended: number
  records: SyncRecord[]
}> {
  const records: SyncRecord[] = []
  for (const row of rows) {
    records.push(
      await syncSubscriptionOverHttp(
        store,
        row.channelId,
        row.hostBaseUrl,
        fetchFn,
        transportOptions,
        row.inviteToken ?? null,
      ),
    )
  }
  return {
    at: new Date().toISOString(),
    checked: records.length,
    updated: records.filter((r) => r.outcome === 'updated').length,
    alreadyCurrent: records.filter((r) => r.outcome === 'already-current').length,
    failed: records.filter((r) => r.outcome === 'failed').length,
    ended: records.filter((r) => r.outcome === 'ended').length,
    records,
  }
}
