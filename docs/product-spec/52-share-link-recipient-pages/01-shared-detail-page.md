# 52.1 Shared channel detail page

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/shared/detail/page.tsx` (236 lines, read in full). Share channels, manifests and subscriptions are owned as baseline by folder 09 and policy by folder 11; this file covers only the recipient-facing page, which no existing entry describes.

### SLK-101 Channel detail: query-param route and the dual-source load

- **Parent / sub-features:** area 52 share-link recipient pages. Children SLK-102..104.
- **What it does:** `/shared/detail?channelId=<id>` renders one shared channel: its manifest badges, current items and full version history. The page first asks this host for the channel, then falls back to the browser's own subscription copies, so both hosted and merely-followed channels open here.
- **Rules and edge cases:**
  1. The id is a query parameter, not a route segment, because the native apps ship a static export that cannot pre-render runtime ids (the same convention as `/tasks/projects/detail`); the page sits behind a Suspense boundary with a null fallback.
  2. Load order is hosted first: `POST /api/share-channels` with `action: 'host-get'`; only when that fails or returns no manifest does the page read `localStorage` key `lh-share-channels-v1` and match `manifest.channelId` in the stored subscriptions.
  3. Three terminal states: no id at all ("No channel id was given."), neither hosted nor subscribed ("This channel is neither hosted here nor in your subscriptions."), or loaded. Malformed stored JSON is swallowed and treated as no subscription.
  4. The not-found and no-id states render the "Channel not found" header, a warning Callout with the reason and a link back to `/shared`; loading shows a plain "Loading…" line, no skeleton.
  5. The load effect is cancellation-safe (`cancelled` flag) and re-runs only when the channel id changes.
  6. The badge row states the channel type, visibility, current version, and the source: "hosted here" or a local-version Badge that turns warning-toned when the local copy is behind the manifest's current version.
- **Data:** `Manifest` (channelId, type, title, description, authorHandle, visibility link|invite, createdAt, currentVersion, versions with items and checksum); stored `LocalSubscription` adds `localVersion`.
- **API and events:** `POST /api/share-channels` action `host-get`.
- **UI:** `PageHeader`, badge row, two Panels and the back link; `data-testid="channel-detail"`.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx` (`ChannelDetail`, load effect lines 72 to 116).
- **Dependencies:** SLK-102; folder 09 baseline for channels; 11-permissions-security for invite policy.
- **Acceptance:**
  - [ ] A hosted channel loads without touching localStorage.
  - [ ] A subscribed-only channel shows the local-version Badge, warning-toned when behind.
  - [ ] A corrupt `lh-share-channels-v1` value lands on the not-found state, not a crash.
- **Test plan:** component test with a mocked `apiSend` and seeded localStorage for the three source paths.
- **Sources:** repo verified at 6324989: `apps/web/app/shared/detail/page.tsx` (dual-source load lines 72 to 116, states lines 118 to 143, badge row lines 150 to 162).
- **Baseline:** [x] implemented: the page ships.
- **Arabic and RTL:** the channel title, description and author handle render in their own script; state copy is English literals.

### SLK-102 Items panel and client-side version diff

- **Parent / sub-features:** SLK-101. Children: none.
- **What it does:** The current version's items render as a capped list with a title and a content preview, and the version history lists every published version newest-first with an added / removed / changed summary computed in the browser, each version expandable to its own item list.
- **Rules and edge cases:**
  1. An item's title is the first non-empty string among `front`, `title`, `name`, `question`, cut at 120 chars, else "(untitled item)"; the preview joins the first four string fields as `key: value` pairs cut at 60 chars each.
  2. The current-items Panel shows at most 100 items and then a "Showing the first 100 of N items" note.
  3. Version rows render newest-first by reversing the array; each row shows the version, "(current)" when applicable, the publish date cut to its date part, the changelog or "no changelog", and the first 8 chars of the checksum as a Badge.
  4. Added / removed / changed counts are computed on the client per row: added and removed by id-set difference against the previous version, changed by `JSON.stringify` comparison of the same id's content. The first version reports removed as 0.
  5. Expanding a version lists up to 50 of its items with title and revision, then a "...and N more" line; toggling the same version collapses it (`data-testid="version-toggle-N"`).
  6. The diff is presentational only: the authoritative version content and checksums come from the manifest; no server diff endpoint is called from this page.
- **Data:** the manifest's `versions[].items` (`id`, `content`, `revision`).
- **API and events:** none beyond SLK-101's load.
- **UI:** "Current items (N)" and "Version history (N)" Panels.
- **Repo placement:** `apps/web/app/shared/detail/page.tsx` (items Panel lines 164 to 185, version history lines 187 to 231, `itemTitle` and `itemPreview` lines 44 to 55).
- **Dependencies:** SLK-101.
- **Acceptance:**
  - [ ] A version with one edited item reports ~1 with +0 / -0.
  - [ ] The 101st current item is not rendered and the note appears.
  - [ ] Expanding a version shows at most 50 items with the remainder note.
- **Test plan:** component test with a canned two-version manifest: assert the diff counts, caps and expand cycle.
- **Sources:** repo verified at 6324989: `apps/web/app/shared/detail/page.tsx` (diff computation lines 192 to 201, caps lines 171 and 216 to 221).
- **Baseline:** [x] implemented: both Panels ship.
- **Arabic and RTL:** item titles and previews keep the direction of their own script; the + / - / ~ diff markers are symbols.
