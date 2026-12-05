# 17. Capture: web clipper, quick capture, share extension, email-in, OCR and voice

**Status:** reachable - `apps/web/app/ingest/page.tsx` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. Research input: `../research/gap5-templates-clipping-capture-v2.md` (provisional, dated, overlap notes inside), `../research/obsidian-inventory-14-web-clipper.md` (docs only, nothing run), `../research/evernote-inventory-01-notes.md` (docs only), `../research/google-keep-inventory-04.md` (docs only), `../research/apple-notes-inventory-05.md` (docs only). Every entry is a test for our design. Competitor behavior is cited as an idea only and never asserted as parity.

## 17.0 What the repo has today

- `apps/extension` exists with `src/manifest.json`, `src/service-worker.ts`, `src/capture.ts`, `src/popup.ts`, `src/state.ts`, `src/sync.ts`, `src/friction.ts`, `src/popup.html` and `src/blocked.html`. Read them before changing behavior; this spec describes the target, not the current extension.
- `packages/core/src/ingest.ts` holds `extractArticleFromHtml`, `htmlFragmentToMarkdown`, `extractEpubBytes`, YouTube caption extraction and `extractSurveyHeadings`. `packages/core/src/html-scan.ts` holds the bounded HTML scanner with `MAX_ARTICLE_HTML_CHARS` (8 MB) and `MAX_CHAPTER_HTML_CHARS` (4 MB).
- `apps/web/app/ingest/page.tsx` is the Universal Ingest studio, which turns a transcript, paper, code or notes into review cards.
- `packages/core/src/reading.ts` holds reading sources, highlight candidates, highlight triage and resurfacing.
- Native share targets, email-in, OCR and voice capture are not built on main as far as the code search shows.

### CLP-001 Clip destination with a remembered choice

- **Parent / sub-features:** CLP-000 clipper. Children CLP-002 modes, CLP-003 database target, CLP-004 properties at clip time.
- **What it does:** The clipper saves the current page into a chosen destination: a page, a database, or the inbox. The destination list is searchable, shows recent destinations first, and remembers the last choice per site.
- **Rules and edge cases:**
  1. The destination picker opens focused, and typing filters by title and by path.
  2. The last destination is preselected; a per-site memory overrides it when the user clipped that site before.
  3. A destination that was deleted since the last clip is dropped from the memory with a one-line notice.
  4. Clipping to the inbox needs no destination choice and is one action.
  5. A destination the account cannot write to is shown disabled with the reason.
  6. The picker is keyboard operable and announces the selected destination on open.
- **Data:** `clip_memory(user_id, site, destination_type, destination_id, updated_at)` in migration `040` (placeholder).
- **API and events:** `GET /api/clip/destinations?q=`, `POST /api/clip` with `{url, mode, destination}`; event `capture.clipped`.
- **UI:** extension popup with a search field, a destination list and a mode row. States: loading, empty, no destinations, error with retry.
- **Repo placement:** extension popup `apps/extension/src/popup.ts` (existing), core `packages/core/src/capture/destinations.ts` (new), handler `apps/web/src/server/handlers/clip/route.ts` (new), tests `packages/core/tests/clip-destinations.test.ts` (new).
- **Dependencies:** CLP-002, CLP-005, area 04 pages.
- **Acceptance:**
  - [ ] The last destination is preselected.
  - [ ] A per-site memory wins over the last destination.
  - [ ] A deleted destination is dropped with a notice.
  - [ ] The picker is fully keyboard operable.
- **Test plan:** unit on the memory resolver, extension test with a stubbed API, manual with three sites.
- **Sources:** our design; destination selection as a capture step appears in `../research/gap5-templates-clipping-capture-v2.md` section 1 (Capacities) as an idea only.
- **Baseline:** `[x]` the destination memory, the site override, the dropped memory notice, the inbox one action, the filter, the recency order and the picker announcement are pure functions in `packages/core/src/capture/destinations.ts`, covered by `packages/core/tests/clip-capture.test.ts`; the popup still renders its own list, so wiring the resolver into it is `[ ]`.
- **Arabic and RTL:** the popup mirrors in RTL, the destination path renders with its own direction, and the search field accepts Arabic titles.

### CLP-002 Clip modes and their fidelity contract

- **Parent / sub-features:** CLP-001.
- **What it does:** Five modes: full article in reader view, simplified text, selection only, visible screenshot, bookmark only. Each mode has a stated fidelity contract and a preview before saving.
- **Rules and edge cases:**
  1. Full article uses `extractArticleFromHtml` from `packages/core/src/ingest.ts` and keeps headings, lists, quotes, code blocks and image references.
  2. Simplified text drops images, tables and footnotes and keeps paragraphs and headings.
  3. Selection only clips the current selection, and when the selection is empty the mode is disabled with a reason.
  4. Screenshot captures the visible viewport only, at device pixel ratio capped at 2, and says "visible area" in the preview.
  5. Bookmark only saves title, URL, site name and description.
  6. Every mode has a fixture page and an expected output file in the test suite; a change to extraction updates the fixture in the same change.
- **Data:** `clips(id, url, mode, title, body_markdown, image_refs, created_at)` in migration `040` (placeholder).
- **API and events:** `POST /api/clip` with `mode`; event `capture.clipped` carries the mode.
- **UI:** mode row in the popup, preview panel with the first 20 lines of the result and a word count.
- **Repo placement:** `packages/core/src/ingest.ts` (existing), `packages/core/src/capture/modes.ts` (new), extension `apps/extension/src/capture.ts` (existing), tests `packages/core/tests/clip-modes.test.ts` (new) with fixtures under `packages/core/tests/fixtures/clip/` (new).
- **Dependencies:** CLP-006, PRF-004.
- **Acceptance:**
  - [ ] Each mode has a fixture and an expected output.
  - [ ] Empty selection disables selection mode with a reason.
  - [ ] Screenshot mode states it captures the visible area only.
  - [ ] Simplified text drops tables and footnotes.
- **Test plan:** fixture comparison test per mode, manual on three real sites, visual check of the screenshot mode.
- **Sources:** our design; reader view and highlighter mechanics are described in `../research/obsidian-inventory-14-web-clipper.md` sections 3 and 5 (docs only, nothing run) as an idea input.
- **Baseline:** `[x]` the five modes and their keep and drop contract, the empty selection refusal, the screenshot cap and note, the twenty line preview with a word count and the bookmark fields are in `packages/core/src/capture/modes.ts`; `extractArticleFromHtml` still does the extraction and the per mode fixtures are `[ ]`.
- **Arabic and RTL:** an Arabic article keeps paragraph direction, the preview mirrors, and mixed direction lines keep their runs.

### CLP-003 Clip into a database row

- **Parent / sub-features:** CLP-001, area 03.
- **What it does:** Clipping into a database creates a row, writes the source URL to a URL property (creating the property if the database has none), and fills clip date and site name.
- **Rules and edge cases:**
  1. The URL property is chosen by name match first, then by type; the choice is remembered per database.
  2. Clipping the same URL into the same database twice asks: open the row, add another row, or update the existing row.
  3. A required property with no default blocks the clip and the popup says which property is missing.
  4. The clip date is stored as a date property in the user's calendar setting (see ARS-008).
  5. A clip from a local file has no URL and leaves the URL property empty rather than writing a file path.
  6. A database with a read-only view still accepts a row; a database the user cannot write shows the reason.
- **Data:** row write through the existing database tables; `clip_database_map(database_id, url_property_id)` in migration `040` (placeholder).
- **API and events:** `POST /api/databases/:id/rows` reused; event `database.row.created` with source `clip`.
- **UI:** property confirmation sheet before the first clip into a database, then a one-line summary.
- **Repo placement:** `packages/core/src/capture/database-target.ts` (new), handler `apps/web/src/server/handlers/clip/database/route.ts` (new), tests `packages/core/tests/clip-database.test.ts` (new).
- **Dependencies:** area 03 properties, CLP-007.
- **Acceptance:**
  - [ ] The URL property is detected or created.
  - [ ] A duplicate URL offers the three choices.
  - [ ] A missing required property blocks with a named reason.
  - [ ] A local file clip leaves the URL empty.
- **Test plan:** unit on property matching, handler test with a required property, manual against a real database.
- **Sources:** our design; property autofill at capture appears in `../research/gap5-templates-clipping-capture-v2.md` section 2 (Tana) as an idea only.
- **Baseline:** `[x]` the URL property lookup by remembered id then name then type, the three duplicate choices, the blocking required property and the local file rule are in `packages/core/src/capture/database-target.ts`; the row write itself is still the existing database handler.
- **Arabic and RTL:** property names and values are rendered in the database direction; a URL value stays LTR.

### CLP-004 Tags and properties set at clip time

- **Parent / sub-features:** CLP-001, CLP-003.
- **What it does:** Before saving, the user can add tags and set properties. The popup shows only the properties the destination supports, and it never invents a field.
- **Rules and edge cases:**
  1. Tags autocomplete from existing tags and create a new tag only on an explicit confirm.
  2. A property the destination type does not support is not shown, with no greyed placeholder.
  3. A select property offers its options; a number property validates on blur.
  4. The last used tag set for a site is offered as one tap when the site was clipped before.
  5. A tag with a slash creates a nested tag only when nested tags are enabled in settings.
  6. Clearing a tag before save removes it from the pending clip only, never from other items.
- **Data:** pending clip payload in extension state, then the created row or page.
- **API and events:** part of `POST /api/clip` payload.
- **UI:** tag input and property list in the popup, collapsed by default to keep the popup short.
- **Repo placement:** `apps/extension/src/popup.ts` (existing), `packages/core/src/capture/properties.ts` (new), tests `packages/core/tests/clip-properties.test.ts` (new).
- **Dependencies:** CLP-003, area 03.
- **Acceptance:**
  - [ ] Unsupported properties are not shown.
  - [ ] A new tag needs a confirm.
  - [ ] The site tag set is offered on a repeat clip.
  - [ ] Clearing a tag does not touch existing items.
- **Test plan:** unit on the property filter, manual with three destination types.
- **Sources:** our design; per-site defaults are an idea from `../research/gap5-templates-clipping-capture-v2.md` section 10 (scoped notes) only.
- **Baseline:** `[x]` the per destination property filter, tag resolution with a confirm, nested tag gating, select options, number validation, the per site tag set and pending only clearing are in `packages/core/src/capture/properties.ts`; the popup editor is `[ ]`.
- **Arabic and RTL:** tag chips mirror, the property label is translated, and a numeric value uses locale digits.

### CLP-005 Preview, parse failure and bookmark fallback

- **Parent / sub-features:** CLP-001.
- **What it does:** What the clipper does today when a page cannot be read, and the preview and fallback the spec wants. Today the extension never reads the page: it sends the URL and the server fetches it.
- **Rules and edge cases:**
  1. Verified in `capture.ts`: `buildReaderIngest(url, title)` returns a request `{mode: 'url', url, title?}` for `POST /api/reading/ingest`, or null for a non http(s) target (chrome://, file://); the title is trimmed and cut to 300 characters; no page text, selection or html is sent.
  2. Verified: so the clip is a server side fetch of the URL: a page behind a login, a paywall or a client side render is fetched as an anonymous visitor would see it, and the extension cannot know what the user saw; rule 5 of the old text ('clips only what is rendered') is wrong for the current design and is replaced by this one: the clip says 'Saved from the public page, not from what you see'.
  3. Verified limits: the ingest route caps an article download at 5 MiB (5 * 1024 * 1024 bytes, route line 21) and the scanner constant `MAX_ARTICLE_HTML_CHARS` is 8 MiB of characters (html-scan line 23); the two numbers differ, so the 5 MiB route cap is the one a clip hits first, and the old rule 4 ('8 MB') is wrong for clips. Rule: tell the user 'over 5 MB' for clips.
  4. Verified in the service worker (earlier read): failures are silent; the context menu handler returns without any notice when no backend answers 2xx or a request fails.
  5. Verified: `sendToFirst` tries `http://127.0.0.1:<port>` then `http://localhost:3000` and returns the first 2xx; a 4xx or 5xx from the first base moves on to the second, so a validation error is retried against a different server and the real reason (for example a 422 'under 40 characters') is lost.
  6. Rule: the extension shows one result per click through a badge or notification: 'Saved to Reader', 'Saved as bookmark only: page could not be read', or 'Not saved: no Learning HUB running'; the server reply (422 too short, 413 too large) is mapped to words.
  7. Rule: a 422 or 413 is not retried on the next base; only network errors and 5xx are.
  8. Rule: the preview step needs page text, so it is only possible if the extension reads the page (new permission, see CLP-011); until then the 'preview' is the title and URL with the note that the server will fetch the page.
  9. Rule: when the server cannot extract (under 40 characters of text gives 422, verified earlier), the extension offers 'Save as bookmark only' using the title and URL.
- **Data:** Request `{mode:'url', url, title?}`; no new stored data; proposed local `lastClipResult {at, url, outcome}` for the badge.
- **API and events:** `POST /api/reading/ingest` (exists); `buildReaderIngest`, `sendToFirst` (exist).
- **UI:** Badge or notification per click with the outcome words; no preview panel yet.
- **Repo placement:** `packages/core/src/ingest.ts` (existing), `packages/core/src/capture/preview.ts` (new), extension `apps/extension/src/capture.ts` (existing), tests `packages/core/tests/clip-fallback.test.ts` (new).
- **Dependencies:** CLP-002, CLP-006.
- **Acceptance:**
  - [ ] A chrome:// page gives no request and the message 'Cannot save this page type'.
  - [ ] A 422 reply gives 'Could not read this page' and is not retried on the second base.
  - [ ] A 5xx on the first base retries on the second.
  - [ ] A page of 6 MB gives 'Page too large (over 5 MB)'.
  - [ ] Every click ends in one visible message.
- **Test plan:** Tests (extend `apps/extension/tests/capture.test.ts` by names; its current cases were not read here): `ingest_request_null_for_chrome_url`, `ingest_request_null_for_file_url`, `title_cut_at_300`, `title_blank_omitted`, `send_first_stops_on_422` (fails today: it moves on), `send_first_retries_on_network_error`, `send_first_retries_on_503`, `outcome_text_for_422`, `outcome_text_for_413`, `outcome_text_for_no_backend`, `limit_text_names_5_mb`, `no_page_text_in_request_body` (documents the design).
- **Sources:** `apps/extension/src/manifest.json`, `apps/extension/src/capture.ts`, `apps/extension/src/service-worker.ts` (lines 100 to 177), `packages/core/src/html-scan.ts` (line 23), `apps/web/src/server/handlers/reading/ingest/route.ts` (line 21 and 100).
- **Baseline:** `[x]` the url request builder, the 300 character title, the 5 MiB limit, the outcome per reply, the no retry on 422 and 413 rule, the retry on 5xx and network errors, the public page note and the placeholder preview are in `packages/core/src/capture/preview.ts`; the badge that shows the outcome is `[ ]`, and the old 8 MB wording is corrected here.
- **Arabic and RTL:** Outcome texts need Arabic; titles keep their own direction.

### CLP-006 Sanitization of clipped HTML

- **Parent / sub-features:** CLP-002, area 11.
- **What it does:** Clipped HTML is sanitized before storage with the same scanner as imports: scripts, event handlers, forms, iframes, tracking pixels and inline styles that position content are removed.
- **Rules and edge cases:**
  1. The sanitizer runs on the extracted fragment, not on the live page.
  2. A removed element is counted, and a clip that lost more than 20 percent of its nodes shows a notice (proposal).
  3. Images are fetched through the pinned fetch policy or kept as references with a stated retention; no image request goes to the page's tracker.
  4. A data URL image is stored only when it is under 512 KB.
  5. Links keep their target URL but lose tracking parameters, using the same normalizer as CLP-007.
  6. The sanitizer is the only path to storage; a test fails if a clip path bypasses it.
- **Data:** stored markdown plus image references with `retention` field.
- **API and events:** event `capture.sanitized` with removed element counts.
- **UI:** notice line in the preview when nodes were removed.
- **Repo placement:** `packages/core/src/html-scan.ts` (existing), `packages/core/src/capture/sanitize.ts` (new), tests `packages/core/tests/clip-sanitize.test.ts` (new).
- **Dependencies:** area 11 PRM-071, CLP-002.
- **Acceptance:**
  - [ ] Script, form and iframe nodes never reach storage.
  - [ ] Tracking parameters are stripped from links.
  - [ ] No clip path bypasses the sanitizer.
  - [ ] A large removal shows a notice.
- **Test plan:** fixture with hostile markup, assertion that no script node exists in the stored body, manual with an ad-heavy page.
- **Sources:** our design; the existing scanner in `packages/core/src/html-scan.ts` is the anchor.
- **Baseline:** `[x]` the allow list, the dropped tag list, event handler and positioning style removal, the tracking pixel rule, the data url cap, link normalization and the removal notice are in `packages/core/src/capture/sanitize.ts`; the scanner still produces the nodes and no clip path reaches storage yet, so the bypass test waits for the storage path.
- **Arabic and RTL:** sanitization preserves `dir` and `lang` attributes on kept elements.

### CLP-007 Duplicate detection and URL normalization

- **Parent / sub-features:** CLP-001.
- **What it does:** Clipping a URL that is already saved asks what to do: open, add a second clip, or update the existing one. URLs are normalized before comparison.
- **Rules and edge cases:**
  1. Normalization lowercases the host, removes a default port, removes tracking parameters from a fixed list, sorts remaining parameters, and keeps the fragment only when it starts with `#` and is not `#top`.
  2. A URL that differs only by normalization is treated as the same page.
  3. A canonical link in the page head wins over the address bar when the user accepts it (setting, default on).
  4. Updating an existing clip keeps its tags and replaces the body only after a preview.
  5. The duplicate check is a local lookup first, then a server lookup, and never blocks the save for more than 300 ms.
  6. A duplicate found after save is reported in the inbox as a suggestion, not merged automatically.
- **Data:** URL index on the stored clip URL and normalized form; `clips.url_normalized` column in migration `040` (placeholder).
- **API and events:** `GET /api/clip/exists?url=`; event `capture.duplicate.found`.
- **UI:** duplicate sheet with three buttons and a preview of the existing item.
- **Repo placement:** `packages/core/src/capture/url-normalize.ts` (new), handler `apps/web/src/server/handlers/clip/exists/route.ts` (new), tests `packages/core/tests/url-normalize.test.ts` (new).
- **Dependencies:** CLP-003.
- **Acceptance:**
  - [ ] Tracking parameters are removed by the fixed list.
  - [ ] A normalized duplicate is detected.
  - [ ] Update keeps existing tags.
  - [ ] The check never blocks over 300 ms.
- **Test plan:** unit over 20 URL fixtures, handler test, manual with a link that has `utm_` parameters.
- **Sources:** our design.
- **Baseline:** `[x]` normalization, the tracking list, parameter sorting, the fragment rule, the same page check, the canonical preference, the update plan, the late duplicate suggestion and the local first order are in `packages/core/src/capture/url-normalize.ts`; the 300 ms budget is a constant here and the handler that enforces it is `[ ]`.
- **Arabic and RTL:** Arabic URLs are percent encoded and compared in their encoded form; the display shows the decoded form with its own direction.

### CLP-008 Highlight and annotate on the live page

- **Parent / sub-features:** CLP-002, area 18.
- **What it does:** The user highlights text on the live page, optionally adds a note, and the highlight is stored with a text anchor that survives small page changes.
- **Rules and edge cases:**
  1. The anchor stores the exact quote, 32 characters before and after, and the block path.
  2. On a revisit, the anchor is resolved by exact quote first, then by prefix and suffix, then marked detached.
  3. A detached highlight keeps its text and shows "page changed" instead of a wrong position.
  4. Highlights from the same page are grouped under one source item.
  5. A highlight can become a flashcard draft through the ingest path.
  6. The highlighter works without the popup open and shows a count badge.
- **Data:** `highlights(id, source_url, quote, prefix, suffix, note, color, created_at, state)` in migration `040` (placeholder).
- **API and events:** `POST /api/highlights`, event `highlight.created`.
- **UI:** selection toolbar with highlight colors and a note action; detached state in the source view.
- **Repo placement:** extension `apps/extension/src/capture.ts` (existing), core `packages/core/src/annotations/layer.ts` (existing), page `apps/web/app/sources/[id]/page.tsx` (new), tests `packages/core/tests/highlight-anchor.test.ts` (new).
- **Dependencies:** CLP-002, area 18 ANN entries.
- **Acceptance:**
  - [ ] A highlight resolves after a small page change.
  - [ ] A detached highlight keeps its text.
  - [ ] Highlights group under one source item.
  - [ ] A highlight can become a card draft.
- **Test plan:** unit with three page-change fixtures, manual on a news site that updates, e2e of the card draft.
- **Sources:** our design; highlighter behavior is described in `../research/obsidian-inventory-14-web-clipper.md` section 4 (docs only) as an idea.
- **Baseline:** `[x]` highlights are the area 18 annotation layer, not a capture module: anchors that resolve by quote then context and mark a detached state are `packages/core/src/anchors/index.ts` and `packages/core/src/annotations/layer.ts`, grouping and card drafts are `packages/core/src/annotations/export.ts` and `filter.ts`. `capture/anchor.ts` was a second implementation of the same rule and was deleted. The in page toolbar is `[ ]`.
- **Arabic and RTL:** anchors store the quote as written, so Arabic shaping does not change the match; the note field follows content direction.

### CLP-009 Paywalled and signed-in pages

- **Parent / sub-features:** CLP-002, area 11.
- **What it does:** The clipper saves only what the user's browser already displays. It never sends cookies, session tokens or credentials to our servers, and it says when it clipped a partial page.
- **Rules and edge cases:**
  1. Extraction runs in the page context and the result is sent, not the page's cookies or headers.
  2. A page that renders a paywall banner clips the visible text and adds a "partial" label.
  3. The clipper does not attempt to bypass a paywall, a login wall or a captcha, and it says so in the popup.
  4. A page with `noarchive` or `noindex` metadata is still clipped when the user asks, with a note in the item.
  5. The extension never requests host permissions for all sites by default; active tab access is the default and the install screen says so.
- **Data:** `clips.partial` boolean and `clips.note`.
- **API and events:** none beyond the clip request.
- **UI:** partial label on the item and a popup line naming the reason.
- **Repo placement:** `apps/extension/src/capture.ts` (existing), `apps/extension/src/manifest.json` (existing), tests `apps/extension/tests/paywall.test.ts` (new).
- **Dependencies:** area 11 PRM-061, CLP-006.
- **Acceptance:**
  - [ ] No cookie or header is sent with a clip.
  - [ ] A paywalled page is labeled partial.
  - [ ] The clipper never attempts a bypass.
  - [ ] Default permissions are active tab only.
- **Test plan:** request inspection test, manual on a paywalled site, manifest assertion in a test.
- **Sources:** our design; the extension manifest is verified code.
- **Baseline:** `[x]` the forbidden request fields, the paywall markers and partial labels, the no bypass rule, the wall notice, the archive opt out note and the active tab default are in `packages/core/src/capture/page-policy.ts`; the manifest is unchanged by this PR and the popup copy is `[ ]`.
- **Arabic and RTL:** the partial note is translated and the page title keeps its direction.

### CLP-010 Offline clip queue

- **Parent / sub-features:** CLP-001, area 12.
- **What it does:** A clip made while offline is stored in the extension and sent when the connection returns, with a visible queue and a per-item state.
- **Rules and edge cases:**
  1. The queue holds at most 50 items and 10 MB (proposal); the oldest item is reported, not silently dropped.
  2. Each item shows pending, sending, sent or failed with a reason.
  3. A failed item can be retried or deleted individually.
  4. The queue survives a browser restart.
  5. A clip that becomes a duplicate while queued goes through the duplicate path when it is sent.
  6. The queue never blocks a new clip.
- **Data:** extension storage queue with the clip payload and timestamps.
- **API and events:** service worker sync; event `capture.queued`.
- **UI:** queue list in the popup with a count badge.
- **Repo placement:** `apps/extension/src/state.ts` (existing), `apps/extension/src/sync.ts` (existing), tests `apps/extension/tests/clip-queue.test.ts` (new).
- **Dependencies:** CLP-007.
- **Acceptance:**
  - [ ] A queued clip is sent when the connection returns.
  - [ ] The queue survives a restart.
  - [ ] A failed item retries alone.
  - [ ] The size cap reports the oldest item.
- **Test plan:** extension test with the network stubbed offline, manual with the network toggled.
- **Sources:** our design; the existing `state.ts` and `sync.ts` are verified code.
- **Baseline:** `[x]` the two caps with the oldest item reported, the four states, per item retry and delete, restart recovery, the duplicate on send path and the never block rule are in `packages/core/src/capture/queue.ts`; the extension storage adapter is `[ ]`.
- **Arabic and RTL:** queued Arabic titles render with their direction in the list.

### CLP-011 Minimum extension permissions and install disclosure

- **Parent / sub-features:** CLP-009, area 11.
- **What it does:** The real extension permissions today, which are broader than the old text assumed, and the plan to narrow them.
- **Rules and edge cases:**
  1. Verified in `manifest.json` (Manifest V3, name 'Learning HUB, Max Focus Enforcer', version 0.1.0): permissions are declarativeNetRequest, declarativeNetRequestWithHostAccess, storage, alarms, tabs, contextMenus, webNavigation; host permissions are `http://127.0.0.1/*`, `http://localhost/*` and `<all_urls>`.
  2. Verified: the old text required 'active tab and scripting'; neither is in the manifest. The extension does not inject scripts, so it does not need `scripting`; it blocks sites by network rules, which is why `<all_urls>` and `declarativeNetRequestWithHostAccess` are there. The old rule 'only four required permissions' is wrong for the current product and is replaced by the list below.
  3. Verified: `<all_urls>` is a required host permission, so installing shows the 'read and change all your data on all websites' warning in the browser; and `tabs` exposes URL and title of every tab. For a focus blocker this is the real cost: the disclosure must say it plainly.
  4. Verified: `web_accessible_resources` exposes `blocked.html` to all pages (`<all_urls>`), so any site can load the blocked page in a frame or link to it; it carries no secret by reading its role (its content was not read here, unverified).
  5. Rule: the disclosure lists each permission with a plain sentence: 'tabs: see the address of the open tab so the blocker can compare it with your list', 'webNavigation: notice page loads', 'alarms: end a session on time', 'storage: remember your list', 'contextMenus: add Save to Reader and Create flashcard', 'declarativeNetRequest: block sites you listed', 'all sites: needed to block any site you list'.
  6. Rule: if the product later wants clip preview with page text, that is a separate optional permission (`activeTab` plus `scripting`) requested at the moment of use; the manifest does not add it before the feature exists.
  7. Rule: 'all sites' cannot be made optional for the blocker, so offer a 'Clip only' mode (proposal) that needs only contextMenus, storage and the two local hosts, for people who do not want blocking.
  8. Rule: the disclosure text and the manifest are checked together: a test fails when the manifest has a permission without a description line.
- **Data:** Manifest fields; proposed `permissions.ts` table `{name, plain words, required, feature}`.
- **API and events:** Browser permission request for optional items (proposal).
- **UI:** Install disclosure page and a permissions list in the popup settings.
- **Repo placement:** `apps/extension/src/manifest.json` (existing), `apps/extension/src/permissions.ts` (new), tests `apps/extension/tests/permissions.test.ts` (new).
- **Dependencies:** CLP-009.
- **Acceptance:**
  - [ ] The disclosure lists all 7 permissions and the host access with plain words.
  - [ ] A test fails if a permission has no description.
  - [ ] No scripting or activeTab permission exists until a feature needs it.
  - [ ] The Clip only mode works without the all sites permission (proposal).
  - [ ] The popup shows the same list.
- **Test plan:** Tests (new, `apps/extension/tests/permissions.test.ts`; `extension.test.ts` exists, its content was not read): `manifest_permissions_exact_list` (the 7 names), `manifest_host_permissions_exact` (3 entries), `every_permission_has_description`, `no_scripting_permission_now`, `no_active_tab_permission_now`, `all_urls_disclosure_mentions_all_websites`, `blocked_html_exposure_documented`, `clip_only_mode_needs_no_all_urls` (proposal), `popup_list_equals_disclosure`.
- **Sources:** `apps/extension/src/manifest.json`, `apps/extension/src/capture.ts`, `apps/extension/src/service-worker.ts` (lines 100 to 177), `packages/core/src/html-scan.ts` (line 23), `apps/web/src/server/handlers/reading/ingest/route.ts` (line 21 and 100).
- **Baseline:** `[x]` the seven permission lines with plain words, the three host entries, the missing description check, the scripting and activeTab absence check, the Clip only mode and the blocked page exposure are in `packages/core/src/capture/permissions.ts`; the manifest is not changed, the install screen is `[ ]`, and the old four permission list is replaced here.
- **Arabic and RTL:** Descriptions need Arabic; the extension name contains a long dash character in the manifest (a repo string, recorded here as is).

### CLP-012 Clip into learning: card and cloze drafts

- **Parent / sub-features:** CLP-002, area 10.
- **What it does:** A selection or a highlight can become a flashcard draft or a cloze deletion, with the source URL attached to the card, without leaving the page.
- **Rules and edge cases:**
  1. The draft opens in a small editor with the front prefilled from the selected term and the back from the surrounding sentence.
  2. A cloze draft wraps the selection in the cloze marker and keeps the full sentence as the context.
  3. The source URL and the exact quote are stored on the card.
  4. The draft is saved to a chosen deck or to a drafts deck when none is chosen.
  5. A draft with an empty back is refused with a message, not saved as a broken card.
  6. The page never navigates away while a draft is open with unsaved text.
- **Data:** card rows with `source_url` and `source_quote` fields (new columns) in migration `040` (placeholder).
- **API and events:** `POST /api/cards/draft`; event `card.draft.created`.
- **UI:** in-page draft panel with front, back, deck picker and save.
- **Repo placement:** extension `apps/extension/src/capture.ts` (existing), core `packages/core/src/capture/card-draft.ts` (new), page `apps/web/app/ingest/page.tsx` (existing studio reused), tests `packages/core/tests/card-draft.test.ts` (new).
- **Dependencies:** area 10 cards, CLP-008.
- **Acceptance:**
  - [ ] A selection becomes a draft with front and back filled.
  - [ ] A cloze draft keeps the full sentence.
  - [ ] Source URL and quote are stored on the card.
  - [ ] An empty back is refused.
- **Test plan:** unit on the draft builder, e2e in the extension, manual on three sites.
- **Sources:** our design; the Universal Ingest studio in `apps/web/app/ingest/page.tsx` is verified code and is reused.
- **Baseline:** `[x]` the card draft, the cloze draft with the full sentence kept, the source url and quote, the drafts deck default, the two refusals and the unsaved navigation guard are in `packages/core/src/capture/card-draft.ts`; the in page panel is `[ ]`.
- **Arabic and RTL:** Arabic selections produce Arabic drafts with correct direction, and the cloze marker sits correctly in an RTL sentence.
