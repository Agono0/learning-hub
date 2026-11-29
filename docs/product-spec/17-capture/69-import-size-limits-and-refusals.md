# 17.69 Import size limits and refusals

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover size limits for article and book import and what a refusal does, grounded in `apps/web/src/server/handlers/reading/ingest/route.ts`, `apps/web/src/lib/html-limit.ts`, `packages/core/src/html-scan.ts` and `apps/web/tests/reading-html-too-large.test.ts` (read). Web extraction is 17.42.

### HLM-001 Size limits on article and book import
- **Parent / sub-features:** HLM-000 import limits. Children HLM-002, HLM-003.
- **What it does:** Every import path refuses oversize input with a fixed, honest message and never a half result; capture entries that fetch pages use the same numbers.
- **Rules and edge cases:**
  1. Verified limits: URL fetch is capped at 5242880 bytes (`MAX_ARTICLE_BYTES`) with a 20000 ms timeout; the parser caps are `MAX_ARTICLE_HTML_CHARS` 8388608 and `MAX_CHAPTER_HTML_CHARS` 4194304 UTF-16 code units; an EPUB upload is capped at 52428800 base64 characters (`MAX_EPUB_BASE64`); YouTube page 5242880 bytes and captions 2097152 bytes.
  2. Verified: `assertHtmlWithinLimit(html, kind)` throws `HtmlTooLargeError(kind, size, limit)` when `html.length > limit`; a value exactly at the limit imports (test 'a chapter at the limit still imports').
  3. Verified mapping in `htmlLimitError`: a chapter gives 422 'A chapter in this EPUB is too large to import safely. Split the book or paste the text in the Markdown tab.'; an article gives 422 'This page is too large to import safely. Paste the article text in the Markdown tab instead.'; the message never echoes the page, the chapter or the limit math, and no partial import is offered.
  4. Verified: a URL page over 5 MB bytes gives 413 'The page is too large to import (5MB limit)' before the 8M character check can matter (test 'ingest url mode: a page over the 5MB byte cap is refused (413)'), so for URL mode the 8388608 character cap is only reachable for pasted or uploaded HTML.
  5. Verified: a fetched page whose extracted text is under 40 characters gives 422 'Page returned too little readable article text (JavaScript-gated or paywalled)' with the advice to paste the text.
  6. Verified: a fetch failure gives 502 with `{ok:false, error}` as a plain response, while the size errors throw `ApiError`; the two shapes differ (gap): make both use one error body.
  7. Rule: all these texts are fixed strings, are shown in the user's language (gap: English only today, see ARS rows) and never include a URL or a number the user did not give.
  8. Rule: the capture share sheet and the extension use the same limits; a share of a page over 5 MB saves the link only (SNB rules) and says so.
- **Data:** Constants above (verified). Response bodies `{ok:true, source, characters}` and `{ok:false, error}` (verified for the success and 502 forms).
- **API and events:** POST ingest route with modes `url`, `epub`, `markdown` (exists).
- **UI:** An error line under the import field with the fixed text and a Paste text button that focuses the Markdown tab.
- **Repo placement:** `packages/core/src/apps/web/src/server/handlers/reading/ingest/route.ts, apps/web/src/lib/html-limit.ts, packages/core/src/html-scan.ts (exist).ts` (new), tests `packages/core/tests/html-scan.ts (exist).test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] HTML of exactly 4194304 chars imports as a chapter; 4194305 gives 422.
  - [ ] A page of 5242881 bytes gives 413.
  - [ ] A page with 39 readable characters gives 422 with the paywall text.
  - [ ] No error text contains the page title or URL.
  - [ ] The Paste text button focuses the Markdown tab.
- **Test plan:** Existing tests in `apps/web/src/server/handlers/reading/ingest/route.ts`, `apps/web/src/lib/html-limit.ts`, `packages/core/src/html-scan.ts` and `apps/web/tests/reading-html-too-large.test.ts` (read) ('ingest epub mode: a chapter over the limit is a 422 with fixed text and no source', 'ingest epub mode: a chapter at the limit still imports', 'ingest url mode: a page over the 5MB byte cap is refused (413)', 'reading upload: an oversized chapter is a 422', 'a malformed epub is still a 400'). New: `article_8388608_ok_8388609_422`, `readable_39_chars_422`, `readable_40_chars_ok`, `error_text_has_no_url`, `fetch_failure_body_shape` (expected fail until unified), `paste_text_button_focus`.
- **Sources:** `apps/web/src/server/handlers/reading/ingest/route.ts`, `apps/web/src/lib/html-limit.ts`, `packages/core/src/html-scan.ts` and `apps/web/tests/reading-html-too-large.test.ts` (read).
- **Baseline:** `[x]` limits, fixed messages and five tests exist (verified). Unified error body, Arabic text and the focus button are `[ ]`.
- **Arabic and RTL:** Error texts exist in Arabic.

### HLM-002 Scan cost and safety of the HTML scanner
- **Parent / sub-features:** HLM-001.
- **What it does:** The scanner that extracts article parts is linear time; the spec records its exact semantics so later edits keep both speed and results.
- **Rules and edge cases:**
  1. Verified in `packages/core/src/html-scan.ts`: a forward pass finds `<`, reads the tag name, finds the next `>` (cached), and the first matching close; a failed close search is remembered per tag name so later openings skip at once; the regexes it replaces were quadratic on many unclosed openings.
  2. Verified semantics: tag names match ASCII case insensitive with a word boundary; an opening tag runs to the first `>` even when attributes contain `<`; the first closing `</name>` wins (no space before `>`), so nested same name elements end at the first close; matches do not overlap; an element with no close is left untouched.
  3. Verified: it is not a sanitizer and not an HTML parser; output safety is only as good as before, so extracted content must still be sanitized at render (Markdown component).
  4. Verified: `withScanStats(fn)` attaches a work counter `{chars}` to every scan for tests.
  5. Rule: the work budget is at most 4 times the input length per pass (proposal number, to be measured from the existing stats test); a 4194304 character input of only `<p` repeated must finish well under 1 second.
  6. Rule: any new extraction helper must use this scanner, never a lazy `[\s\S]*?` regex on page content.
  7. Rule: the 8388608 cap bounds the worst case: at 4 times the input a scan advances at most 33554432 characters.
- **Data:** `ScanStats {chars}` (verified).
- **API and events:** `withScanStats`, scan helpers (exist).
- **UI:** No UI.
- **Repo placement:** `packages/core/src/packages/core/src/html-scan.ts (exists).ts` (new), tests `packages/core/tests/html-scan.ts (exists).test.ts` (new)
- **Dependencies:** HLM-001
- **Acceptance:**
  - [ ] 10000 unclosed `<p` openings scan with work under 4 times the input.
  - [ ] Nested same name elements end at the first close.
  - [ ] An unclosed element is left untouched.
  - [ ] Attributes containing `<` do not break the opening tag.
  - [ ] A lazy regex on page content fails the lint.
- **Test plan:** Tests (new, in `packages/core/tests/html-scan.test.ts`, check existing first): `unclosed_openings_linear_work` (assert `stats.chars <= 4 * input.length`), `nested_same_name_first_close`, `no_close_untouched`, `attr_contains_lt`, `case_insensitive_tag`, `word_boundary_after_name`, `lint_no_lazy_regex_on_html`.
- **Sources:** `packages/core/src/html-scan.ts` (read, header and size parts).
- **Baseline:** `[x]` the scanner and the stats hook exist (verified); the linear work test, lint and the 4 times budget are `[ ]` (number is a proposal).
- **Arabic and RTL:** No direction handling.

### HLM-003 What a refused import leaves behind
- **Parent / sub-features:** HLM-001, HLM-002.
- **What it does:** A refusal must leave no partial data and give the user a way forward in one tap.
- **Rules and edge cases:**
  1. Verified in the test 'ingest epub mode: a chapter over the limit is a 422 with fixed text and no source': no `sources` row is created on refusal.
  2. Rule: a refused URL import creates nothing, including no empty source, no half chapter list and no capture; the capture inbox may keep the link as a plain link capture only if the user chose Save link.
  3. Rule: the Paste text path opens the Markdown tab with the page title and URL prefilled (title and URL are the user's own input) and the cursor in the body.
  4. Rule: for a refused EPUB the user may split by chapter ranges (proposal): the screen lists chapters from the table of contents with sizes in KB so the user can import all but the large one; a size estimate is labelled as an estimate.
  5. Rule: a refusal never retries (422 and 413 are not retryable, see RTY-001) and the screen has no Retry button.
  6. Rule: the screen says one thing in a sentence and one next step, for example 'This page is too large to import safely.' then 'Paste text instead'.
  7. Rule: the event `reading.import_refused {kind, reason}` carries no URL and no title (privacy).
- **Data:** Event `{kind: 'article'|'chapter', reason: 'too_large'|'too_little_text'|'bytes_cap'}` (proposal).
- **API and events:** The ingest route (exists).
- **UI:** Error line, Paste text button, optional chapter list for EPUB.
- **Repo placement:** `packages/core/src/apps/web reading import dialog (exists, edit), chapter list (new).ts` (new), tests `packages/core/tests/web reading import dialog (exists, edit), chapter list (new).test.ts` (new)
- **Dependencies:** HLM-001, RTY-001
- **Acceptance:**
  - [ ] A refused import leaves the source count unchanged.
  - [ ] Paste text opens the Markdown tab with the title prefilled.
  - [ ] No Retry button on a 422 or 413.
  - [ ] The event has no URL field.
  - [ ] The EPUB chapter list shows KB sizes when more than one chapter is available.
- **Test plan:** Tests (new): `refused_import_creates_no_source`, `paste_text_prefills_title`, `no_retry_on_422_413`, `event_has_no_url_or_title`, `epub_chapter_list_sizes`, `link_capture_only_when_chosen`.
- **Sources:** `apps/web/src/server/handlers/reading/ingest/route.ts`, `apps/web/src/lib/html-limit.ts`, `packages/core/src/html-scan.ts` and `apps/web/tests/reading-html-too-large.test.ts` (read).
- **Baseline:** `[~]` no source is created on refusal (verified by the existing test); the Paste text prefill, chapter list and event are `[ ]`.
- **Arabic and RTL:** Buttons and sentences exist in Arabic.
