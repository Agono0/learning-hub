# 17.42 Web article extraction

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover turning a saved web page into a clean reader copy. Core capture is 17.1 to 17.16.

### WKM-001 Readable article extraction
- **Parent / sub-features:** WKM-000 article extraction. Children WKM-002 to WKM-008.
- **What it does:** A saved web page becomes a clean reader copy by calling the existing `extractArticleFromHtml(html, fallbackUrl)`, which returns `{title, content}` as Markdown, and the capture keeps the original URL.
- **Rules and edge cases:**
  1. Title priority is fixed by the existing function: `og:title`, then the `<title>` tag, then the first `# ` heading of the extracted text, then the URL hostname, then the literal 'Web Article'.
  2. Site chrome is removed before the main region is chosen: nav, footer, aside, form, menu and dialog elements, plus scripts and styles.
  3. The main region is tried in order: `<article>`, `<main>`, `<body>`, then the whole document. The first region whose Markdown is at least 200 characters wins; if none reaches 200, the longest one is used.
  4. HTML over the scanner limit is refused before parsing by `assertHtmlWithinLimit(html, 'article')`; the capture falls back to a plain link with the reason 'page too large'.
  5. If the extracted content is empty the capture is saved as a link only and the item shows 'no readable text found'.
  6. Nothing is fetched at view time; the reader copy is stored text.
  7. No paid extraction service is called; the function is pure and runs on device.
- **Data:** `captures.body_md` holds `content`, `captures.title` holds `title`, `captures.source_url` holds the original URL. No new table.
- **API and events:** Client and server: `extractArticleFromHtml` (verified in `packages/core/src/ingest.ts`). Event `capture.extracted {chars, used_region}`.
- **UI:** Reader copy view with the title, source link and a 'Show original' link. An empty result shows a link card with a short reason.
- **Repo placement:** `packages/core/src/extract/article.ts` (new), tests `packages/core/tests/article.test.ts` (new)
- **Dependencies:** TXD-001
- **Acceptance:**
  - [ ] A page with og:title 'A' and title tag 'B' gets title 'A'.
  - [ ] A page with no meta title and no title tag, whose text starts with '# Intro', gets 'Intro'.
  - [ ] A page with only a nav and a 100 character body is saved as a link with 'no readable text found'.
  - [ ] A 9 MB page is refused with 'page too large' and is saved as a link.
  - [ ] A page with `<article>` of 250 characters and `<main>` of 5000 uses the article.
- **Test plan:** Existing test 'extracts clean Markdown from web HTML while stripping nav, scripts, and footers' (verified in `packages/core/tests/ingest.test.ts`). New named cases in the same file: `title_prefers_og_over_title_tag`, `title_falls_back_to_h1_then_hostname`, `article_region_wins_when_200_chars`, `short_article_falls_through_to_main`, `empty_body_returns_Web_Article_title`, `oversize_html_throws_before_parse`.
- **Sources:** our design
- **Baseline:** `[~]` extraction, title priority and size limit exist and are tested (`packages/core/src/ingest.ts`, `packages/core/tests/ingest.test.ts`, verified). Storing it as a capture, the link only fallback and the UI are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-002 Metadata and canonical link
- **Parent / sub-features:** WKM-001.
- **What it does:** Metadata uses canonical URL, site name and published date when present.
- **Rules and edge cases:**
  1. Tracking parameters stripped.
  2. Canonical stored with original.
  3. Date parse tolerant.
  4. Language detected from tags then text.
  5. Missing fields stay empty.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/meta.ts` (new), tests `packages/core/tests/meta.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Tracking removed.
  - [ ] Canonical stored.
- **Test plan:** Unit tests.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-003 Images and figures in saved pages
- **Parent / sub-features:** WKM-001.
- **What it does:** Images are fetched with size limits and alt text kept.
- **Rules and edge cases:**
  1. Cap 10 images and 5 MB each (proposal).
  2. Alt text kept.
  3. Failed images show a placeholder.
  4. Lazy images resolved.
  5. Credits kept when present.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/images.ts` (new), tests `packages/core/tests/images.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Alt text kept.
  - [ ] Cap enforced.
- **Test plan:** Fixture tests.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-004 Paywall and login pages
- **Parent / sub-features:** WKM-001.
- **What it does:** Pages behind a login save only what the user's browser already shows.
- **Rules and edge cases:**
  1. Extension saves the rendered text.
  2. No bypass attempts.
  3. Server fetch is never used for login pages.
  4. Note says partial when short.
  5. User can paste text instead.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/paywall.ts` (new), tests `packages/core/tests/paywall.test.ts` (new)
- **Dependencies:** EXN-002
- **Acceptance:**
  - [ ] No server fetch for login pages.
  - [ ] Partial note shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-005 Reader copy styling
- **Parent / sub-features:** WKM-001.
- **What it does:** Reader copies use the reader's type settings, not the site styles.
- **Rules and edge cases:**
  1. Site CSS dropped.
  2. Code blocks kept.
  3. Math kept if present as text.
  4. Links stay links.
  5. Dark mode works.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/style.ts` (new), tests `packages/core/tests/style.test.ts` (new)
- **Dependencies:** PTN-005
- **Acceptance:**
  - [ ] Site CSS absent.
  - [ ] Dark mode readable.
- **Test plan:** Visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-006 Duplicate saves of the same page
- **Parent / sub-features:** WKM-001.
- **What it does:** Saving the same canonical URL twice offers to open the existing copy.
- **Rules and edge cases:**
  1. Match by canonical.
  2. Option to save a new version.
  3. Versions listed.
  4. Diff is not shown by default.
  5. Notes stay with the first.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/dupes.ts` (new), tests `packages/core/tests/dupes.test.ts` (new)
- **Dependencies:** WKM-002
- **Acceptance:**
  - [ ] Prompt appears.
  - [ ] New version option works.
- **Test plan:** Unit and UI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-007 Extraction quality feedback
- **Parent / sub-features:** WKM-001.
- **What it does:** A report problem action stores the URL locally for review.
- **Rules and edge cases:**
  1. Local list of reported pages.
  2. User can export the list.
  3. No upload without consent.
  4. Reason pick list.
  5. Used to extend fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/feedback.ts` (new), tests `packages/core/tests/feedback.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Report stored locally.
  - [ ] Export works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WKM-008 Extraction limits and timeouts
- **Parent / sub-features:** WKM-001.
- **What it does:** Extraction has hard size and time limits with named messages, so a huge or slow page never freezes capture, and the limit that stopped it is always shown.
- **Rules and edge cases:**
  1. Size: the scanner limit in `assertHtmlWithinLimit` applies first (verified call sites for 'article' and 'chapter' in `ingest.ts`). A page over the limit is not parsed.
  2. Time: extraction on the server and on device is wrapped in a 20 second timeout (proposal). On timeout the capture is saved as a link with 'took too long'.
  3. A partial result is never saved as complete: a timeout saves a link only, with `extract_status = 'timeout'`.
  4. The message names the limit, for example 'page is larger than the 8 MB limit', using the constant's value, not a typed number.
  5. A retry action reruns extraction once and replaces the status on success.
  6. Limits are the same on web, extension and share intake.
  7. The thrown error message is shown, but the page content is never written to logs.
- **Data:** `captures.extract_status` text enum `ok|too_large|timeout|empty|failed` (migration `080` placeholder), `captures.extract_ms` integer.
- **API and events:** Server `POST /api/capture/web` returns `{status, title?, chars?, limit?}`. Event `capture.extract_failed {status}`.
- **UI:** A link card with the status text and a Retry button; the status text is announced politely.
- **Repo placement:** `packages/core/src/extract/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] A 9 MB page gives status `too_large` and a message that contains the limit value.
  - [ ] A page that takes 25 seconds in a stubbed parser gives `timeout` and no body text saved.
  - [ ] Retry on an `empty` item runs once and shows the new status.
  - [ ] No log line contains page text.
- **Test plan:** Unit: `too_large_status_and_message_has_limit`, `timeout_saves_link_only` (fake timers at 20000 ms), `retry_replaces_status`, `logs_have_no_body` using a log spy. Fixtures: 1 KB, 7.9 MB and 9 MB pages (generated, not committed).
- **Sources:** our design
- **Baseline:** `[~]` the size check exists (`assertHtmlWithinLimit` called from `extractArticleFromHtml`, verified). Timeout, status column, message and retry are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

