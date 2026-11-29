# 17.62 Link previews and lookups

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
- **What it does:** Tests with odd pages and failures.
- **Rules and edge cases:**
  1. Missing title.
  2. Huge image.
  3. Timeout.
  4. Redirects.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/previews/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LUP-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
