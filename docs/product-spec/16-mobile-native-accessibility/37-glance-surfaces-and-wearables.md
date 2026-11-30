# 16.37 Glance surfaces and wearables

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover watch and lock screen glance data, voice from a watch, scope limits and data minimization. Widgets are 16.15.

### WTC-001 Glanceable summary for watches and widgets

- **Parent / sub-features:** WTC-000 glance surfaces. Children WTC-002 to WTC-008.
- **What it does:** If a watch or glance surface is built, it shows due count and next item only, with no content body.
- **Rules and edge cases:**
  1. Data shown: due count, next item title.
  2. Titles of locked items are hidden.
  3. Tapping opens the phone app.
  4. Updates within OS limits.
  5. No input of long text on watch.
  6. The surface is optional and may be dropped (marked open).
- **Data:** summary payload.
- **API and events:** none.
- **UI:** a glance card.
- **Repo placement:** `packages/core/src/glance/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** LKS-003, NFH-001
- **Acceptance:**
  - [ ] Count and title only.
  - [ ] Locked hidden.
  - [ ] Optional.
  - [ ] Tap opens app.
- **Test plan:** manual (unverified until built).
- **Sources:** platform watch APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-002 Voice capture from a watch

- **Parent / sub-features:** WTC-001.
- **What it does:** A one tap voice note from a watch saves to the inbox on the phone.
- **Rules and edge cases:**
  1. Recording cue visible and haptic.
  2. Max 2 minutes (proposal).
  3. Transfer when the phone is in range.
  4. Status shows pending.
  5. No transcript on watch.
  6. Delete before transfer is possible.
- **Data:** audio file.
- **API and events:** event `capture.voice_attached`.
- **UI:** a record button.
- **Repo placement:** `packages/core/src/glance/voice.ts` (new), tests `packages/core/tests/voice.test.ts` (new)
- **Dependencies:** DFT-005
- **Acceptance:**
  - [ ] Cue.
  - [ ] Limit.
  - [ ] Pending state.
  - [ ] Delete before transfer.
- **Test plan:** manual.
- **Sources:** unverified until built.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-003 Lock screen and always on surfaces

- **Parent / sub-features:** WTC-001.
- **What it does:** Lock screen widgets show counts only and follow the locked item rule.
- **Rules and edge cases:**
  1. No note text.
  2. Counts only.
  3. Tap requires unlock.
  4. Off by default.
  5. Refresh rules follow OS.
  6. Per widget settings.
- **Data:** payload.
- **API and events:** none.
- **UI:** a lock screen widget.
- **Repo placement:** `packages/core/src/glance/lock-screen.ts` (new), tests `packages/core/tests/lock-screen.test.ts` (new)
- **Dependencies:** LKS-001
- **Acceptance:**
  - [ ] Counts only.
  - [ ] Unlock to open.
  - [ ] Off default.
  - [ ] Per widget settings.
- **Test plan:** manual.
- **Sources:** `apps/native` widgets not present (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-004 Car and voice assistant limits

- **Parent / sub-features:** WTC-001.
- **What it does:** The spec states that car and assistant surfaces are out of scope unless added, so no half features appear.
- **Rules and edge cases:**
  1. Out of scope list is explicit.
  2. No driving mode is promised.
  3. Voice assistant hooks are listed open.
  4. If added, safety rules are needed first.
  5. No capture while moving is the default rule.
  6. Decision owner is a role.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/glance/out-of-scope.ts` (new), tests `packages/core/tests/out-of-scope.test.ts` (new)
- **Dependencies:** WTC-001
- **Acceptance:**
  - [ ] List explicit.
  - [ ] No promises.
  - [ ] Safety rule noted.
  - [ ] Owner role.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-005 Quick toggles for study sessions

- **Parent / sub-features:** WTC-001.
- **What it does:** A glance toggle starts or stops a study session timer and focus mode.
- **Rules and edge cases:**
  1. Start and stop.
  2. Shows elapsed time.
  3. Syncs to the phone.
  4. Respects quiet hours.
  5. No notification spam.
  6. Works offline.
- **Data:** session state.
- **API and events:** event `session.toggled`.
- **UI:** a toggle.
- **Repo placement:** `packages/core/src/glance/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** PRG-006
- **Acceptance:**
  - [ ] Start and stop.
  - [ ] Elapsed.
  - [ ] Syncs.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-006 Data minimization on glance surfaces

- **Parent / sub-features:** WTC-001.
- **What it does:** Only fields needed are sent to a glance surface, and none carry captured text.
- **Rules and edge cases:**
  1. Payload schema is fixed.
  2. A test rejects unknown fields.
  3. Titles are cut to 40 characters.
  4. Locked items excluded.
  5. No attachments.
  6. Schema documented.
- **Data:** schema.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/glance/minimize.ts` (new), tests `packages/core/tests/minimize.test.ts` (new)
- **Dependencies:** WTC-001
- **Acceptance:**
  - [ ] Fixed schema.
  - [ ] Unknown fields rejected.
  - [ ] Cut titles.
  - [ ] Documented.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-007 Complications and shortcuts naming

- **Parent / sub-features:** WTC-001.
- **What it does:** Names and descriptions on surfaces are short plain words in both languages.
- **Rules and edge cases:**
  1. Names under 20 characters.
  2. Both languages.
  3. No jargon from the glossary banned list.
  4. Screen readers get full names.
  5. Consistent with LBL-002.
  6. A table lists all surfaces.
- **Data:** strings.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/glance/names.ts` (new), tests `packages/core/tests/names.test.ts` (new)
- **Dependencies:** LBL-002
- **Acceptance:**
  - [ ] Short names.
  - [ ] Both languages.
  - [ ] Glossary consistent.
  - [ ] Table.
- **Test plan:** lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WTC-008 Glance surface evidence

- **Parent / sub-features:** WTC-001.
- **What it does:** A table lists each surface, its state and whether it was run on a device.
- **Rules and edge cases:**
  1. States built, planned, dropped.
  2. Device runs recorded.
  3. Default planned.
  4. Updated per batch.
  5. No built state without a run.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/glance/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** WTC-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Runs recorded.
  - [ ] Default planned.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
