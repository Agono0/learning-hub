# 67.5 Share-channel credentials and the manifest answer (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/repos/share-channels.ts`, `packages/db/src/repos/share-channel-host.ts`, `packages/db/src/share-channel-sync.ts`, `packages/db/src/share-channel-serve.ts`, `apps/web/src/server/handlers/share-channels/route.ts`, `share-channels/manifest-route.ts` and `apps/server/src/routes/share-channels.ts`. These are the parts of the channel code that changed after the channel entries were written and that no entry on the spec tip names: the subscriber's invite token, leaving a channel, replacing a hosted manifest and the shared manifest answer. Nothing here was executed; every rule was read in code.

### DBE-141 The subscriber keeps its invite token, and sync presents it

- **Parent / sub-features:** DBE. Children: DBE-142 and DBE-143.
- **What it does:** An invite-only channel's subscriber stores the invite token with its subscription, reads it on every sync, and hands it to the host when fetching the manifest.
- **Rules and edge cases:**
  1. `setSubscriptionInviteToken(channelId, token)` writes `share_channel_subscriptions.invite_token`; `getSubscriptionInviteToken(channelId)` reads it and answers null when there is no row or the column is null. Both take an optional raw handle.
  2. The token is the subscriber's own copy, not a hash: the host keeps hashes (DBR-153), while the subscriber has to present the plain token on a sync that no join link is in hand for.
  3. `listSubscriptionSyncTargets()` returns every subscription with `channelId`, `hostBaseUrl` and `inviteToken`, ordered by channel id. It is the only read that returns the token.
  4. `syncSubscriptionOverHttp` takes the token as a fifth argument and passes it to `fetchManifest(channelId, { inviteToken })` only when it is non-null, so a link-less subscription sends the request it always sent.
  5. `syncAllSubscriptions` accepts rows with an optional `inviteToken` and forwards it, so `sync-all` presents each channel's own token.
  6. In the route, `subscribe` sets the token when the body carries one, `sync` looks the target up in `listSubscriptionSyncTargets()` and `sync-all` passes the whole list. A roster read (`subscriptions`) never includes the token.
  7. The column arrives from migration 039 and is nullable, so channels joined before it keep NULL.
- **Data:** `share_channel_subscriptions` (`channel_id`, `host_base_url`, `invite_token`).
- **API and events:** `POST /api/share-channels` with `action: "subscribe"` and `inviteToken`, `action: "sync"`, `action: "sync-all"`, `action: "subscriptions"`; the headless server mirrors the same actions in `apps/server/src/routes/share-channels.ts`.
- **UI:** `apps/web/app/shared/detail/page.tsx` through `apps/web/src/components/share/api.ts`; the token itself is never shown.
- **Repo placement:** `packages/db/src/repos/share-channels.ts` (the subscription credentials block); `packages/db/src/share-channel-sync.ts` (`syncSubscriptionOverHttp`, `syncAllSubscriptions`).
- **Dependencies:** DBX-102 (the column), DBR-153 (the host's hashed allowlist the token is checked against).
- **Acceptance:**
  - [ ] A subscription created with a token presents it on the next sync.
  - [ ] A subscription with no token sends the same request as before the change.
  - [ ] `sync-all` presents each channel's own token, not the first one.
  - [ ] The roster read never returns the token.
- **Test plan:** `apps/web/tests/share-channels-sync.test.ts`, `share-sync-pinned-fetch.test.ts`, `share-cli-sync-pinned-fetch.test.ts`.
- **Sources:** `packages/db/src/repos/share-channels.ts` lines 335 to 392 (read); `packages/db/src/share-channel-sync.ts` (read); `apps/web/src/server/handlers/share-channels/route.ts` lines 442 to 525 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; the token is an opaque string.

### DBE-142 Leaving a channel

- **Parent / sub-features:** DBE. Parent DBE-141. Sibling DBE-143.
- **What it does:** `removeChannelSubscription(channelId)` drops the subscription, the items mirrored from that channel and the channel's sync records, and leaves anything the learner imported into their own library.
- **Rules and edge cases:**
  1. Three deletes run in order: `share_channel_items`, then `share_channel_sync_records`, then `share_channel_subscriptions`, each filtered by `channel_id`.
  2. There is no transaction wrapper and no check that the channel existed: the call answers `{ ok: true }` even when nothing matched, so a double unsubscribe looks the same as the first.
  3. A deck imported from the channel stays in the library, with its own scheduling and notes. The comment states the reason: the imported copy holds the learner's own state.
  4. Hosted manifests are untouched: leaving as a subscriber does not unhost a channel this device publishes.
  5. The route's `unsubscribe` action returns the repo result unchanged.
- **Data:** `share_channel_items`, `share_channel_sync_records`, `share_channel_subscriptions`.
- **API and events:** `POST /api/share-channels` with `action: "unsubscribe"` and `channelId`.
- **UI:** `apps/web/app/shared/detail/page.tsx` through `apps/web/src/components/share/api.ts`.
- **Repo placement:** `packages/db/src/repos/share-channels.ts` (`removeChannelSubscription`).
- **Dependencies:** DBE-141; DBR-153 for the host side that keeps its own records.
- **Acceptance:**
  - [ ] After leaving, no subscription, item or sync record remains for the channel.
  - [ ] An imported deck from that channel still exists.
  - [ ] Leaving a channel that was never joined still answers ok.
- **Test plan:** `apps/web/tests/share-channels-db-actions.test.ts`, `share-sync-pinned-fetch.test.ts`.
- **Sources:** `packages/db/src/repos/share-channels.ts` lines 363 to 373 (read); `apps/web/src/server/handlers/share-channels/route.ts` lines 487 to 490 (read).
- **Baseline:** [x] shipped; the no-op case has no test.
- **Arabic and RTL:** none.

### DBE-143 Replacing a hosted manifest, and the one answer both hosts give

- **Parent / sub-features:** DBE. Parent DBE-141. Sibling DBE-142.
- **What it does:** `setHostedChannelManifest` replaces the stored manifest of a channel this instance already hosts, and `serveHostedChannelManifest` is the single function both hosts call to answer a manifest request.
- **Rules and edge cases:**
  1. `setHostedChannelManifest` parses the manifest with `ChannelManifestSchema` first, then requires an existing row for that channel id. An unknown channel answers `{ ok: false, error: "channel '<id>' is not hosted here" }` and writes nothing, so publishing from the library can never silently host a channel.
  2. On success it writes `manifest_json` and a fresh `updated_at` and returns the parsed manifest.
  3. `serveHostedChannelManifest({ channelId, token, ifNoneMatch })` trims the id, treats an empty id as no channel, loads the hosted manifest, and hands the decision to core `serveChannelManifest` with `isInviteAllowed: (token) => hasActiveInvite(channelId, token)`.
  4. The order is the point of the file: an invite-only channel is authorized against the hashed allowlist before any content or conditional handling, so a 304 cannot confirm a channel's existence to a caller without a valid invite.
  5. The manifest body, ETag and conditional handling come from core; the module owns the order and the two lookups.
  6. Both hosts import this one function (`apps/web/src/server/handlers/share-channels/manifest-route.ts` and `apps/server/src/routes/share-channels.ts`), so the two cannot drift.
  7. The module sits in the package root rather than `repos/` because both hosts import it, and `packages/db/src/index.ts` re-exports it.
- **Data:** `share_channel_manifests` (`channel_id`, `manifest_json`, `updated_at`), `share_channel_invites` (read through `hasActiveInvite`).
- **API and events:** `GET /share/channels/<id>/manifest` on both hosts; the web route is `apps/web/src/server/handlers/share-channels/manifest-route.ts`. The route's `host-publish` action reaches `setHostedChannelManifest`.
- **UI:** `apps/web/app/shared/detail/page.tsx` through `apps/web/src/components/share/api.ts` fetches the manifest; nothing in the app renders the replacement directly.
- **Repo placement:** `packages/db/src/repos/share-channel-host.ts` (`setHostedChannelManifest`); `packages/db/src/share-channel-serve.ts` (`serveHostedChannelManifest`).
- **Dependencies:** DBR-153 (`hasActiveInvite`), DBR-154 (the serve entry), `serveChannelManifest` in `packages/core/src`.
- **Acceptance:**
  - [ ] Replacing the manifest of a channel that is not hosted answers the error and writes nothing.
  - [ ] Replacing the manifest of a hosted channel changes `manifest_json` and `updated_at`.
  - [ ] A request without a valid invite to an invite-only channel gets no manifest content and no 304.
  - [ ] Both hosts answer the same ETag for the same channel.
- **Test plan:** `apps/web/tests/share-channels-manifest-route.test.ts`, `share-channels-host-guard.test.ts`, `share-channels-db-actions.test.ts`.
- **Sources:** `packages/db/src/repos/share-channel-host.ts` lines 40 to 57 (read); `packages/db/src/share-channel-serve.ts` (read in full); `apps/web/src/server/handlers/share-channels/route.ts` line 524 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the manifest body is core's; nothing here is direction-specific.
