# 05.25 Embed providers and safety

Embedding outside content in a page: which providers are allowed, how a link becomes an embed, sandboxing, privacy, and failure states. KNW-100 owns the embed block; this file owns the provider list and safety rules. No tracking script is loaded without a click.

Research: `../research/notion-inventory-02-blocks.md` (embed and bookmark blocks), `../research/appflowy-inventory-01-editor-blocks.md` (embed handling), `../research/obsidian-inventory-11-editing-syntax.md` (embedded content). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No embed block for outside content exists. Links render as plain links.

### KNW-390 [ ] Provider allowlist

- **Parent / sub-features:** parent KNW-100. Children .1 list, .2 add, .3 default.
- **What it does:** Only providers on a list can render as live embeds.
- **Rules and edge cases:**
  1. The list is a data file with provider name, host patterns, embed address template and allowed sandbox flags.
  2. The first list holds video, audio, map, slide and code snippet providers that are free to embed, each marked with its terms link.
  3. A host not on the list renders as a bookmark card, never a frame.
  4. An admin can add a host to the workspace list with a typed confirm that names the host.
  5. An added host must use https.
  6. A host can be removed at once and its embeds fall back to bookmark cards.
  7. The list is shown in settings with the count of embeds per host.
  8. No wildcard that matches an entire top level domain is accepted.
- **Data:** `embed_hosts(workspace_id, host, added_by, added_at)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/settings/embed-hosts`; emits `embed.host.added`.
- **UI:** a host list.
- **Repo placement:** `packages/core/src/embeds/providers.ts` (new).
- **Dependencies:** KNW-100.
- **Acceptance:**
  - [ ] Unlisted hosts become bookmarks.
  - [ ] Only https.
  - [ ] TLD wildcards are refused.
- **Test plan:** host matching tests; wildcard test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Host names are shown left to right.

### KNW-391 [ ] Click to load

- **Parent / sub-features:** parent KNW-100. Children .1 placeholder, .2 consent, .3 remember.
- **What it does:** An embed loads only after the person clicks it.
- **Rules and edge cases:**
  1. Before loading a frame shows a placeholder with the title, host and a Load button.
  2. The placeholder fetches no content from the provider, so no request leaves for it.
  3. A choice to always load this host for this person is offered once per host.
  4. The always choice can be reversed in settings.
  5. Reading in a published page also uses click to load.
  6. Click to load is on for all hosts by default.
  7. The load button has an accessible name that includes the host.
  8. Print shows the placeholder, never the embed.
- **Data:** `user_embed_consent(user_id, host)`. New migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a placeholder.
- **Repo placement:** `apps/web/src/components/embeds/EmbedPlaceholder.tsx` (new).
- **Dependencies:** KNW-390.
- **Acceptance:**
  - [ ] No request before click.
  - [ ] Consent is reversible.
  - [ ] Print shows the placeholder.
- **Test plan:** network spy test; consent test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Placeholder text is translated.

### KNW-392 [ ] Frame sandbox and headers

- **Parent / sub-features:** parent KNW-100. Children .1 sandbox, .2 permissions, .3 csp.
- **What it does:** Embedded frames run with the least power they need.
- **Rules and edge cases:**
  1. Every frame uses the sandbox attribute with only the flags listed for its provider.
  2. Scripts are allowed only where the provider requires them, and same origin is never combined with scripts for a third party host.
  3. Top navigation by the frame is never allowed.
  4. Camera, microphone and geolocation permission policy is denied to every frame.
  5. The page content security policy lists the allowed frame sources from the allowlist only.
  6. The referrer policy for frames is origin only.
  7. Frames are lazy loaded and given a title attribute from the block title.
  8. A frame that tries a blocked action shows a failure state, not a broken box.
- **Data:** none.
- **API and events:** response headers.
- **UI:** frames.
- **Repo placement:** `apps/web/src/lib/csp.ts` (new).
- **Dependencies:** KNW-390.
- **Acceptance:**
  - [ ] No top navigation.
  - [ ] No camera or mic.
  - [ ] CSP matches the list.
- **Test plan:** header test; sandbox attribute test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Frame titles are translated.

### KNW-393 [ ] Bookmark card

- **Parent / sub-features:** parent KNW-100. Children .1 fetch, .2 fields, .3 refresh.
- **What it does:** Any web address can become a card with title, description and image.
- **Rules and edge cases:**
  1. The server fetches the address, never the browser, with a timeout of 5 seconds and a size cap of 1 MB.
  2. Only http and https are fetched, and private and loopback addresses are refused.
  3. Redirects are followed up to 3 times and each hop is checked against the same address rules.
  4. The card stores title, description up to 300 characters, host and an image copy up to 1 MB.
  5. The image is proxied or copied so the reader does not contact the site.
  6. A refresh action refetches and shows what changed.
  7. A failed fetch shows the host and address and a retry.
  8. Cards respect robots meta noindex hints by not storing the description.
- **Data:** `bookmarks_cache(url_hash, title, description, image_blob, fetched_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/bookmarks/fetch`; emits `bookmark.fetched`.
- **UI:** a card.
- **Repo placement:** `apps/web/src/app/api/bookmarks/fetch/route.ts` (new).
- **Dependencies:** KNW-100.
- **Acceptance:**
  - [ ] Private addresses are refused.
  - [ ] Redirects are checked.
  - [ ] Images are copied.
- **Test plan:** SSRF fixtures; redirect test; size test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Card text keeps its page direction.

### KNW-394 [ ] Embed sizing and fallback

- **Parent / sub-features:** parent KNW-100. Children .1 size, .2 aspect, .3 fail.
- **What it does:** An embed has a clear size and a clear failure state.
- **Rules and edge cases:**
  1. Width is the column width; height uses the provider aspect ratio or a fixed height from 200 to 1200 px.
  2. A resize handle changes height in steps of 10 px and stores it on the block.
  3. On narrow screens embeds scale by aspect ratio and keep a minimum height of 180 px.
  4. A failed load shows the card with the address and a Open in new tab link.
  5. A provider timing out after 10 seconds shows the failure state.
  6. An embed in an export is replaced by the card with the address.
  7. Embed titles and captions are optional, with the caption limited to 200 characters.
  8. Captions are included in exports.
- **Data:** `blocks.embed_json`.
- **API and events:** part of block patch.
- **UI:** a resize handle and caption.
- **Repo placement:** `apps/web/src/components/embeds/EmbedFrame.tsx` (new).
- **Dependencies:** KNW-390, KNW-391.
- **Acceptance:**
  - [ ] Min height is 180 px.
  - [ ] Fail shows a link.
  - [ ] Exports use the card.
- **Test plan:** resize test; timeout test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Captions keep their direction.

### KNW-395 [ ] Privacy log of embeds

- **Parent / sub-features:** parent KNW-100. Children .1 list, .2 audit, .3 clear.
- **What it does:** A page and a workspace can list which outside hosts its embeds contact.
- **Rules and edge cases:**
  1. A page panel lists each embed host and whether it has been loaded this session.
  2. A workspace report lists hosts by count of embeds and of loads, from local counters only.
  3. No visitor identity is stored in the counters.
  4. Loads are counted without storing which person loaded.
  5. The report can be exported as CSV.
  6. Counters reset on request.
  7. The report is visible to admins.
  8. The page panel is visible to editors.
- **Data:** `embed_counters(workspace_id, host, embeds, loads)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/embeds/report`.
- **UI:** a report.
- **Repo placement:** `apps/web/src/components/settings/EmbedReport.tsx` (new).
- **Dependencies:** KNW-390.
- **Acceptance:**
  - [ ] No identity stored.
  - [ ] Reset works.
  - [ ] Admins only for the workspace report.
- **Test plan:** counter test; role test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our safety rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark.
