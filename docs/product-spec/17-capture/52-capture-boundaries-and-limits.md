# 17.52 Capture limits and boundaries

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover size, rate and type limits so capture stays reliable. Core capture is 17.1 to 17.16.

### BDY-001 Limits table

- **Parent / sub-features:** BDY-000 limits. Children BDY-002 to BDY-008.
- **What it does:** One table lists size, count and rate limits for every capture type.
- **Rules and edge cases:**
  1. Text, image, audio, video, file, web.
  2. Values are proposals.
  3. Shown in the UI before failure.
  4. Same on all clients.
  5. Changes versioned.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/table.ts` (new), tests `packages/core/tests/table.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Every type has limits.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-002 Large file handling

- **Parent / sub-features:** BDY-001.
- **What it does:** Files over the cap are refused early with the size and the cap.
- **Rules and edge cases:**
  1. Check before upload.
  2. Suggest compress or link.
  3. No silent truncation.
  4. Cap per plan not used, no paid tiers.
  5. Message text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/large.ts` (new), tests `packages/core/tests/large.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Early refusal works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-003 Rate limits and bursts

- **Parent / sub-features:** BDY-001.
- **What it does:** Bursts of captures are queued locally and sent at a safe rate.
- **Rules and edge cases:**
  1. Local queue.
  2. Backoff.
  3. Server limit message.
  4. Progress.
  5. Test with 500 items.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/rate.ts` (new), tests `packages/core/tests/rate.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Queue handles 500.
- **Test plan:** Load test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-004 Unsupported types

- **Parent / sub-features:** BDY-001.
- **What it does:** Unsupported types are kept as raw files with a note when safe.
- **Rules and edge cases:**
  1. Safe list.
  2. Executable types refused.
  3. Note explains.
  4. Open with system option.
  5. Test list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/types.ts` (new), tests `packages/core/tests/types.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Executables refused.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-005 Text length limits

- **Parent / sub-features:** BDY-001.
- **What it does:** Long text is accepted up to a cap and split with notice if over.
- **Rules and edge cases:**
  1. Cap 200,000 characters (proposal).
  2. Split by paragraphs.
  3. Notice.
  4. Undo.
  5. Search works across parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/text.ts` (new), tests `packages/core/tests/text.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Split keeps order.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-006 Quota awareness on device

- **Parent / sub-features:** BDY-001.
- **What it does:** Storage nearly full states are detected and explained.
- **Rules and edge cases:**
  1. Check before large capture.
  2. Message.
  3. Link to cleanup.
  4. Do not corrupt.
  5. Test with low space.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/quota.ts` (new), tests `packages/core/tests/quota.test.ts` (new)
- **Dependencies:** OFL-002
- **Acceptance:**
  - [ ] No corruption on low space.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-007 Server side validation

- **Parent / sub-features:** BDY-001.
- **What it does:** The server rechecks every limit and type.
- **Rules and edge cases:**
  1. Never trusts client.
  2. Same table.
  3. Errors are specific.
  4. Logged without content.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/limits/server.ts` (new), tests `packages/core/tests/server.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] Server rejects bad input.
- **Test plan:** API test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BDY-008 Limits tests

- **Parent / sub-features:** BDY-001.
- **What it does:** Boundary tests at, just below and just above each limit, starting from the limits that already exist in code.
- **Rules and edge cases:**
  1. Verified limit 1: JSON request bodies are capped at `DEFAULT_JSON_BODY_BYTES` = 1048576 bytes (1 MiB) in `apps/web/src/lib/api.ts`; a declared `content-length` above it, or a stream that passes it, answers 413 'Request body too large' and the stream is cancelled; a route may pass `maxBytes` and the exceptions are listed in `tests/request-size-policy.test.ts` (named in the comment, not read).
  2. Verified limit 2: web import refuses HTML over `MAX_ARTICLE_HTML_CHARS` = 8388608 characters and a chapter over `MAX_CHAPTER_HTML_CHARS` = 4194304 characters (`packages/core/src/html-scan.ts`); the route turns the error into status 422 with fixed text that never echoes the page.
  3. Boundary cases for 1 MiB: a body of 1048575 bytes passes size check, 1048576 passes (the check is `size > limit`), 1048577 is refused with 413; a chunked body with no `content-length` that reaches 1048577 bytes is cancelled and refused; a wrong small `content-length` on a large body is still caught by the stream count.
  4. Boundary cases for HTML: 8388608 characters passes and 8388609 raises `HtmlTooLargeError` with kind article; 4194304 and 4194305 for chapter kind; the 422 text equals the fixed message and contains no digits from the page.
  5. Proposed limits to add (values are proposals): text capture 20000 characters (QIB-001), image 10 MB, audio 25 MB, file 50 MB, 200 queued items; each has the three boundary cases at limit minus 1, limit and limit plus 1 with the exact message.
  6. Client and server must agree: the client check runs first and shows the same words as the server error; a test sends a 1 MiB plus 1 byte body straight to the server to prove the server holds even if the client check is bypassed.
  7. The limits table (BDY-001) is data: a test reads each row and asserts both a passing and a failing case exist for it.
- **Data:** Fixtures generated in memory: bodies of 1048575, 1048576, 1048577 bytes; HTML strings of 8388608 and 8388609 characters.
- **API and events:** Functions under test: `readJson` with default and custom `maxBytes` (exists), `scanHtml` size guard (exists), `htmlLimitError` (exists).
- **UI:** Messages: 'This file is too large. The limit is 50 MB.' shown before upload when the size is known.
- **Repo placement:** `packages/core/src/limits/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** BDY-001
- **Acceptance:**
  - [ ] 1048576 bytes passes and 1048577 gives 413.
  - [ ] A chunked 1048577 byte body is cancelled and refused.
  - [ ] 8388609 characters raises the article error and a 422 with fixed text.
  - [ ] Each proposed limit has three boundary cases that pass.
  - [ ] The server refuses an oversize body even without the client check.
- **Test plan:** Existing: `tests/request-size-policy.test.ts` (name only). New in `apps/web/tests/limits-boundary.test.ts`: `json_1048575_ok`, `json_1048576_ok`, `json_1048577_413`, `json_chunked_over_limit_cancelled`, `json_wrong_content_length_still_caught`, `html_article_8388608_ok_8388609_error`, `html_chapter_4194304_ok_4194305_error`, `html_422_text_fixed_no_digits`, `each_limit_row_has_three_boundaries`, `server_refuses_without_client_check`.
- **Sources:** our design
- **Baseline:** `[~]` the 1 MiB JSON cap and the HTML caps exist (`apps/web/src/lib/api.ts`, `packages/core/src/html-scan.ts`, `apps/web/src/lib/html-limit.ts`, read). Per type capture limits and the limits table are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
