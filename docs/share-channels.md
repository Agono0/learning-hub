# Shared Material Channels (lh-share/v2)

Versioned shared decks and courses. A creator publishes material as a
channel; subscribers hold a local copy; when the creator publishes an
update, subscribers merge it **without losing their own notes, progress or
scheduling state**. This extends the one-shot `lh-share/v1` envelope into a
living channel.

## Design decisions (product-approved)

- **Visibility is creator-selectable per channel:** `link` (anyone holding
  the manifest may subscribe) or `invite` (an invite token from the creator
  is required).
- **Identity is a learner-chosen handle**, never a real name.
- **Manual mode stays available:** manifests also move as copy-pasted JSON
  or files, so sharing works with no host at all; the guided flow uses a
  hosted channel, and the raw forms live under Advanced.
- **Learner state is sacred.** See merge rules below.

## Merge rules (the heart of the design)

`applyChannelUpdate(localItems, version)` merges one channel version into
the subscriber's local items:

1. **Learner-owned state is never touched.** FSRS scheduling, notes,
   progress and learner-created items pass through unchanged.
2. **Fast-forward:** items the learner has not edited adopt the new channel
   content in place.
3. **Conflicts:** when the learner edited an item the publisher also
   changed, the learner's version wins by default and the item id is
   reported in `conflicts` for review. `acceptChannelVersion` lets the
   learner take the publisher's content explicitly.
4. **Publisher removals stay local.** The subscriber keeps their copy (it
   may hold their work); the removal is reported, not enforced.
5. **Idempotent:** applying the same version twice is a no-op.

## Architecture

- `packages/core/src/share-channels/engine.ts` — pure logic: manifest and
  version schemas (zod), `createChannel`, `publishUpdate`,
  `subscribeToChannel`, `hasPendingUpdate`, `applyChannelUpdate`,
  `acceptChannelVersion`, `verifyManifest`, invite tokens
  (`issueInviteToken`, `verifyInviteToken`, `canSubscribe`), version diffs,
  batch application and typed deck/course payload validation.
- `packages/core/src/share-channels/links.ts` — the share-link format
  (`/shared/join?v=2&c=<channel>&h=<host>#t=<token>`): the invite token
  travels in the URL fragment, never a query parameter, so it is not sent to
  a server in a request line or written to an access log. `parseShareLink`
  and `shareLinkFor` are shared by web, native and CLI callers.
- `packages/core/src/share-channels/invites.ts` — host-side invite rules:
  `normalizeInviteToken`, `hashInviteToken` (SHA-256 hex, the only form the
  host stores) and `inviteAllows` for the pre-content gate.
- `packages/core/src/share-channels/serve.ts` — `serveHostedManifest`, the
  one function both hosts use: resolve the channel, enforce visibility and
  the invite gate before any body or ETag is produced, answer 304 on
  `If-None-Match`, and never echo a token.
- `packages/core/src/share-channels/transport.ts` — `ChannelTransport`
  with in-memory and fetch-injected HTTP implementations (schema + checksum
  verification before trust, exponential backoff on transient failures,
  invite-token auth, conditional 304 fetches) plus the `SyncCoordinator`
  that walks the subscription roster with bounded concurrency and records
  one `SyncRecord` per attempt.
- `packages/core/src/share-channels/import.ts` — pure mapping from local
  channel items to deck-card drafts and validated LHCF course specs.
- `packages/db/src/repos/share-channels.ts` — SQLite persistence:
  `share_channel_subscriptions` (with host + denormalized manifest view +
  optional `invite_token`, the subscriber's copy of the token it joined
  with), `share_channel_items` (mirrored items with learner state),
  `share_channel_sync_records` (append-only sync log), and
  `DbChannelSyncStore` implementing the core store contract.
- `packages/db/src/repos/share-channel-invites.ts` — the host's invite
  roster: `share_channel_invites` holds a SHA-256 token hash, a label, and a
  revocation time per invite. Registering, listing, revoking one and
  revoking all are individual operations, so one group can be cut off
  without touching the others.
- `packages/db/src/share-channel-serve.ts` — `serveHostedChannelManifest`,
  the db-backed wrapper around the core serve function.
- `packages/db/src/repos/share-channel-import.ts` — import execution:
  decks upsert by `sourceKey` (content refreshes in place, FSRS state
  survives); courses re-import by slug through `importCurriculum`.
- `packages/db/src/share-channel-sync.ts` — `syncSubscriptionOverHttp`, the
  one-channel sync helper every Node host shares.
- `apps/server/src/routes/share-channels.ts` — the `/share/channels/*`
  routes, including stateful `subscribe`, `subscriptions`, `sync`,
  `sync-all`, `sync-records` and `import` (registered in the TD-11
  composition guard).
- `apps/mcp/src/tools/share-channels.ts` — `share_channel_*` tools,
  including subscribe/list/sync/sync-all/sync-records/import.
- `apps/cli/src/commands/share-channels.ts` — `learning-hub share-channels
[create|publish|apply|verify|describe|status|subscribe|subscriptions|
sync|sync-all|sync-records|import]`.
- `apps/web/src/server/handlers/share-channels/route.ts` — runtime-neutral
  engine actions plus `fetch-manifest` (HTTP transport), `sync-plan`
  (per-version diffs + merge preview), the subscriber actions
  (`subscribe`, `unsubscribe`, `subscriptions`, `sync`, `sync-all`,
  `sync-records`, `import`, `publish-from-library`, `apply-manifest`) and the
  host invite actions (`invite-register`, `invite-list`, `invite-revoke`,
  `invite-revoke-all`).
- `apps/web/src/server/handlers/share-channels/manifest-route.ts` and
  `apps/web/app/share/channels/[channelId]/manifest/route.ts` — the public
  `GET /share/channels/<id>/manifest` endpoint, so a web deployment is a
  real channel host.
- `apps/web/app/shared/page.tsx` hosts `ShareChannelsPanel` with six tabs:
  Shared with me, Share (the guided wizard), Updates, Hosting, Collections,
  Advanced. Web subscriptions live in SQLite like every other host's; the
  old `localStorage` list is migrated once, and only after the database write
  is confirmed. `ChannelUpdatesBanner` reads the same roster and checks on
  focus and every ten minutes.
- `apps/web/app/shared/join/page.tsx` — the join page for share links, with
  `JoinFlow` previewing the channel before anything is written.

## Hosting a channel

Any HTTPS host that answers `GET /share/channels/<channelId>/manifest`
with the manifest JSON works — a static file host, a gist, or a peer
Learning HUB instance (both the headless server and a web deployment serve
it). Subscribers record the host URL when subscribing; `sync` then fetches,
verifies schema and checksums, and applies pending versions through the
learner-state-preserving merge. Hosts that support `If-None-Match` get
conditional 304 responses for free.

The endpoint answers with the manifest and an `ETag` for a `link` channel.
For an `invite` channel it answers `404` — the same response as a channel
that does not exist — unless the request carries a live invite in the
`x-lh-invite-token` header. Authorization runs before the body, the ETag and
any `304`, so an unauthorized request learns nothing about the channel. The
token is never returned in a response or written to a log, and invite
responses are `no-store`.

## Local hosting

A Learning HUB instance can host channels itself, which makes it a real peer
for the HTTP transport (subscribers point their `hostBaseUrl` at it) and the
anchor for collaboration. Hosted manifests live in the
`share_channel_manifests` table and are managed through:

- Server routes: `POST /share/host`, `/share/host/list`, `/share/host/get`,
  `/share/host/publish`, `/share/host/unhost`.
- Web actions on `/api/share-channels`: `host`, `host-list`, `host-get`,
  `host-publish`, `host-unhost`.
- MCP tools: `share_channel_host`, `share_channel_list_hosted`,
  `share_channel_hosted_manifest`, `share_channel_publish_hosted_update`,
  `share_channel_unhost`.
- CLI: `learning-hub share-channels
[host|host-list|host-get|host-publish|host-unhost]`.
- The `/shared` page Hosting tab lists hosted channels and can host a
  published manifest or unhost a channel.

`publish-from-library` (server route, MCP tool, CLI subcommand) turns an
existing deck or course into a channel in one step. Item ids derive from
stable card ids and lesson slugs, so a learner's merge state survives
republishes; cards whose format is not channel-transportable are skipped and
reported.

## Subscription pull requests

Subscribers can propose changes to a hosted channel instead of only
receiving them. A proposal is a titled set of operations (`upsert` an item
by id+content, or `remove` an item id) against the channel's current
version. The owner reviews proposals and accepts or declines; accepting
applies the operations onto the CURRENT version — which may be newer than
the proposal's base — and publishes the result as the next version, so every
subscriber receives accepted work through the normal sync path. Proposals
live in the `channel_proposals` table.

- Server routes: `POST /share/proposals/create`, `/share/proposals/list`,
  `/share/proposals/decide`.
- Web actions: `proposal-create`, `proposal-list`, `proposal-decide`.
- MCP tools: `share_channel_propose`, `share_channel_list_proposals`,
  `share_channel_decide_proposal`.
- CLI: `propose`, `proposals`, `proposal-decide`.
- The Hosting tab has a per-channel proposal inbox with accept/decline and a
  submission form.

## Analytics and sync health

`manifestAnalytics` (core) derives per-version activity (items added,
removed, changed), lifetime totals and a churn rate from any manifest. The
db layer composes that with proposal stats — totals by status and top
contributors by accepted proposals — for hosted channels, and summarizes
subscriber-side sync outcomes per channel (`subscriptionSyncStats`).

- Server routes: `POST /share/host/analytics`,
  `POST /share/channels/sync-stats`.
- Web actions: `host-analytics`, `sync-stats`.
- MCP tools: `share_channel_hosted_analytics`, `share_channel_sync_stats`.
- Each hosted channel on the Hosting tab has an Analytics block.

## Collections

`lh-share-collection/v1` bundles whole channel manifests into one portable
JSON so a teacher can share a semester pack as a single paste. Subscribing to
a collection subscribes to every channel in it (skipping ones already
present); each channel then syncs independently through its own host.

- Server routes: `POST /share/collections/save`, `/list`, `/get`, `/delete`.
- Web actions: `collection-save`, `collection-list`, `collection-get`,
  `collection-delete`.
- MCP tools: `share_collection_save`, `share_collection_list`,
  `share_collection_get`, `share_collection_delete`.
- CLI: `collection-save`, `collections`, `collection-get`,
  `collection-delete`.
- The `/shared` Collections tab builds a collection from hosted channels and
  imports a pasted collection JSON with subscribe-all.

## Inviting people, and taking access back

Invite-only channels are enforced by the host, not the client. When a creator
publishes an invite channel the wizard mints an invite secret in the browser,
derives the token, and registers the token's hash with the host in one step;
the share link then carries the token in its fragment.

- The host stores only the hash (`share_channel_invites.token_hash`), a
  label such as the group it was sent to, and when it was revoked.
- Revoking one invite cuts off the people holding that link and leaves the
  others working; "revoke all" is a separate, explicit action.
- The creator's copy of the invite list is available on the Hosting tab and
  through `invite-list`; the roster response carries hashes and labels, never
  tokens.
- A subscriber that joined with an invite keeps its own copy of the token
  (`share_channel_subscriptions.invite_token`) so later syncs can present it.
  Leaving a channel drops that row; the deck the learner imported stays in
  their library, and the leave button says so before it confirms.
- Rotating the creator's secret invalidates every outstanding token by
  design, which is the blunt alternative to per-invite revocation.

## Invite token format and integrity notes

- Invite tokens are `lh2.` plus a 128-bit truncated HMAC-SHA-256 of the channel
  id keyed by the creator's invite secret, compared in constant time. Tokens
  from the earlier 8-hex checksum scheme are rejected: re-issue them.
- Local item keys use a SHA-256 over canonical JSON (keys sorted at every
  depth), so nested content differences produce distinct keys.
- Backup restore and merge accept only envelope versions 1 through the current
  `BACKUP_VERSION`.
- Restore and merge never take any AI setting from a snapshot: key, headers, provider, model and base URL are device-local (a device with no settings row gets the defaults). A hostile backup therefore cannot redirect a key, including one the user enters later.
- Invite tokens are checked for format on the subscriber side; an old-format token is refused with a message to ask the creator to re-issue. Creator secrets must be at least 8 characters.
- CLI `--file` and stdin payloads are capped at 8 MiB and must be regular files.

## What a later PR adds

- Channel discovery and a directory of public channels.
- Background sync scheduling instead of the current on-focus checks and
  manual/CLI-triggered syncs.
- A nav entry for the join page (share links land on `/shared/join` today
  without one).
