# 16.58 Alt text and descriptions for user content

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover alt text for images, ink pages and attachments the user adds. Core accessibility is 16.1.

### ALT-001 Alt text prompt on image add
- **Parent / sub-features:** ALT-000 alt text. Children ALT-002 to ALT-008.
- **What it does:** Adding an image asks for a short description, which can be skipped.
- **Rules and edge cases:**
  1. Field in the add flow.
  2. Skip allowed.
  3. Missing alt count shown.
  4. Edit later.
  5. Stored with the item.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/prompt.ts` (new), tests `packages/core/tests/prompt.test.ts` (new)
- **Dependencies:** CAP-001
- **Acceptance:**
  - [ ] Skip works.
  - [ ] Alt stored.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-002 Missing alt list
- **Parent / sub-features:** ALT-001.
- **What it does:** A list shows images without alt text so users can fill them in.
- **Rules and edge cases:**
  1. Filter by course.
  2. Jump to item.
  3. Count badge.
  4. Bulk next item.
  5. Hide option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/missing.ts` (new), tests `packages/core/tests/missing.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] List matches missing items.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-003 Local suggestions for alt text
- **Parent / sub-features:** ALT-001.
- **What it does:** Optional on device suggestion for alt text, never sent out.
- **Rules and edge cases:**
  1. Off by default.
  2. On device only, availability unverified.
  3. User edits before saving.
  4. Marked as suggested.
  5. No paid service.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] Nothing leaves device.
- **Test plan:** Network test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-004 Alt text for ink pages
- **Parent / sub-features:** ALT-001.
- **What it does:** Ink pages carry a short text description and OCR text when available.
- **Rules and edge cases:**
  1. User description field.
  2. OCR text as secondary.
  3. Both searchable.
  4. Export includes alt.
  5. Screen reader reads description.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Both fields searchable.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-005 Alt text for audio and video
- **Parent / sub-features:** ALT-001.
- **What it does:** Audio and video have title, transcript link and description.
- **Rules and edge cases:**
  1. Transcript if present.
  2. Duration text.
  3. Captions slot.
  4. Missing transcript flag.
  5. Export includes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/media.ts` (new), tests `packages/core/tests/media.test.ts` (new)
- **Dependencies:** AUD-001
- **Acceptance:**
  - [ ] Flag shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-006 Alt text in exports
- **Parent / sub-features:** ALT-001.
- **What it does:** Exports carry alt text in html and markdown.
- **Rules and edge cases:**
  1. Markdown alt syntax.
  2. HTML alt attribute.
  3. PDF tags where supported, unverified.
  4. Missing marked.
  5. Test fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] Alt in html output.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-007 Charts and diagrams descriptions
- **Parent / sub-features:** ALT-001.
- **What it does:** Charts created or saved have a text summary field.
- **Rules and edge cases:**
  1. Summary prompt.
  2. Data table option.
  3. Link to long description.
  4. Missing flag.
  5. Examples in help.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/charts.ts` (new), tests `packages/core/tests/charts.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] Summary field exists.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ALT-008 Alt text tests
- **Parent / sub-features:** ALT-001.
- **What it does:** Tests for storage, export and missing list.
- **Rules and edge cases:**
  1. Storage tests.
  2. Export tests.
  3. Filter tests.
  4. A11y tree checks.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/alt/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
