# 17.58 Context attached to captures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover optional context saved with captures: place, time, course and source. Core capture is 17.1 to 17.16.

### CXT-001 Context fields

- **Parent / sub-features:** CXT-000 context. Children CXT-002 to CXT-008.
- **What it does:** Optional fields: time, course, document, page, source app.
- **Rules and edge cases:**
  1. Each field optional.
  2. Shown on item.
  3. Edit.
  4. Export.
  5. No hidden fields.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/fields.ts` (new), tests `packages/core/tests/fields.test.ts` (new)
- **Dependencies:** FDV-001
- **Acceptance:**
  - [ ] Fields stored.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-002 Location context off by default

- **Parent / sub-features:** CXT-001.
- **What it does:** Place context is never collected unless the user turns it on per capture or setting.
- **Rules and edge cases:**
  1. Off default.
  2. Explain use.
  3. Coarse option.
  4. Delete all.
  5. Statement.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/location.ts` (new), tests `packages/core/tests/location.test.ts` (new)
- **Dependencies:** CXT-001
- **Acceptance:**
  - [ ] No location by default.
- **Test plan:** Test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-003 Current course guess

- **Parent / sub-features:** CXT-001.
- **What it does:** Course guess from timetable and open document, shown as a suggestion.
- **Rules and edge cases:**
  1. Suggestion only.
  2. Shown with reason.
  3. Override.
  4. Off option.
  5. Local.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/course.ts` (new), tests `packages/core/tests/course.test.ts` (new)
- **Dependencies:** TGS-003
- **Acceptance:**
  - [ ] Reason shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-004 Reading context

- **Parent / sub-features:** CXT-001.
- **What it does:** Captures from the reader carry document and anchor.
- **Rules and edge cases:**
  1. Anchor.
  2. Title.
  3. Return link.
  4. Offline.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/reading.ts` (new), tests `packages/core/tests/reading.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Return link works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-005 Web context

- **Parent / sub-features:** CXT-001.
- **What it does:** Web captures carry title, canonical URL and time.
- **Rules and edge cases:**
  1. Fields.
  2. Tracking stripped.
  3. Edit.
  4. Missing allowed.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/web.ts` (new), tests `packages/core/tests/web.test.ts` (new)
- **Dependencies:** WKM-002
- **Acceptance:**
  - [ ] Tracking stripped.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-006 Context privacy view

- **Parent / sub-features:** CXT-001.
- **What it does:** One screen lists what context is stored and lets users strip it.
- **Rules and edge cases:**
  1. List per field.
  2. Strip all.
  3. Strip per item.
  4. Export without context.
  5. Confirm.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** CXT-001
- **Acceptance:**
  - [ ] Strip works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-007 Search by context

- **Parent / sub-features:** CXT-001.
- **What it does:** Filter by course, document, source and date.
- **Rules and edge cases:**
  1. Filters.
  2. Combine.
  3. Saved.
  4. Keyboard.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** QRY-001
- **Acceptance:**
  - [ ] Filters combine.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXT-008 Context in exports

- **Parent / sub-features:** CXT-001.
- **What it does:** Exports include context fields in a documented schema.
- **Rules and edge cases:**
  1. Schema doc.
  2. Version.
  3. Optional strip.
  4. Test.
  5. Round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/context/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** BCK-001
- **Acceptance:**
  - [ ] Schema doc present.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
