/**
 * Learning HUB headless server — SHARED MATERIAL CHANNELS routes
 * (lh-share/v2). Same handlers, same zod validation, same Route[] table
 * pattern as the other route modules; composition lives in ./index.ts.
 */
import { createPinnedNodeFetch } from '@learning-hub/core/node/pinned-fetch'
import { z } from 'zod'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { ChannelCollectionSchema } from '@learning-hub/core/share-channels/collections'
import {
  applyAllPendingVersions,
  applyChannelUpdate,
  canSubscribe,
  diffVersions,
  issueInviteToken,
  migrateV1Envelope,
  ChannelItemSchema,
  ChannelManifestSchema,
  ChannelContentTypeSchema,
  ChannelVisibilitySchema,
  createChannel,
  hasPendingUpdate,
  LocalItemSchema,
  publishUpdate,
  subscribeToChannel,
  verifyManifest,
} from '@learning-hub/core/share-channels/engine'
import { ProposalOperationSchema } from '@learning-hub/core/share-channels/proposals'
import {
  hostedChannelAnalytics,
  subscriptionSyncStats,
} from '@learning-hub/db/repos/share-channel-analytics'
import {
  saveCollection,
  getCollection,
  listCollections,
  deleteCollection,
} from '@learning-hub/db/repos/share-channel-collections'
import {
  hostChannel,
  getHostedChannel,
  listHostedChannels,
  publishHostedChannelVersion,
  unhostChannel,
} from '@learning-hub/db/repos/share-channel-host'
import { importChannelDeck, importChannelCourse } from '@learning-hub/db/repos/share-channel-import'
import {
  createChannelProposal,
  listChannelProposals,
  decideChannelProposal,
} from '@learning-hub/db/repos/share-channel-proposals'
import {
  publishDeckAsChannel,
  publishCourseAsChannel,
  publishDeckUpdateFromLibrary,
} from '@learning-hub/db/repos/share-channel-publish'
import {
  DbChannelSyncStore,
  listChannelSubscriptions,
  listSyncRecords,
  refreshSubscriptionManifestView,
  setSubscriptionHost,
  listSubscriptionSyncTargets,
  getSubscriptionInviteToken,
} from '@learning-hub/db/repos/share-channels'
import { serveHostedChannelManifest } from '@learning-hub/db/share-channel-serve'
import { syncSubscriptionOverHttp, syncAllSubscriptions } from '@learning-hub/db/share-channel-sync'
import { sendJson, readJson } from '../http'
import type { Route } from './shared'

const pinnedShareFetch = createPinnedNodeFetch()
const shareChannelFetch = (input: string | URL | Request, init?: RequestInit): Promise<Response> =>
  pinnedShareFetch(input instanceof Request ? input.url : String(input), init)

const createBodySchema = z.object({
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
})

/** POST /share/channels/create — create a channel manifest at version 1 */
async function postChannelCreate(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, createBodySchema)
  sendJson(res, 200, { ok: true, manifest: createChannel(body) })
}

const publishBodySchema = z.object({
  manifest: ChannelManifestSchema,
  items: z.array(z.object({ id: z.string().min(1), content: z.record(z.string(), z.unknown()) })),
  changelog: z.string().max(500),
})

/** POST /share/channels/publish — publish a new channel version */
async function postChannelPublish(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, publishBodySchema)
  sendJson(res, 200, {
    ok: true,
    manifest: publishUpdate(body.manifest, body.items, body.changelog),
  })
}

const applyBodySchema = z.object({
  localItems: z.array(LocalItemSchema),
  version: z.object({
    version: z.number().int().positive(),
    publishedAt: z.string(),
    changelog: z.string().max(500).default(''),
    checksum: z.string().min(4),
    items: z.array(ChannelItemSchema),
  }),
})

/** POST /share/channels/apply — merge a channel version into local items */
async function postChannelApply(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, applyBodySchema)
  const { items, result } = applyChannelUpdate(body.localItems, body.version)
  sendJson(res, 200, { ok: true, items, result })
}

const verifyBodySchema = z.object({ manifest: ChannelManifestSchema })

/** POST /share/channels/verify — verify manifest checksums */
async function postChannelVerify(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, verifyBodySchema)
  sendJson(res, 200, { ok: true, report: verifyManifest(body.manifest) })
}

const describeBodySchema = z.object({ manifest: ChannelManifestSchema })

/** POST /share/channels/describe — summarize a manifest for display */
async function postChannelDescribe(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, describeBodySchema)
  const m = body.manifest
  const latest = m.versions[m.versions.length - 1]
  sendJson(res, 200, {
    ok: true,
    summary: {
      channelId: m.channelId,
      type: m.type,
      title: m.title,
      description: m.description,
      authorHandle: m.authorHandle,
      visibility: m.visibility,
      currentVersion: m.currentVersion,
      latestChangelog: latest.changelog,
      latestItemCount: latest.items.length,
      versions: m.versions.map((v) => ({
        version: v.version,
        publishedAt: v.publishedAt,
        changelog: v.changelog,
        itemCount: v.items.length,
      })),
    },
  })
}

const statusBodySchema = z.object({
  channelId: z.string().min(1),
  localVersion: z.number().int().nonnegative(),
  manifest: ChannelManifestSchema,
})

/** POST /share/channels/status — pending-update check for a subscription */
async function postChannelStatus(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, statusBodySchema)
  const sub = { ...subscribeToChannel(body.channelId), localVersion: body.localVersion }
  sendJson(res, 200, {
    ok: true,
    pending: hasPendingUpdate(sub, body.manifest),
    localVersion: body.localVersion,
    currentVersion: body.manifest.currentVersion,
  })
}

const MANIFEST_PATH = /^\/share\/channels\/([^/]+)\/manifest$/

function headerValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

/**
 * GET /share/channels/:channelId/manifest, the public read side of a hosted
 * channel. Authorization, ETag and cache headers come from the one shared
 * `serveHostedChannelManifest` the web app uses too.
 */
async function getHostedChannelManifest(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): Promise<void> {
  const match = MANIFEST_PATH.exec(url.pathname)
  const channelId = match?.[1] ? decodeURIComponent(match[1]) : ''
  const result = serveHostedChannelManifest({
    channelId,
    token: headerValue(req.headers['x-lh-invite-token']),
    ifNoneMatch: headerValue(req.headers['if-none-match']),
  })
  res.writeHead(result.status, result.headers)
  res.end(result.status === 304 ? undefined : (result.body ?? ''))
}

export const shareChannelRoutes: Route[] = [
  {
    method: 'POST',
    path: '/share/channels/create',
    summary: 'create an lh-share/v2 channel manifest (link or invite visibility)',
    handler: postChannelCreate,
  },
  {
    method: 'POST',
    path: '/share/channels/publish',
    summary: 'publish a new channel version with auto-bumped item revisions',
    handler: postChannelPublish,
  },
  {
    method: 'POST',
    path: '/share/channels/apply',
    summary: 'merge a channel version into subscriber-local items (learner state preserved)',
    handler: postChannelApply,
  },
  {
    method: 'POST',
    path: '/share/channels/verify',
    summary: 'verify manifest version checksums',
    handler: postChannelVerify,
  },
  {
    method: 'POST',
    path: '/share/channels/describe',
    summary: 'summarize a channel manifest for display',
    handler: postChannelDescribe,
  },
  {
    method: 'POST',
    path: '/share/channels/diff',
    summary: 'diff two channel versions (added/removed/changed/unchanged)',
    handler: postChannelDiff,
  },
  {
    method: 'POST',
    path: '/share/channels/apply-all',
    summary: 'apply every pending version in order, folding merge results',
    handler: postChannelApplyAll,
  },
  {
    method: 'POST',
    path: '/share/channels/migrate-v1',
    summary: 'upgrade a one-shot lh-share/v1 envelope into a v2 channel',
    handler: postChannelMigrate,
  },
  {
    method: 'POST',
    path: '/share/channels/invite',
    summary: 'issue an invite token for an invite-only channel',
    handler: postChannelInvite,
  },
  {
    method: 'POST',
    path: '/share/channels/check-access',
    summary: 'check the visibility gate for a subscription attempt',
    handler: postChannelCheckAccess,
  },
  {
    method: 'POST',
    path: '/share/channels/status',
    summary: 'check whether a subscription has a pending update',
    handler: postChannelStatus,
  },
]

const diffBodySchema = z.object({
  manifest: ChannelManifestSchema,
  fromVersion: z.number().int().positive(),
  toVersion: z.number().int().positive(),
})

/** POST /share/channels/diff — what changed between two versions */
async function postChannelDiff(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, diffBodySchema)
  const from = body.manifest.versions.find((v) => v.version === body.fromVersion)
  const to = body.manifest.versions.find((v) => v.version === body.toVersion)
  if (!from || !to) {
    sendJson(res, 404, { ok: false, error: 'version not found in manifest' })
    return
  }
  sendJson(res, 200, { ok: true, diff: diffVersions(from, to) })
}

const applyAllBodySchema = z.object({
  localItems: z.array(LocalItemSchema),
  localVersion: z.number().int().nonnegative(),
  channelId: z.string().min(1),
  manifest: ChannelManifestSchema,
})

/** POST /share/channels/apply-all — fold every pending version in order */
async function postChannelApplyAll(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, applyAllBodySchema)
  const sub = {
    channelId: body.channelId,
    localVersion: body.localVersion,
    subscribedAt: '',
    lastSyncAt: null,
  }
  const { items, result, appliedVersions } = applyAllPendingVersions(
    body.localItems,
    sub,
    body.manifest,
  )
  sendJson(res, 200, { ok: true, items, result, appliedVersions })
}

const migrateBodySchema = z.object({
  envelope: z.object({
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
})

/** POST /share/channels/migrate-v1 — upgrade a v1 envelope to a v2 channel */
async function postChannelMigrate(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, migrateBodySchema)
  sendJson(res, 200, { ok: true, manifest: migrateV1Envelope(body) })
}

const inviteBodySchema = z.object({
  channelId: z.string().min(1),
  inviteSecret: z.string().min(8),
})

/** POST /share/channels/invite — issue an invite token (creator side) */
async function postChannelInvite(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, inviteBodySchema)
  sendJson(res, 200, {
    ok: true,
    channelId: body.channelId,
    inviteToken: issueInviteToken(body.channelId, body.inviteSecret),
  })
}

const accessBodySchema = z.object({
  manifest: ChannelManifestSchema,
  inviteToken: z.string().optional(),
})

/** POST /share/channels/check-access — visibility gate for a subscription */
async function postChannelCheckAccess(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, accessBodySchema)
  sendJson(res, 200, { ok: true, gate: canSubscribe(body.manifest, body.inviteToken) })
}

/* ==========================================================================
 * SYNC ROUTES — remote transport + coordinator over local SQLite state
 * ========================================================================== */

const subscribeBodySchema = z.object({
  manifest: ChannelManifestSchema,
  inviteToken: z.string().min(1).optional(),
  hostBaseUrl: z.string().url().optional(),
})

/**
 * POST /share/channels/subscribe — subscribe to a channel: verifies the
 * manifest, checks the visibility gate, seeds local items from the current
 * version snapshot and records the subscription (with its host) locally.
 */
async function postChannelSubscribe(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, subscribeBodySchema)
  const check = verifyManifest(body.manifest)
  if (!check.ok) {
    sendJson(res, 400, {
      ok: false,
      error: `checksum mismatch in versions: ${check.badVersions.join(', ')}`,
    })
    return
  }
  const access = canSubscribe(body.manifest, body.inviteToken)
  if (!access.allowed) {
    sendJson(res, 403, { ok: false, error: access.reason })
    return
  }
  const store = new DbChannelSyncStore()
  if (store.getSubscription(body.manifest.channelId)) {
    sendJson(res, 409, { ok: false, error: 'already subscribed to this channel' })
    return
  }
  const fresh = subscribeToChannel(body.manifest.channelId)
  const seeded = applyAllPendingVersions([], fresh, body.manifest)
  store.saveLocalItems(body.manifest.channelId, seeded.items)
  store.saveSubscription({ ...fresh, localVersion: seeded.result.newVersion, lastSyncAt: null })
  refreshSubscriptionManifestView({
    channelId: body.manifest.channelId,
    title: body.manifest.title,
    authorHandle: body.manifest.authorHandle,
    contentType: body.manifest.type,
    visibility: body.manifest.visibility,
    seenVersion: body.manifest.currentVersion,
  })
  if (body.hostBaseUrl) setSubscriptionHost(body.manifest.channelId, body.hostBaseUrl)
  sendJson(res, 200, {
    ok: true,
    subscription: store.getSubscription(body.manifest.channelId),
    itemCount: seeded.items.length,
    localVersion: seeded.result.newVersion,
  })
}

/**
 * Loopback http for channel hosts is for local dev and tests only. It is on
 * ONLY when the operator sets LH_SHARE_ALLOW_HTTP_LOOPBACK=1 in the server's
 * own environment, and never when NODE_ENV is production. It is not derived
 * from NODE_ENV and cannot be set from a request body. It never opens LAN or
 * private ranges.
 */
function shareSyncTransportOptions(): { allowHttpLoopback: boolean } {
  return {
    allowHttpLoopback:
      process.env['LH_SHARE_ALLOW_HTTP_LOOPBACK'] === '1' &&
      process.env['NODE_ENV'] !== 'production',
  }
}

/** GET /share/channels/subscriptions — dashboard roster with pending flags */
async function getChannelSubscriptions(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, { ok: true, subscriptions: listChannelSubscriptions() })
}

const syncOneBodySchema = z.object({
  channelId: z.string().min(1),
  /** Overrides the recorded host for this sync (does not persist). */
  hostBaseUrl: z.string().url().optional(),
})

/** POST /share/channels/sync — sync one subscription against its host */
async function postChannelSync(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, syncOneBodySchema)
  const store = new DbChannelSyncStore()
  if (!store.getSubscription(body.channelId)) {
    sendJson(res, 404, { ok: false, error: 'no local subscription for this channel' })
    return
  }
  const row = listChannelSubscriptions().find((r) => r.channelId === body.channelId)
  const record = await syncSubscriptionOverHttp(
    store,
    body.channelId,
    body.hostBaseUrl ?? row?.hostBaseUrl ?? null,
    shareChannelFetch,
    shareSyncTransportOptions(),
    getSubscriptionInviteToken(body.channelId),
  )
  sendJson(res, record.outcome === 'failed' ? 502 : 200, {
    ok: record.outcome !== 'failed',
    record,
  })
}

/** POST /share/channels/sync-all — sync every hosted subscription, grouped by host */
async function postChannelSyncAll(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const store = new DbChannelSyncStore()
  const summary = await syncAllSubscriptions(
    store,
    listSubscriptionSyncTargets(),
    shareChannelFetch,
    shareSyncTransportOptions(),
  )
  sendJson(res, 200, { ok: true, summary, records: summary.records })
}

const syncRecordsBodySchema = z.object({
  channelId: z.string().min(1),
  limit: z.number().int().positive().max(100).optional(),
})

/** POST /share/channels/sync-records — recent sync history for one channel */
async function postChannelSyncRecords(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, syncRecordsBodySchema)
  sendJson(res, 200, { ok: true, records: listSyncRecords(body.channelId, { limit: body.limit }) })
}

const publishFromLibraryBodySchema = z.object({
  channelId: z.string().min(1),
  authorHandle: z.string().min(1).max(50),
  visibility: ChannelVisibilitySchema,
  deckId: z.number().int().positive().optional(),
  courseId: z.number().int().positive().optional(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  changelog: z.string().max(500).optional(),
  /** When set, publish the next version of this existing manifest. */
  manifest: ChannelManifestSchema.optional(),
})

/**
 * POST /share/channels/publish-from-library — create (or update) a channel
 * straight from a deck or course in the local library.
 */
async function postChannelPublishFromLibrary(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const body = await readJson(req, publishFromLibraryBodySchema)
  if (body.deckId === undefined && body.courseId === undefined) {
    sendJson(res, 400, { ok: false, error: 'pass deckId or courseId' })
    return
  }
  const result =
    body.manifest && body.deckId !== undefined
      ? publishDeckUpdateFromLibrary({
          deckId: body.deckId,
          manifest: body.manifest,
          changelog: body.changelog ?? '',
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
  sendJson(res, result.ok ? 200 : 422, result)
}

/* ── Local hosting + subscription pull requests ────────────────────────── */

const hostChannelBodySchema = z.object({ manifest: ChannelManifestSchema })

async function postHostChannel(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, hostChannelBodySchema)
  const result = hostChannel(body.manifest)
  sendJson(res, result.ok ? 200 : 409, result)
}

async function postHostList(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, { ok: true, channels: listHostedChannels() })
}

const channelIdBodySchema = z.object({ channelId: z.string().min(1) })

async function postHostGet(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, channelIdBodySchema)
  const manifest = getHostedChannel(body.channelId)
  if (!manifest) {
    sendJson(res, 404, { ok: false, error: 'channel not hosted here' })
    return
  }
  sendJson(res, 200, { ok: true, manifest })
}

const hostPublishBodySchema = z.object({
  channelId: z.string().min(1),
  items: z
    .array(z.object({ id: z.string().min(1), content: z.record(z.string(), z.unknown()) }))
    .min(1),
  changelog: z.string().max(500),
})

async function postHostPublish(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, hostPublishBodySchema)
  const result = publishHostedChannelVersion(body)
  sendJson(res, result.ok ? 200 : 422, result)
}

async function postHostUnhost(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, channelIdBodySchema)
  const result = unhostChannel(body.channelId)
  sendJson(res, result.ok ? 200 : 404, result)
}

const proposalCreateBodySchema = z.object({
  channelId: z.string().min(1),
  authorHandle: z.string().min(1).max(50),
  title: z.string().min(1).max(200),
  note: z.string().max(2000).optional(),
  operations: z.array(ProposalOperationSchema).min(1).max(500),
})

async function postProposalCreate(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, proposalCreateBodySchema)
  const result = createChannelProposal({
    channelId: body.channelId,
    authorHandle: body.authorHandle,
    title: body.title,
    operations: body.operations,
    ...(body.note !== undefined ? { note: body.note } : {}),
  })
  sendJson(res, result.ok ? 200 : 422, result)
}

const proposalListBodySchema = z.object({
  channelId: z.string().min(1),
  status: z.enum(['open', 'accepted', 'declined']).optional(),
})

async function postProposalList(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, proposalListBodySchema)
  sendJson(res, 200, {
    ok: true,
    proposals: listChannelProposals(body.channelId, body.status),
  })
}

const proposalDecideBodySchema = z.object({
  proposalId: z.string().min(1),
  decision: z.enum(['accept', 'decline']),
})

async function postProposalDecide(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, proposalDecideBodySchema)
  const result = decideChannelProposal(body.proposalId, body.decision)
  sendJson(res, result.ok ? 200 : 422, result)
}

async function postHostAnalytics(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, channelIdBodySchema)
  const result = hostedChannelAnalytics(body.channelId)
  sendJson(res, result.ok ? 200 : 404, result)
}

async function postSyncStats(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, channelIdBodySchema)
  sendJson(res, 200, { ok: true, stats: subscriptionSyncStats(body.channelId) })
}

const collectionSaveBodySchema = z.object({ collection: ChannelCollectionSchema })
const collectionIdBodySchema = z.object({ id: z.string().min(1) })

async function postCollectionSave(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, collectionSaveBodySchema)
  sendJson(res, 200, saveCollection(body.collection))
}

async function postCollectionList(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  sendJson(res, 200, { ok: true, collections: listCollections() })
}

async function postCollectionGet(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, collectionIdBodySchema)
  const collection = getCollection(body.id)
  if (!collection) {
    sendJson(res, 404, { ok: false, error: 'collection not found' })
    return
  }
  sendJson(res, 200, { ok: true, collection })
}

async function postCollectionDelete(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, collectionIdBodySchema)
  const result = deleteCollection(body.id)
  sendJson(res, result.ok ? 200 : 404, result)
}

shareChannelRoutes.push(
  {
    method: 'POST',
    path: '/share/collections/save',
    summary: 'save a channel collection',
    handler: postCollectionSave,
  },
  {
    method: 'POST',
    path: '/share/collections/list',
    summary: 'list stored collections',
    handler: postCollectionList,
  },
  {
    method: 'POST',
    path: '/share/collections/get',
    summary: 'fetch one collection',
    handler: postCollectionGet,
  },
  {
    method: 'POST',
    path: '/share/collections/delete',
    summary: 'delete a collection',
    handler: postCollectionDelete,
  },
  {
    method: 'POST',
    path: '/share/host/analytics',
    summary: 'analytics for a hosted channel',
    handler: postHostAnalytics,
  },
  {
    method: 'POST',
    path: '/share/channels/sync-stats',
    summary: 'subscriber-side sync health for a channel',
    handler: postSyncStats,
  },
  {
    method: 'POST',
    path: '/share/host',
    summary: 'host a channel manifest locally',
    handler: postHostChannel,
  },
  {
    method: 'POST',
    path: '/share/host/list',
    summary: 'list locally hosted channels',
    handler: postHostList,
  },
  {
    method: 'POST',
    path: '/share/host/get',
    summary: 'fetch a locally hosted manifest',
    handler: postHostGet,
  },
  {
    method: 'POST',
    path: '/share/host/publish',
    summary: 'publish the next version of a hosted channel',
    handler: postHostPublish,
  },
  {
    method: 'POST',
    path: '/share/host/unhost',
    summary: 'stop hosting a channel',
    handler: postHostUnhost,
  },
  {
    method: 'POST',
    path: '/share/proposals/create',
    summary: 'propose changes to a hosted channel',
    handler: postProposalCreate,
  },
  {
    method: 'POST',
    path: '/share/proposals/list',
    summary: 'list proposals for a channel',
    handler: postProposalList,
  },
  {
    method: 'POST',
    path: '/share/proposals/decide',
    summary: 'accept or decline a proposal',
    handler: postProposalDecide,
  },
)

const importBodySchema = z.object({ channelId: z.string().min(1) })

/** POST /share/channels/import — import a subscription into the library (deck or course) */
async function postChannelImport(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await readJson(req, importBodySchema)
  const row = listChannelSubscriptions().find((r) => r.channelId === body.channelId)
  if (!row) {
    sendJson(res, 404, { ok: false, error: 'no local subscription for this channel' })
    return
  }
  const result =
    row.contentType === 'course'
      ? importChannelCourse(body.channelId)
      : importChannelDeck(body.channelId)
  sendJson(res, result.ok ? 200 : 422, result)
}

shareChannelRoutes.push(
  {
    method: 'POST',
    path: '/share/channels/publish-from-library',
    summary: 'create or update a channel from a library deck or course',
    handler: postChannelPublishFromLibrary,
  },
  {
    method: 'POST',
    path: '/share/channels/import',
    summary: 'import a subscription into the library as a deck or course (idempotent)',
    handler: postChannelImport,
  },
  {
    method: 'POST',
    path: '/share/channels/subscribe',
    summary: 'subscribe to a channel: verify, gate-check, seed items, record subscription',
    handler: postChannelSubscribe,
  },
  {
    method: 'GET',
    path: '/share/channels/subscriptions',
    summary: 'list local subscriptions with manifest view fields and pending flags',
    handler: getChannelSubscriptions,
  },
  {
    method: 'GET',
    path: '/share/channels/:channelId/manifest',
    match: (url) => MANIFEST_PATH.test(url.pathname),
    summary: 'serve a hosted channel manifest to subscribers (invite-checked)',
    handler: getHostedChannelManifest,
  },
  {
    method: 'POST',
    path: '/share/channels/sync',
    summary: 'sync one subscription against its recorded host',
    handler: postChannelSync,
  },
  {
    method: 'POST',
    path: '/share/channels/sync-all',
    summary: 'sync every hosted subscription, grouped by host',
    handler: postChannelSyncAll,
  },
  {
    method: 'POST',
    path: '/share/channels/sync-records',
    summary: 'list recent sync records for a channel (newest first)',
    handler: postChannelSyncRecords,
  },
)
