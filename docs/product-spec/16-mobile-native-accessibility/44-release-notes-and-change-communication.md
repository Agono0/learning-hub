# 16.44 Release notes and change communication

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what is new, changelog, breaking changes, flags, known issues, deprecation and accessible communication. Release readiness is 16.35.

### CHG-001 What is new notes

- **Parent / sub-features:** CHG-000 release communication. Children CHG-002 to CHG-008.
- **What it does:** After an update the app shows a short list of changes in plain language once.
- **Rules and edge cases:**
  1. Shown once per version.
  2. Max 5 items.
  3. Each item says what changed for the user.
  4. A link opens the full list.
  5. Never blocks use.
  6. Both languages.
- **Data:** `seen_version` local.
- **API and events:** none.
- **UI:** a notes sheet.
- **Repo placement:** `packages/core/src/release/whats-new.ts` (new), tests `packages/core/tests/whats-new.test.ts` (new)
- **Dependencies:** UPD-001, LBL-001
- **Acceptance:**
  - [ ] Once per version.
  - [ ] Max 5.
  - [ ] Non blocking.
  - [ ] Both languages.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-002 Full changelog page

- **Parent / sub-features:** CHG-001.
- **What it does:** A page lists every release with date and changes, offline readable.
- **Rules and edge cases:**
  1. Newest first.
  2. Dates in locale.
  3. Changes grouped: new, changed, fixed.
  4. Security fixes stated generally.
  5. Searchable.
  6. Generated from a file in the repo.
- **Data:** markdown file.
- **API and events:** none.
- **UI:** a changelog page.
- **Repo placement:** `packages/core/src/release/changelog.ts` (new), tests `packages/core/tests/changelog.test.ts` (new)
- **Dependencies:** CHG-001
- **Acceptance:**
  - [ ] Grouped.
  - [ ] Searchable.
  - [ ] Offline.
  - [ ] Generated.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-003 Breaking changes and migrations notice

- **Parent / sub-features:** CHG-001.
- **What it does:** Changes that move or remove things get an advance notice and a migration help.
- **Rules and edge cases:**
  1. Notice at least one release before removal (proposal).
  2. States what to do.
  3. Data is never removed without export offered.
  4. Link to the backup page.
  5. Notice can be dismissed after reading.
  6. Logged locally.
- **Data:** notice rows.
- **API and events:** none.
- **UI:** a notice banner.
- **Repo placement:** `packages/core/src/release/breaking.ts` (new), tests `packages/core/tests/breaking.test.ts` (new)
- **Dependencies:** HLT-007, SDB-007
- **Acceptance:**
  - [ ] Advance notice.
  - [ ] Export offered.
  - [ ] What to do.
  - [ ] Logged.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-004 Feature flags for staged features

- **Parent / sub-features:** CHG-001.
- **What it does:** Unfinished features sit behind flags that are off by default and never visible to screen readers when off.
- **Rules and edge cases:**
  1. Flags are code constants plus a local override for testers.
  2. Off means not rendered at all.
  3. No flag controls security.
  4. Flags have owners and removal dates.
  5. A list is kept in the repo.
  6. Stale flags fail a check.
- **Data:** flag file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/flags.ts` (new), tests `packages/core/tests/flags.test.ts` (new)
- **Dependencies:** HLT-003
- **Acceptance:**
  - [ ] Off not rendered.
  - [ ] Owners and dates.
  - [ ] Stale check.
  - [ ] List kept.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-005 Known issues list

- **Parent / sub-features:** CHG-001.
- **What it does:** A known issues list names problems and workarounds, linked from errors.
- **Rules and edge cases:**
  1. Each issue has an id and a plain note.
  2. Workaround stated when one exists.
  3. Resolved issues move to the changelog.
  4. Linked from error codes.
  5. Offline readable.
  6. Dated.
- **Data:** markdown.
- **API and events:** none.
- **UI:** an issues page.
- **Repo placement:** `packages/core/src/release/known-issues.ts` (new), tests `packages/core/tests/known-issues.test.ts` (new)
- **Dependencies:** LOG-005
- **Acceptance:**
  - [ ] Ids and notes.
  - [ ] Workarounds.
  - [ ] Linked from codes.
  - [ ] Dated.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-006 Deprecation of formats and APIs

- **Parent / sub-features:** CHG-001.
- **What it does:** Old file formats and API versions have a stated deprecation window.
- **Rules and edge cases:**
  1. Window 12 months (proposal).
  2. Readers keep reading old formats.
  3. Writers stop first.
  4. Export to the new format is offered.
  5. API versions documented.
  6. Dates in the changelog.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/deprecation.ts` (new), tests `packages/core/tests/deprecation.test.ts` (new)
- **Dependencies:** HLT-005
- **Acceptance:**
  - [ ] Window stated.
  - [ ] Readers keep reading.
  - [ ] Export offered.
  - [ ] Documented.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-007 Release notes for translators and support

- **Parent / sub-features:** CHG-001.
- **What it does:** Each release has notes for translators and support with strings changed and flows touched.
- **Rules and edge cases:**
  1. Strings changed listed.
  2. Flows touched listed.
  3. Known issues attached.
  4. Screenshots optional.
  5. Stored with the release record.
  6. Produced by a script from the diff where possible.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/internal-notes.ts` (new), tests `packages/core/tests/internal-notes.test.ts` (new)
- **Dependencies:** TZN-008
- **Acceptance:**
  - [ ] Strings listed.
  - [ ] Flows listed.
  - [ ] Stored.
  - [ ] Scripted.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CHG-008 Accessibility of release communication

- **Parent / sub-features:** CHG-001.
- **What it does:** Notes, banners and changelog follow the same accessibility rules as the app.
- **Rules and edge cases:**
  1. Headings are real.
  2. Banners are polite live regions.
  3. Links have names.
  4. No info by color alone.
  5. Works with text scale 200 percent.
  6. Checked in each release record.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/release/comm-a11y.ts` (new), tests `packages/core/tests/comm-a11y.test.ts` (new)
- **Dependencies:** AXR-002
- **Acceptance:**
  - [ ] Real headings.
  - [ ] Polite live regions.
  - [ ] Link names.
  - [ ] 200 percent scale.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
