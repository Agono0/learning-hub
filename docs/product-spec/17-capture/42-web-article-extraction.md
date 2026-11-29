# 17.42 Web article extraction

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover turning a saved web page into a clean reader copy. Core capture is 17.1 to 17.16.

### WKM-001 Readable article extraction
- **Parent / sub-features:** WKM-000 article extraction. Children WKM-002 to WKM-008.
- **What it does:** A saved page becomes a clean reader copy with title, author, date and body.
- **Rules and edge cases:**
  1. Uses local rules first.
  2. Keeps headings, lists, tables and images.
  3. Removes navigation and ads by structure.
  4. Original link kept.
  5. Failure falls back to a plain link capture.
  6. No paid extraction service.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/article.ts` (new), tests `packages/core/tests/article.test.ts` (new)
- **Dependencies:** TXD-001
- **Acceptance:**
  - [ ] Title, author, date found on ten fixture pages.
  - [ ] Fallback works.
- **Test plan:** Fixture tests with ten saved pages (proposal).
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **What it does:** Extraction has size and time limits with clear messages.
- **Rules and edge cases:**
  1. Max 5 MB HTML (proposal).
  2. Timeout 20 seconds (proposal).
  3. Message names the limit.
  4. Partial result saved with a flag.
  5. Retry option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/extract/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** WKM-001
- **Acceptance:**
  - [ ] Limits enforced.
  - [ ] Message names limit.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
