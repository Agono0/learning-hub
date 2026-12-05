# 17.62 Link previews and lookups

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover previews of saved links made on device without tracking. Core capture is 17.1 to 17.16.

### LUP-001 Preview card for links

- **Parent / sub-features:** LUP-000 link previews. Children LUP-002 to LUP-008.
- **What it does:** Saved links show title, site name and a thumbnail when present.
- **Rules and edge cases:**
  1. From saved metadata.
  2. No fetch at view time.
  3. Placeholder.
  4. Alt text.
  5. Edit title.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/card.ts` (new), tests `packages/core/tests/card.test.ts` (new)
- **Dependencies:** WKM-002
- **Acceptance:**
  - [ ] No fetch at view.
- **Test plan:** Test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-002 Fetch on save only

- **Parent / sub-features:** LUP-001.
- **What it does:** Preview data is fetched at save time with limits.
- **Rules and edge cases:**
  1. Timeout.
  2. Size cap.
  3. No cookies.
  4. User agent plain.
  5. Failure OK.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/fetch.ts` (new), tests `packages/core/tests/fetch.test.ts` (new)
- **Dependencies:** LUP-001
- **Acceptance:**
  - [ ] No cookies sent.
- **Test plan:** Test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-003 Preview privacy

- **Parent / sub-features:** LUP-001.
- **What it does:** No third party preview services are used.
- **Rules and edge cases:**
  1. Statement.
  2. Code review rule.
  3. Test network calls.
  4. Setting off.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** LUP-002
- **Acceptance:**
  - [ ] No third party calls.
- **Test plan:** Network test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-004 Favicons and thumbnails storage

- **Parent / sub-features:** LUP-001.
- **What it does:** Icons stored locally with a size cap.
- **Rules and edge cases:**
  1. Cap.
  2. Cleanup.
  3. Dedupe.
  4. Alt.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/icons.ts` (new), tests `packages/core/tests/icons.test.ts` (new)
- **Dependencies:** LUP-001
- **Acceptance:**
  - [ ] Cap enforced.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-005 Preview for files

- **Parent / sub-features:** LUP-001.
- **What it does:** Files show type icons and first page thumbnails.
- **Rules and edge cases:**
  1. PDF first page.
  2. Image thumb.
  3. Type icon with text.
  4. Lazy.
  5. Cache.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/files.ts` (new), tests `packages/core/tests/files.test.ts` (new)
- **Dependencies:** LUP-001
- **Acceptance:**
  - [ ] Thumbs lazy.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-006 Preview refresh

- **Parent / sub-features:** LUP-001.
- **What it does:** User can refresh a preview.
- **Rules and edge cases:**
  1. Action.
  2. Rate limit.
  3. Failure message.
  4. Keep old.
  5. Log.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/refresh.ts` (new), tests `packages/core/tests/refresh.test.ts` (new)
- **Dependencies:** LUP-002
- **Acceptance:**
  - [ ] Old kept on failure.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-007 Preview in lists and digests

- **Parent / sub-features:** LUP-001.
- **What it does:** Lists use compact previews with truncation rules.
- **Rules and edge cases:**
  1. Two line cap.
  2. Full text accessible.
  3. Density setting.
  4. RTL.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** GRP-007
- **Acceptance:**
  - [ ] Full text exposed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LUP-008 Preview tests

- **Parent / sub-features:** LUP-001.
- **What it does:** Named tests for link previews against odd pages and failures, with fixed inputs and expected titles and states.
- **Rules and edge cases:**
  1. Fixtures are saved HTML strings, no live network.
  2. Missing title: a page with no `title`, no `og:title` and no `h1` shows the host name as title (for example `example.org`) and state `no_title`.
  3. Title priority: a page with `og:title` 'A', `title` 'B' and `h1` 'C' gives 'A' if the repo extractor uses that order; the case asserts the order read from `extractArticleFromHtml` in `packages/core/src/ingest.ts`.
  4. Huge image: an `og:image` reported as 25 MB is not downloaded; the preview shows no image and state `image_skipped`; the limit is 5 MB (proposal).
  5. Timeout: a fetch that does not answer in 8 seconds ends with state `timeout` and the saved link still shows its URL (limit 8 seconds is a proposal).
  6. Redirects: 3 redirects are followed, the 6th is refused with `too_many_redirects` (limit 5, proposal); the final URL is stored beside the original.
  7. A redirect from https to http is refused with `downgrade_refused`.
  8. No cookies or referrer are sent and no query string beyond the saved URL is added.
- **Data:** Fixtures `preview_fixtures.json`: 8 HTML strings and 4 response scripts (timeout, 25 MB image, 3 redirects, 6 redirects).
- **API and events:** Functions under test: `buildPreview(html, url)`, `fetchPreview(url, fetchImpl, limits)`.
- **UI:** A preview row states: loading, ready, no title, image skipped, timed out; each with text, not an icon only.
- **Repo placement:** `packages/core/src/previews/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LUP-001
- **Acceptance:**
  - [ ] The no title fixture shows the host name.
  - [ ] The 25 MB image is skipped with the named state.
  - [ ] A 9 second fetch ends as timeout at 8 seconds.
  - [ ] 6 redirects are refused, 3 are followed.
  - [ ] A https to http redirect is refused.
- **Test plan:** Vitest `packages/core/tests/link-preview.test.ts`: `no_title_uses_host`, `title_priority_order`, `huge_image_skipped`, `timeout_at_8s_fake_timers`, `three_redirects_followed`, `six_redirects_refused`, `https_to_http_refused`, `no_referrer_or_cookies_sent`.
- **Sources:** our design
- **Baseline:** `[~]` title extraction logic exists in `packages/core/src/ingest.ts` (read). Preview building, limits and fetch are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
