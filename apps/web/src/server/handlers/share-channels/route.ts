/**
 * /api/share-channels — runtime-neutral handler (Request → Response).
 *
 * Runs on Node (via the app/api shim) AND inside the native apps' webview
 * worker (via the hub registry). So: no static node:* imports (lint-enforced),
 * validate every body with zod via readJson, keep logic in @learning-hub/core.
 *
 * The channel engine is pure; persistence of hosted manifests, subscriptions
 * and local copies lives in SQLite through @learning-hub/db. This handler
 * exposes the engine steps, the subscriber steps and the host invite roster
 * over HTTP.
 */
import { safeMessage } from '../errors'
import { z } from 'zod'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireOwnerHandle, requirePrincipal } from '@/lib/auth'
import { outboundFetch } from '@/server/bounded-fetch'
import { allowManifestFetch, clientAddress, clientKey } from '@/server/public-limits'
import { requireDeckInWorkspace } from '@/server/deck-scope'
import {
  fileCardReport,
  listCardReports,
  publisherQueueForChannel,
  dismissCardReport,
} from '@learning-hub/db/repos/card-reports'
import {
  hostedChannelAnalytics,
  subscriptionSyncStats,
} from '@learning-hub/db/repos/share-channel-analytics'
import { hostedChannelAudience } from '@learning-hub/db/repos/share-channel-audience'
import {
  saveCollection,
  getCollection,
  listCollections,
  deleteCollection,
} from '@learning-hub/db/repos/share-channel-collections'
import {
  getHostedChannel,
  hostChannel,
  listHostedChannels,
  publishHostedChannelVersion,
  setHostedChannelManifest,
  unhostChannel,
  closeHostedChannel,
  setHostedChannelSourceDeck,
} from '@learning-hub/db/repos/share-channel-host'
import { importChannelDeck, importChannelCourse } from '@learning-hub/db/repos/share-channel-import'
import {
  registerChannelInvite,
  listChannelInvites,
  revokeChannelInvite,
  revokeAllChannelInvites,
} from '@learning-hub/db/repos/share-channel-invites'
import {
  createChannelProposal,
  decideChannelProposal,
  listChannelProposals,
} from '@learning-hub/db/repos/share-channel-proposals'
import {
  publishDeckAsChannel,
  publishCourseAsChannel,
  publishDeckUpdateFromLibrary,
} from '@learning-hub/db/repos/share-channel-publish'
import {
  unsubscribeFacts,
  endChannelSubscription,
  restoreRemovedCards,
  clearSubscriptionEnd,
} from '@learning-hub/db/repos/share-channel-unsubscribe'
import {
  DbChannelSyncStore,
  listChannelSubscriptions,
  listSubscriptionSyncTargets,
  listSyncRecords,
  refreshSubscriptionManifestView,
  setSubscriptionHost,
  setSubscriptionInviteToken,
} from '@learning-hub/db/repos/share-channels'
import { syncSubscriptionOverHttp, syncAllSubscriptions } from '@learning-hub/db/share-channel-sync'
import type { FetchLike } from '@learning-hub/db/share-channel-sync'
import {
  UNSUBSCRIBE_UNDO_SECONDS,
  endedStateLine,
  isSubscriptionEnded,
  undoWords,
  unsubscribeConfirm,
  ChannelCollectionSchema,
  ProposalOperationSchema,
  applyAllPendingVersions,
  applyChannelUpdate,
  canSubscribe,
  diffVersions,
  issueInviteToken,
  migrateV1Envelope,
  ChannelItemSchema,
  ChannelManifestSchema,
  CLOSED_CHANNEL_MESSAGE,
  ChannelContentTypeSchema,
  ChannelVisibilitySchema,
  createChannel,
  hasPendingUpdate,
  LocalItemSchema,
  publishUpdate,
  subscribeToChannel,
  verifyManifest,
  HttpChannelTransport,
  TransportError,
  pendingVersions,
  shareLoopbackDevGate,
} from '@learning-hub/core/share-channels'
import { prepareUpdateNote } from '@learning-hub/core/share-channels/update-note'
import { subscriberView } from '@learning-hub/core/share/card-reports'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * The db sync helpers take the DOM fetch shape (`string | URL | Request`);
 * outboundFetch takes `string | URL`. Same pinned fetch either way.
 */
const dbSyncFetch: FetchLike = (input, init) =>
  outboundFetch(input instanceof Request ? input.url : input, init)

/**
 * Loopback http for channel hosts is for local dev and tests only: the
 * operator's own environment sets it, a request body cannot, and it is never
 * on in production. Mirrors the headless server's gate; the pinned fetch
 * re-checks it before connecting.
 */
/**
 * How many outbound manifest fetches this process will hold at once, and the seams tests use to see
 * it. A join page names the host, so a caller can point many requests at a slow host; this cap and
 * the rate limit in `public-limits` are what stop one visitor spending the install's sockets. The
 * transport still applies its own timeout and body cap to each request it does start.
 */
export const MAX_CONCURRENT_MANIFEST_FETCHES = 4
let manifestFetchesInFlight = 0

/** Take a slot, or null when the cap is reached. The caller must call the returned release. */
export function tryAcquireManifestFetchSlot(): (() => void) | null {
  if (manifestFetchesInFlight >= MAX_CONCURRENT_MANIFEST_FETCHES) return null
  manifestFetchesInFlight += 1
  let released = false
  return () => {
    if (released) return
    released = true
    manifestFetchesInFlight -= 1
  }
}

/** Test seam: how many slots are held right now. */
export function manifestFetchSlotsInUse(): number {
  return manifestFetchesInFlight
}

function loopbackAllowed(): boolean {
  if (typeof process === 'undefined' || process.env === undefined) return false
  return shareLoopbackDevGate(process.env)
}

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    channelId: z.string().min(1),
    type: ChannelContentTypeSchema,
    title: z.string().min(1).max(200),
    authorHandle: z.string().min(1).max(50),
    visibility: ChannelVisibilitySchema,
    items: z
      .array(z.object({ id: z.string().min(1), content: z.record(z.string(), z.unknown()) }))
      .min(1),
    description: z.string().max(1000).optional(),
    changelog: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal('publish'),
    manifest: ChannelManifestSchema,
    items: z.array(z.object({ id: z.string().min(1), content: z.record(z.string(), z.unknown()) })),
    changelog: z.string().max(500),
    /** The publisher's one-line note for this version (UPN-001), prepared and refused below. */
    note: z.string().max(140).optional(),
  }),
  z.object({
    action: z.literal('apply'),
    localItems: z.array(LocalItemSchema),
    version: z.object({
      version: z.number().int().positive(),
      publishedAt: z.string(),
      changelog: z.string().max(500).default(''),
      checksum: z.string().min(4),
      items: z.array(ChannelItemSchema),
    }),
  }),
  z.object({
    action: z.literal('diff'),
    manifest: ChannelManifestSchema,
    fromVersion: z.number().int().positive(),
    toVersion: z.number().int().positive(),
  }),
  z.object({
    action: z.literal('apply-all'),
    localItems: z.array(LocalItemSchema),
    localVersion: z.number().int().nonnegative(),
    channelId: z.string().min(1),
    manifest: ChannelManifestSchema,
  }),
  z.object({
    action: z.literal('migrate-v1'),
    envelope: z.object({
      // V1 envelopes predate template channels.
      type: z.enum(['deck', 'course']),
      metadata: z.object({
        title: z.string().min(1),
        author: z.string().optional(),
        description: z.string().optional(),
      }),
      data: z.record(z.string(), z.unknown()),
    }),
    channelId: z.string().min(1),
    authorHandle: z.string().min(1).max(50),
    visibility: ChannelVisibilitySchema,
  }),
  z.object({
    action: z.literal('invite'),
    channelId: z.string().min(1),
    inviteSecret: z.string().min(8),
  }),
  z.object({
    action: z.literal('check-access'),
    manifest: ChannelManifestSchema,
    inviteToken: z.string().optional(),
  }),
  z.object({
    action: z.literal('verify'),
    manifest: ChannelManifestSchema,
  }),
  z.object({
    action: z.literal('status'),
    channelId: z.string().min(1),
    localVersion: z.number().int().nonnegative(),
    manifest: ChannelManifestSchema,
  }),
  z.object({
    action: z.literal('fetch-manifest'),
    hostBaseUrl: z.string().url(),
    channelId: z.string().min(1),
    inviteToken: z.string().min(1).optional(),
    ifNoneMatch: z.string().min(4).optional(),
  }),
  z.object({
    action: z.literal('sync-plan'),
    channelId: z.string().min(1),
    localVersion: z.number().int().nonnegative(),
    /** Omit to preview against the subscription's stored items. */
    localItems: z.array(LocalItemSchema).optional(),
    manifest: ChannelManifestSchema,
  }),
  /* Local hosting + subscription pull requests (SQLite-backed). */
  z.object({ action: z.literal('host'), manifest: ChannelManifestSchema }),
  z.object({ action: z.literal('host-list') }),
  z.object({ action: z.literal('host-get'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('host-publish'),
    channelId: z.string().min(1),
    items: z
      .array(z.object({ id: z.string().min(1), content: z.record(z.string(), z.unknown()) }))
      .min(1),
    changelog: z.string().max(500),
    /** Change who can subscribe with this version. Widening to link needs `linkConfirmed`. */
    visibility: ChannelVisibilitySchema.optional(),
    linkConfirmed: z.boolean().optional(),
  }),
  z.object({ action: z.literal('host-unhost'), channelId: z.string().min(1) }),
  z.object({ action: z.literal('host-close'), channelId: z.string().min(1) }),
  z.object({ action: z.literal('host-close-preview'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('proposal-create'),
    channelId: z.string().min(1),
    authorHandle: z.string().min(1).max(50),
    title: z.string().min(1).max(200),
    note: z.string().max(2000).optional(),
    operations: z.array(ProposalOperationSchema).min(1).max(500),
  }),
  z.object({
    action: z.literal('proposal-list'),
    channelId: z.string().min(1),
    status: z.enum(['open', 'accepted', 'declined']).optional(),
  }),
  z.object({ action: z.literal('collection-save'), collection: ChannelCollectionSchema }),
  z.object({ action: z.literal('collection-list') }),
  z.object({ action: z.literal('collection-get'), id: z.string().min(1) }),
  z.object({ action: z.literal('collection-delete'), id: z.string().min(1) }),
  z.object({ action: z.literal('host-analytics'), channelId: z.string().min(1) }),
  z.object({ action: z.literal('sync-stats'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('proposal-decide'),
    proposalId: z.string().min(1),
    decision: z.enum(['accept', 'decline']),
  }),
  /* Subscriber-side state on SQLite, mirroring apps/server. */
  z.object({
    action: z.literal('subscribe'),
    manifest: ChannelManifestSchema,
    inviteToken: z.string().min(1).optional(),
    hostBaseUrl: z.string().url().optional(),
  }),
  /** The two outcomes are the whole point of the confirm (USB-001 rule 1), so neither is a default. */
  z.object({
    action: z.literal('unsubscribe'),
    channelId: z.string().min(1),
    outcome: z.enum(['keep', 'remove']),
  }),
  z.object({ action: z.literal('unsubscribe-facts'), channelId: z.string().min(1) }),
  z.object({ action: z.literal('unsubscribe-undo'), channelId: z.string().min(1) }),
  z.object({ action: z.literal('subscriptions') }),
  z.object({
    action: z.literal('sync'),
    channelId: z.string().min(1),
    /** Overrides the recorded host for this sync (does not persist). */
    hostBaseUrl: z.string().url().optional(),
  }),
  z.object({ action: z.literal('sync-all') }),
  /** Manual, offline update path: merge a pasted manifest into the DB copy. */
  z.object({ action: z.literal('apply-manifest'), manifest: ChannelManifestSchema }),
  z.object({
    action: z.literal('sync-records'),
    channelId: z.string().min(1),
    limit: z.number().int().positive().max(100).optional(),
  }),
  z.object({ action: z.literal('import'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('publish-from-library'),
    channelId: z.string().min(1),
    authorHandle: z.string().min(1).max(50),
    visibility: ChannelVisibilitySchema,
    deckId: z.number().int().positive().optional(),
    courseId: z.number().int().positive().optional(),
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(1000).optional(),
    changelog: z.string().max(500).optional(),
    /** The publisher's one-line note for this version (UPN-001), prepared and refused below. */
    note: z.string().max(140).optional(),
    /** When set, publish the next version of this existing manifest. */
    manifest: ChannelManifestSchema.optional(),
  }),
  /* Host-side invite allowlist. Hashes only, never the token. */
  z.object({
    action: z.literal('invite-register'),
    channelId: z.string().min(1),
    token: z.string().min(1),
    label: z.string().max(80).optional(),
  }),
  z.object({ action: z.literal('invite-list'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('invite-revoke'),
    channelId: z.string().min(1),
    tokenHash: z.string().min(8),
  }),
  z.object({ action: z.literal('invite-revoke-all'), channelId: z.string().min(1) }),
  /* Card reports (spec 10.108 RCE-001, RCE-002). The reporter is the authenticated principal,
     never a body field, and the publisher's queue carries no reporter identity. */
  z.object({
    action: z.literal('report-file'),
    channelId: z.string().min(1),
    sourceKey: z.string().min(1),
    kind: z.enum(['typo', 'wrongAnswer', 'unclear', 'other']),
    note: z.string().max(280).optional(),
  }),
  z.object({ action: z.literal('report-mine'), channelId: z.string().min(1) }),
  z.object({
    action: z.literal('report-queue'),
    channelId: z.string().min(1),
    // One page of open reports, with the channel's real total beside it.
    limit: z.number().int().min(1).max(200).optional(),
    offset: z.number().int().min(0).max(5000).optional(),
  }),
  z.object({ action: z.literal('report-dismiss'), reportId: z.string().min(1) }),
])

/** The honest refusal for a note that cannot be published, in the publisher's own terms. */
function noteErrorLine(error: 'too-long' | 'has-link'): string {
  return error === 'has-link'
    ? 'the note may not carry a link - write it in your own words'
    : 'the note is longer than 140 characters'
}

/**
 * What a member's session may do here, and nothing else.
 *
 * The join flow, in order: ask whether a link opens a channel, read its manifest, subscribe to it,
 * and import the deck it carries (`JoinFlow.tsx:69`, `:89`, `:113`, `:140`). A gate that admits
 * only the first two moves the wall to the subscribe button, after the reader has already chosen.
 *
 * `unsubscribe` and `sync` are the two things a subscriber does afterwards: end a subscription they
 * regret (`ShareChannelsPanel.tsx:174`), and pull the channel they joined into their own workspace
 * (`AppShell.tsx:137`, `ShareChannelsPanel.tsx:98`). A member who can join but cannot leave is
 * stuck by design, and a member who cannot sync receives nothing.
 *
 * `sync-all`, `sync-plan` and `sync-records` are the same subscriber-side work in the plural
 * (`ChannelUpdatesBanner.tsx:81`, `UpdatesPanel.tsx:83`, `ShareChannelsPanel.tsx:119`): if a member
 * can receive a channel at all, their updates panel has to be able to receive it in bulk, or the
 * panel refuses every bulk action for exactly the people the feature exists for.
 *
 * Deliberately still owner-only, and a known gap rather than an oversight: `subscriptions`
 * (`ShareChannelsPanel.tsx:51`, `ChannelUpdatesBanner.tsx:28`, `UpdatesPanel.tsx:56`) and
 * `unsubscribe-undo`. `report-file` is owner-only twice over: it also calls `requirePrincipal(req)`
 * inside its own case, so a member cannot report a channel they receive. That one is an
 * abuse-workflow decision, not a permissions oversight, and it stays visible here rather than being
 * quietly widened.
 */
const MEMBER_ACTIONS: ReadonlySet<string> = new Set([
  'check-access',
  'fetch-manifest',
  'subscribe',
  'unsubscribe',
  'sync',
  'sync-all',
  'sync-plan',
  'sync-records',
  'import',
])

/** POST /api/share-channels { action, ... } — run one channel engine step. */
export const POST = withRoute(async (req: Request) => {
  // Identity first, so an anonymous request is refused before its body is parsed. The member seat is
  // then granted only to the join-side actions, and refused in the same words the guard used, so a
  // member reaching a host action still reads `not_owner` and not a new kind of failure.
  // A key is bounded to the read scope here; the host actions below stay owner-only through
  // `requireOwnerHandle`, which a key never passes.
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  const body = await readJson(req, postSchema)
  // The refusal is the guard's own, not a second copy of its words: `requireOwnerHandle` answers a
  // member with the same 403 `not_owner` body `requirePrincipal` used to answer with, so a client
  // that already reads that code keeps reading it.
  if (!MEMBER_ACTIONS.has(body.action)) requireOwnerHandle(principal)
  switch (body.action) {
    case 'create':
      return Response.json({ manifest: createChannel(body) })
    case 'publish': {
      const note = prepareUpdateNote(body.note ?? null)
      if (!note.ok) {
        return Response.json({ ok: false, error: noteErrorLine(note.error) }, { status: 400 })
      }
      return Response.json({
        manifest: publishUpdate(body.manifest, body.items, body.changelog, undefined, note.note),
      })
    }
    case 'apply':
      return Response.json(applyChannelUpdate(body.localItems, body.version))
    case 'verify':
      return Response.json(verifyManifest(body.manifest))
    case 'diff': {
      const from = body.manifest.versions.find((v) => v.version === body.fromVersion)
      const to = body.manifest.versions.find((v) => v.version === body.toVersion)
      if (!from || !to)
        return Response.json({ error: 'version not found in manifest' }, { status: 404 })
      return Response.json(diffVersions(from, to))
    }
    case 'apply-all': {
      const sub = { ...subscribeToChannel(body.channelId), localVersion: body.localVersion }
      return Response.json(applyAllPendingVersions(body.localItems, sub, body.manifest))
    }
    case 'migrate-v1':
      return Response.json({ manifest: migrateV1Envelope(body) })
    case 'invite':
      return Response.json({
        channelId: body.channelId,
        inviteToken: issueInviteToken(body.channelId, body.inviteSecret),
      })
    case 'check-access':
      return Response.json(canSubscribe(body.manifest, body.inviteToken))
    case 'status': {
      const sub = { ...subscribeToChannel(body.channelId), localVersion: body.localVersion }
      return Response.json({
        pending: hasPendingUpdate(sub, body.manifest),
        localVersion: body.localVersion,
        currentVersion: body.manifest.currentVersion,
      })
    }
    /**
     * The one route where a caller chooses a host the server will fetch. What bounds it, and what is
     * left open on purpose:
     *
     * - The host may be any public http(s) origin. A channel is hosted by another install on someone
     *   else's domain and the join link exists to reach a host we have never seen, so there is
     *   deliberately no host allowlist; one that defaults to empty would break cross-install sharing
     *   out of the box.
     * - Loopback, private, link-local and internal names, and URLs carrying credentials, are refused
     *   before a socket opens (`checkHostUrl`), the connection is pinned to the address that was
     *   checked, and every redirect hop is re-validated with cross-origin hops refused.
     * - The resource is bounded here and in the transport: a per-caller and install-wide rate limit,
     *   a cap on fetches in flight, a per-request timeout and a response body cap.
     * - The design that closes this rather than bounding it is to fetch the first manifest in the
     *   browser on the peer's own origin, and let the server talk only to hosts already in the
     *   subscription store. That changes the join flow, the transport and storage, and is
     *   deliberately not done here.
     */
    case 'fetch-manifest': {
      if (!allowManifestFetch(clientKey(clientAddress(req)), Date.now())) {
        throw new ApiError(
          429,
          'Too many channel fetches',
          undefined,
          'manifest_fetch_rate_limited',
        )
      }
      const release = tryAcquireManifestFetchSlot()
      if (!release) {
        throw new ApiError(
          503,
          'Too many channel fetches in flight',
          undefined,
          'manifest_fetch_busy',
        )
      }
      const transport = new HttpChannelTransport({
        baseUrl: body.hostBaseUrl,
        // Connect-time address pinning, like boundedFetchText; never the bare global fetch.
        fetchFn: outboundFetch,
        allowHttpLoopback: loopbackAllowed(),
      })
      try {
        const manifest = await transport.fetchManifest(body.channelId, {
          inviteToken: body.inviteToken,
          ifNoneMatch: body.ifNoneMatch,
        })
        return Response.json({ manifest })
      } catch (err) {
        if (err instanceof TransportError && err.code === 'closed') {
          // A closed channel answers honestly and without content. The join page
          // renders that as a page of its own, so it is a 200 to our own client
          // with an explicit flag, not an error the UI would show as a failure.
          return Response.json({ closed: true, manifest: null, message: CLOSED_CHANNEL_MESSAGE })
        }
        if (err instanceof TransportError) {
          const status =
            err.code === 'not-found'
              ? 404
              : err.code === 'unauthorized'
                ? 403
                : err.code === 'invalid-manifest' || err.code === 'checksum-mismatch'
                  ? 422
                  : 502
          return Response.json({ error: safeMessage(err), code: err.code }, { status })
        }
        return Response.json(
          { error: err instanceof Error ? err.message : String(err), code: 'network' },
          { status: 502 },
        )
      } finally {
        release()
      }
    }
    case 'sync-plan': {
      const sub = { ...subscribeToChannel(body.channelId), localVersion: body.localVersion }
      const pending = pendingVersions(sub, body.manifest)
      const byVersion = new Map(body.manifest.versions.map((v) => [v.version, v]))
      const steps = pending.map((v) => {
        const prev = byVersion.get(v.version - 1)
        return {
          version: v.version,
          publishedAt: v.publishedAt,
          changelog: v.changelog,
          ...(v.updateNote ? { note: v.updateNote } : {}),
          diff: prev
            ? diffVersions(prev, v)
            : {
                addedIds: v.items.map((i) => i.id),
                removedIds: [],
                changedIds: [],
                unchangedIds: [],
              },
        }
      })
      const localItems = body.localItems ?? new DbChannelSyncStore().getLocalItems(body.channelId)
      const preview = applyAllPendingVersions(localItems, sub, body.manifest)
      return Response.json({
        pending: pending.length > 0,
        pendingCount: pending.length,
        steps,
        preview: preview.result,
        conflictIds: preview.result.conflicts,
      })
    }
    case 'host':
      return Response.json(hostChannel(body.manifest))
    case 'host-list':
      return Response.json({ ok: true, channels: listHostedChannels() })
    case 'host-get': {
      const manifest = getHostedChannel(body.channelId)
      if (!manifest) {
        return Response.json({ ok: false, error: 'channel not hosted here' }, { status: 404 })
      }
      return Response.json({ ok: true, manifest })
    }
    case 'host-publish': {
      // Widening a channel to link access is the stronger action (VTB-430 rule 3): the server asks
      // for the second confirmation itself, so a client that skipped it cannot widen.
      const current = getHostedChannel(body.channelId)
      if (
        body.visibility === 'link' &&
        current &&
        current.visibility !== 'link' &&
        !body.linkConfirmed
      )
        return Response.json(
          { ok: false, error: 'link access needs a second confirmation' },
          { status: 409 },
        )
      return Response.json(
        publishHostedChannelVersion({
          channelId: body.channelId,
          items: body.items,
          changelog: body.changelog,
          ...(body.visibility ? { visibility: body.visibility } : {}),
        }),
      )
    }
    case 'host-unhost':
      return Response.json(unhostChannel(body.channelId))
    case 'host-close-preview':
      // The confirm's audience line: a live count, as a number only. The
      // publisher never learns who is subscribed, here or at the funeral.
      return Response.json({ ok: true, ...hostedChannelAudience(body.channelId) })
    case 'host-close': {
      // Closing is the publisher's exit (spec 10.109): the link dies, the
      // people already subscribed keep their copies, and no update flows.
      const result = closeHostedChannel(body.channelId)
      return Response.json(result, { status: result.ok ? 200 : 409 })
    }
    case 'proposal-create':
      return Response.json(
        createChannelProposal({
          channelId: body.channelId,
          authorHandle: body.authorHandle,
          title: body.title,
          operations: body.operations,
          ...(body.note !== undefined ? { note: body.note } : {}),
        }),
      )
    case 'proposal-list':
      return Response.json({
        ok: true,
        proposals: listChannelProposals(body.channelId, body.status),
      })
    case 'proposal-decide':
      return Response.json(decideChannelProposal(body.proposalId, body.decision))
    case 'host-analytics': {
      const result = hostedChannelAnalytics(body.channelId)
      return Response.json(result, { status: result.ok ? 200 : 404 })
    }
    case 'sync-stats':
      return Response.json({ ok: true, stats: subscriptionSyncStats(body.channelId) })
    case 'collection-save':
      return Response.json(saveCollection(body.collection))
    case 'collection-list':
      return Response.json({ ok: true, collections: listCollections() })
    case 'collection-get': {
      const collection = getCollection(body.id)
      if (!collection) {
        return Response.json({ ok: false, error: 'collection not found' }, { status: 404 })
      }
      return Response.json({ ok: true, collection })
    }
    case 'collection-delete': {
      const result = deleteCollection(body.id)
      return Response.json(result, { status: result.ok ? 200 : 404 })
    }

    /* Subscriber-side state, same steps and same tables as apps/server. */
    case 'subscribe': {
      const check = verifyManifest(body.manifest)
      if (!check.ok) {
        return Response.json(
          { ok: false, error: `checksum mismatch in versions: ${check.badVersions.join(', ')}` },
          { status: 400 },
        )
      }
      const access = canSubscribe(body.manifest, body.inviteToken)
      if (!access.allowed) {
        return Response.json({ ok: false, error: access.reason }, { status: 403 })
      }
      const store = new DbChannelSyncStore()
      const channelId = body.manifest.channelId
      const existing = store.getSubscription(channelId)
      if (existing && !isSubscriptionEnded(existing)) {
        return Response.json(
          { ok: false, error: 'already subscribed to this channel' },
          { status: 409 },
        )
      }
      // Following again after leaving is a fresh start (USB-003): the recorded end is cleared and the
      // row reused. Kept cards re-link by sourceKey on the next import; removed cards come back fresh.
      const returning = existing ? clearSubscriptionEnd(channelId) : false
      const fresh = subscribeToChannel(channelId)
      const seeded = applyAllPendingVersions([], fresh, body.manifest)
      store.saveLocalItems(channelId, seeded.items)
      store.saveSubscription({
        ...fresh,
        localVersion: seeded.result.newVersion,
        lastSyncAt: null,
      })
      refreshSubscriptionManifestView({
        channelId,
        title: body.manifest.title,
        authorHandle: body.manifest.authorHandle,
        contentType: body.manifest.type,
        visibility: body.manifest.visibility,
        seenVersion: body.manifest.currentVersion,
      })
      if (body.hostBaseUrl) setSubscriptionHost(channelId, body.hostBaseUrl)
      if (body.inviteToken) setSubscriptionInviteToken(channelId, body.inviteToken)
      return Response.json({
        ok: true,
        returning,
        subscription: store.getSubscription(channelId),
        itemCount: seeded.items.length,
        localVersion: seeded.result.newVersion,
      })
    }
    /* Leaving a shared deck (spec 10.70). Facts first, then the act with its named outcome, then
       the undo window. None of the three deletes the subscription row. */
    case 'unsubscribe-facts': {
      const facts = unsubscribeFacts(body.channelId)
      if (!facts) {
        return Response.json(
          { ok: false, error: 'no local subscription for this channel' },
          { status: 404 },
        )
      }
      return Response.json({
        ok: true,
        facts,
        confirm: unsubscribeConfirm(facts),
        undoSeconds: UNSUBSCRIBE_UNDO_SECONDS,
      })
    }
    case 'unsubscribe': {
      const result = endChannelSubscription({ channelId: body.channelId, outcome: body.outcome })
      if (!result.ok) return Response.json(result, { status: 404 })
      return Response.json({
        ...result,
        stateLine: endedStateLine(result.endOutcome),
      })
    }
    case 'unsubscribe-undo': {
      const result = restoreRemovedCards(body.channelId)
      return Response.json(
        { ...result, line: undoWords(result.ok, UNSUBSCRIBE_UNDO_SECONDS) },
        { status: result.ok ? 200 : 409 },
      )
    }
    case 'subscriptions':
      // Roster reads never carry the subscriber's invite token.
      return Response.json({
        ok: true,
        subscriptions: listChannelSubscriptions().map((row) => ({
          ...row,
          // Rendered here so the panel never has to own the words for a state it did not create.
          endedLine: row.endedAt ? endedStateLine(row.endOutcome ?? null) : null,
        })),
      })
    case 'sync': {
      const store = new DbChannelSyncStore()
      if (!store.getSubscription(body.channelId)) {
        return Response.json(
          { ok: false, error: 'no local subscription for this channel' },
          { status: 404 },
        )
      }
      const target = listSubscriptionSyncTargets().find((t) => t.channelId === body.channelId)
      const record = await syncSubscriptionOverHttp(
        store,
        body.channelId,
        body.hostBaseUrl ?? target?.hostBaseUrl ?? null,
        dbSyncFetch,
        { allowHttpLoopback: loopbackAllowed() },
        target?.inviteToken ?? null,
      )
      return Response.json(
        { ok: record.outcome !== 'failed', record },
        { status: record.outcome === 'failed' ? 502 : 200 },
      )
    }
    case 'sync-all': {
      const store = new DbChannelSyncStore()
      const summary = await syncAllSubscriptions(
        store,
        listSubscriptionSyncTargets(),
        dbSyncFetch,
        { allowHttpLoopback: loopbackAllowed() },
      )
      return Response.json({ ok: true, summary, records: summary.records })
    }
    case 'apply-manifest': {
      const store = new DbChannelSyncStore()
      const channelId = body.manifest.channelId
      const subscription = store.getSubscription(channelId)
      if (!subscription) {
        return Response.json(
          { ok: false, error: 'no local subscription for this channel' },
          { status: 404 },
        )
      }
      const merged = applyAllPendingVersions(
        store.getLocalItems(channelId),
        subscription,
        body.manifest,
      )
      store.saveLocalItems(channelId, merged.items)
      store.saveSubscription({ ...subscription, localVersion: merged.result.newVersion })
      refreshSubscriptionManifestView({
        channelId,
        title: body.manifest.title,
        authorHandle: body.manifest.authorHandle,
        contentType: body.manifest.type,
        visibility: body.manifest.visibility,
        seenVersion: body.manifest.currentVersion,
      })
      return Response.json({
        ok: true,
        items: merged.items,
        result: merged.result,
        appliedVersions: merged.appliedVersions,
      })
    }
    case 'sync-records':
      return Response.json({
        ok: true,
        records: listSyncRecords(body.channelId, { limit: body.limit }),
      })
    case 'import': {
      const row = listChannelSubscriptions().find((r) => r.channelId === body.channelId)
      if (!row) {
        return Response.json(
          { ok: false, error: 'no local subscription for this channel' },
          { status: 404 },
        )
      }
      const result =
        row.contentType === 'course'
          ? importChannelCourse(body.channelId)
          : importChannelDeck(body.channelId)
      return Response.json(result, { status: result.ok ? 200 : 422 })
    }
    case 'publish-from-library': {
      if (body.deckId === undefined && body.courseId === undefined) {
        return Response.json({ ok: false, error: 'pass deckId or courseId' }, { status: 400 })
      }
      // Publishing a deck copies its cards into a channel anybody can subscribe to, so the deck
      // has to be the caller's before a word of it leaves the workspace (#2421).
      if (body.deckId !== undefined) requireDeckInWorkspace(body.deckId, principal.workspaceId)
      /* The note is refused here rather than stored and trimmed later: a publisher who pasted a
         link is told so, and the version is not published with half of what they meant (UPN-001.3). */
      const prepared = prepareUpdateNote(body.note ?? null)
      if (!prepared.ok) {
        return Response.json({ ok: false, error: noteErrorLine(prepared.error) }, { status: 400 })
      }
      const result =
        body.manifest && body.deckId !== undefined
          ? publishDeckUpdateFromLibrary({
              deckId: body.deckId,
              manifest: body.manifest,
              changelog: body.changelog ?? '',
              ...(prepared.note ? { note: prepared.note } : {}),
            })
          : body.deckId !== undefined
            ? publishDeckAsChannel({
                deckId: body.deckId,
                channelId: body.channelId,
                title: body.title ?? `Channel ${body.channelId}`,
                authorHandle: body.authorHandle,
                visibility: body.visibility,
                ...(body.description !== undefined ? { description: body.description } : {}),
                ...(body.changelog !== undefined ? { changelog: body.changelog } : {}),
              })
            : publishCourseAsChannel({
                courseId: body.courseId!,
                channelId: body.channelId,
                authorHandle: body.authorHandle,
                visibility: body.visibility,
                ...(body.changelog !== undefined ? { changelog: body.changelog } : {}),
              })
      // A creator publishing an update keeps the hosted copy current, so
      // subscribers fetch the new version from this instance.
      if (result.ok && result.manifest && getHostedChannel(body.channelId)) {
        setHostedChannelManifest(result.manifest)
        // Remember the deck this channel follows, so deleting the deck can
        // close its channels first (spec 10.109 rule 6).
        if (body.deckId !== undefined) setHostedChannelSourceDeck(body.channelId, body.deckId)
      }
      return Response.json(result, { status: result.ok ? 200 : 422 })
    }

    /* Host-side invite allowlist. */
    case 'invite-register': {
      if (!getHostedChannel(body.channelId)) {
        return Response.json({ ok: false, error: 'channel is not hosted here' }, { status: 404 })
      }
      const result = registerChannelInvite({
        channelId: body.channelId,
        token: body.token,
        ...(body.label !== undefined ? { label: body.label } : {}),
      })
      return Response.json(result, { status: result.ok ? 200 : 400 })
    }
    case 'invite-list':
      return Response.json({ ok: true, invites: listChannelInvites(body.channelId) })
    case 'invite-revoke':
      return Response.json(
        revokeChannelInvite({ channelId: body.channelId, tokenHash: body.tokenHash }),
      )
    case 'invite-revoke-all':
      return Response.json(revokeAllChannelInvites({ channelId: body.channelId }))

    /* Card reports: the subscriber files, the publisher reads a queue, dismissal is silent. */
    case 'report-file': {
      const principal = requirePrincipal(req)
      const result = fileCardReport({
        channelId: body.channelId,
        sourceKey: body.sourceKey,
        reporterUserId: principal.actorId,
        kind: body.kind,
        ...(body.note !== undefined ? { note: body.note } : {}),
      })
      return Response.json(result, { status: result.ok ? 201 : 422 })
    }
    case 'report-mine': {
      const principal = requirePrincipal(req)
      return Response.json({
        ok: true,
        reports: subscriberView(listCardReports(body.channelId), body.channelId, principal.actorId),
      })
    }
    case 'report-queue': {
      const page = publisherQueueForChannel(body.channelId, {
        limit: body.limit,
        offset: body.offset,
      })
      return Response.json({
        ok: true,
        queue: page.groups,
        total: page.total,
        reportTotal: page.reportTotal,
        limit: page.limit,
        offset: page.offset,
      })
    }
    case 'report-dismiss':
      return Response.json({ ok: true, dismissed: dismissCardReport(body.reportId) })
  }
})
