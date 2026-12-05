# 17.42 Web article extraction

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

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
- **What it does:** The reader copy is the extracted Markdown shown with the reader's own type settings. What survives extraction decides what styling can do, so this entry records exactly what `htmlFragmentToMarkdown` keeps and drops.
- **Rules and edge cases:**
  1. Verified kept: headings h1 to h4 (as #, ##, ###, ####), `pre` as a fenced block, inline `code` as backticks, `blockquote` as '> ', list items as '- ' lines (ordered lists lose their numbers), paragraph and div ends as blank lines, `br` as a newline; HTML entities are decoded (named and numeric).
  2. Verified dropped: script, style, noscript, svg, canvas, iframe, template and comments are removed first; then every other tag is stripped. So links lose their href and keep only the link text, images and figures disappear (no alt text is kept), table cells run together as text, and bold and italic marks are lost. Math written as text stays; math in MathML or images is lost.
  3. Verified: whitespace is collapsed per line and 3 or more blank lines become 2; the page's own CSS never reaches the copy, because only text is stored (`sources.content` is plain text).
  4. Conflict with an earlier rule: 'Links stay links' is not true today. Decision proposal: keep links as Markdown `[text](https://...)` for http and https only, dropping other schemes; this needs a change in `htmlFragmentToMarkdown` and its 1 existing article test.
  5. Rule: the reader copy uses the reader theme tokens (font family, size, line height, theme including dark and e-ink) and nothing from the site; code blocks use the monospace token and scroll sideways instead of wrapping, with a visible focus ring.
  6. Rule: ordered lists keep their numbers (proposal: emit '1. ' for `ol` items); headings keep levels but the copy never shows more than 4 levels.
  7. Rule: a copy with zero headings still shows a title line taken from `title`.
- **Data:** Reader copy is `sources.content` Markdown text plus `title`; no style data is stored.
- **API and events:** Pure `htmlFragmentToMarkdown(html)` (exists); proposed `linkMode: 'text'|'markdown'` option defaulting to 'markdown'.
- **UI:** Reader view with theme, size and line height controls; code blocks scroll sideways; links are underlined and open in a new tab with noopener.
- **Repo placement:** `packages/core/src/extract/style.ts` (new), tests `packages/core/tests/style.test.ts` (new)
- **Dependencies:** PTN-005
- **Acceptance:**
  - [ ] The copy has no site CSS and no script text.
  - [ ] A fenced code block keeps its lines.
  - [ ] A link keeps its https href after the change; a javascript link keeps text only.
  - [ ] An ordered list shows 1., 2., 3. after the change.
  - [ ] Dark mode and e-ink show the copy readable at the contrast target of the theme.
- **Test plan:** Tests (new, `packages/core/tests/ingest-markdown.test.ts`): `heading_levels_h1_to_h4`, `pre_becomes_fence`, `inline_code_backticks`, `anchor_text_kept_href_dropped_today` (documents current behavior), `anchor_https_becomes_markdown_link` (after change), `anchor_javascript_text_only`, `img_dropped_no_alt_today`, `ol_numbers_kept` (input two items, expects '1. a' and '2. b'), `script_style_svg_removed`, `entities_decoded` (input '&amp; &#8217;'), `blank_lines_collapsed_to_two`. Existing: 'extracts clean Markdown from web HTML while stripping nav, scripts, and footers'.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 345), `packages/db/src/schema.ts` (the `sources` table) and `packages/core/tests/ingest.test.ts` (read).
- **Baseline:** `[~]` extraction to Markdown with headings, code, quotes and lists exists (verified); links, images, ordered numbers and emphasis are dropped today (verified); the link and number changes are `[ ]`.
- **Arabic and RTL:** Arabic text and mixed code blocks keep their direction: code stays left to right inside a right to left page.

### WKM-006 Duplicate saves of the same page

- **Parent / sub-features:** WKM-001.
- **What it does:** Saving the same page twice. Today nothing detects it, so each save makes a new source row.
- **Rules and edge cases:**
  1. Verified in `schema.ts`: `sources.url` is a nullable text column with no unique index and no canonical column; only an index on `priority` exists. The article extractor reads og:title and the title tag but never reads a canonical link (grep for 'canonical' in `ingest.ts` finds only the YouTube comment), so duplicate detection by canonical URL needs new code.
  2. Rule: the comparison key is the normalized URL: lower case scheme and host, drop the fragment, drop `utm_*`, `fbclid` and `gclid` parameters, sort the remaining parameters, remove a trailing slash; if the page declares a canonical link that has the same host, use it as the key (proposal).
  3. Rule: on a match the save screen says 'You saved this page on 12 Mar' with Open, Save a new copy and Cancel; the default focus is Open.
  4. Rule: 'Save a new copy' creates a new row titled with ' (2)' and keeps the first; there is no automatic merge; highlights and notes stay on the first row (`highlights.source_id` cascades from one source).
  5. Rule: a list of copies of the same key shows under the source as 'Other copies (2)' with their saved dates; no diff view by default.
  6. Rule: matching is local and exact on the key; no title similarity is used (avoids false matches).
  7. Rule: a 50000 character page saved twice stores 2 rows only when the user chooses it.
- **Data:** Proposed column `sources.url_key` (text, indexed, placeholder migration, not unique) filled on insert; no other change.
- **API and events:** Pure `normalizeUrlKey(url, canonical?)` in core (new); `POST` ingest returns `{duplicateOf: id|null}` before saving when the key matches and `force` is not set (proposal).
- **UI:** A dialog with 3 buttons and the earlier save date; the 'Other copies' list under the source.
- **Repo placement:** `packages/core/src/extract/dupes.ts` (new), tests `packages/core/tests/dupes.test.ts` (new)
- **Dependencies:** WKM-002
- **Acceptance:**
  - [ ] Saving the same URL with a utm parameter offers Open.
  - [ ] Choosing Save a new copy makes row 2 and leaves row 1 intact.
  - [ ] Notes and highlights stay on row 1.
  - [ ] Two different pages with similar titles are never flagged.
  - [ ] The default focus is on Open.
- **Test plan:** Tests (new): `utm_params_ignored` (input 'https://a.dev/p?utm_source=x' equals 'https://a.dev/p'), `fragment_dropped`, `trailing_slash_removed`, `param_order_sorted`, `host_case_lowered`, `canonical_same_host_used`, `canonical_other_host_ignored`, `similar_titles_not_matched`, `force_saves_second_copy`, `highlights_stay_on_first`, `dialog_default_focus_open`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 345), `packages/db/src/schema.ts` (the `sources` table) and `packages/core/tests/ingest.test.ts` (read).
- **Baseline:** `[ ]` no duplicate check, canonical read or url key exists (schema and `ingest.ts` read); the nullable `sources.url` it would use exists.
- **Arabic and RTL:** Dialog text exists in Arabic; the URL stays left to right.

### WKM-007 Extraction quality feedback

- **Parent / sub-features:** WKM-001.
- **What it does:** A 'Report a problem with this page' action keeps a local list that the user can export, to grow the test fixtures. The extractor has a clear set of known failure modes to offer as reasons.
- **Rules and edge cases:**
  1. Verified extraction facts the reasons map to: page title comes from og:title, then the title tag, then the first h1, then the host name, then 'Web Article'; the body region is chosen in the order article, main, body, whole page, taking the first whose Markdown has at least 200 characters, else the longest; nav, footer, aside, form, menu and dialog are removed first; text under 40 characters is refused by the route with 422 (verified earlier).
  2. Reasons pick list (fixed codes): `wrong_title`, `missing_text`, `extra_junk` (menus, cookie text), `cut_short`, `paywall_page`, `garbled_characters`, `other`.
  3. Rule: a report stores `{id, urlKey, host, reason, note (max 280), at, extractedChars}`; it stores no page text and no cookies.
  4. Rule: the list keeps at most 100 reports on this device; the 101st removes the oldest; each report can be deleted.
  5. Rule: Export writes a JSON file with only host, reason, note, date and extracted length; the URL path and query are left out unless the user ticks 'Include the full address' (default off).
  6. Rule: nothing is uploaded; sending the file to the team is a user action outside the app.
  7. Rule: a fixture request (maintainer step) needs the saved HTML from the user separately; the app never reads the page again to attach it.
- **Data:** Local `extractionReports` list as above, cap 100.
- **API and events:** No server call; pure `buildReportExport(reports, includeUrl)` (new); events `extract.reported {reason}` with no URL.
- **UI:** A 'Report a problem' action in the source menu; a sheet with the reason list, a note field and Save; a 'Reports (N)' page with Export and Delete.
- **Repo placement:** `packages/core/src/extract/feedback.ts` (new), tests `packages/core/tests/feedback.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] A report stores no page text.
  - [ ] The 101st report removes the oldest.
  - [ ] Export without the tick contains no path or query.
  - [ ] Export with the tick contains the full address.
  - [ ] Nothing is sent over the network.
- **Test plan:** Tests (new): `report_has_no_page_text`, `cap_100_drops_oldest`, `note_281_rejected`, `export_omits_path_by_default` (input 'https://a.dev/x?y=1' gives host 'a.dev' only), `export_includes_url_when_ticked`, `reason_codes_fixed_list`, `no_network_call_on_save` (fetch spy), `delete_one_report`, `event_has_no_url`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 345), `packages/db/src/schema.ts` (the `sources` table) and `packages/core/tests/ingest.test.ts` (read) and our design.
- **Baseline:** `[ ]` no report action or list exists; the extraction order and thresholds it describes are verified in `extractArticleFromHtml`.
- **Arabic and RTL:** Reason names exist in Arabic; the note field accepts Arabic and keeps its direction.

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
