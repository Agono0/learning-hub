# 16.48 Guidance, tutorials and help

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover hints, sandbox tutorials, help center, shortcut practice, accessibility onboarding, tours, samples and support. Core onboarding is 16.9.

### TUT-001 In app hints that can be dismissed for good

- **Parent / sub-features:** TUT-000 guidance. Children TUT-002 to TUT-008.
- **What it does:** Contextual hints appear once per feature, can be dismissed forever and are listed in help.
- **Rules and edge cases:**
  1. One hint at a time.
  2. Hint is text with a close button and Escape.
  3. Dismiss is stored per hint id.
  4. All hints can be turned off.
  5. Hints never cover the thing they explain.
  6. Screen readers get them as polite messages.
- **Data:** `seen_hints` local and synced.
- **API and events:** none.
- **UI:** a hint bubble.
- **Repo placement:** `packages/core/src/guide/hints.ts` (new), tests `packages/core/tests/hints.test.ts` (new)
- **Dependencies:** LBL-001, VCT-005
- **Acceptance:**
  - [ ] One at a time.
  - [ ] Dismiss forever.
  - [ ] Global off.
  - [ ] Not covering target.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-002 Interactive tutorials with sample data

- **Parent / sub-features:** TUT-001.
- **What it does:** Short tutorials run on sample data in a sandbox, leaving no trace.
- **Rules and edge cases:**
  1. Three tutorials: capture, read, review (proposal).
  2. Sample data is discarded.
  3. Steps are keyboard operable.
  4. Skip and resume.
  5. No tracking of progress to servers.
  6. Both languages.
- **Data:** sample content.
- **API and events:** none.
- **UI:** a tutorial sheet.
- **Repo placement:** `packages/core/src/guide/tutorials.ts` (new), tests `packages/core/tests/tutorials.test.ts` (new)
- **Dependencies:** CHR-001
- **Acceptance:**
  - [ ] Three tutorials.
  - [ ] No trace.
  - [ ] Keyboard.
  - [ ] Both languages.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** sample content in Arabic written natively.

### TUT-003 Help center structure

- **Parent / sub-features:** TUT-001.
- **What it does:** Help pages are organized by task with search and offline copies.
- **Rules and edge cases:**
  1. Sections by task.
  2. Search local.
  3. Each page has date and version.
  4. Offline copies.
  5. Links from errors.
  6. Reviewed per release.
- **Data:** static pages.
- **API and events:** none.
- **UI:** a help center.
- **Repo placement:** `packages/core/src/guide/help-center.ts` (new), tests `packages/core/tests/help-center.test.ts` (new)
- **Dependencies:** LBL-006
- **Acceptance:**
  - [ ] By task.
  - [ ] Local search.
  - [ ] Dated.
  - [ ] Offline.
- **Test plan:** content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-004 Keyboard shortcut learning

- **Parent / sub-features:** TUT-001.
- **What it does:** A practice view teaches the ten most useful shortcuts with feedback.
- **Rules and edge cases:**
  1. Ten shortcuts from the registry.
  2. Feedback in text.
  3. No timer.
  4. Can be skipped.
  5. Results are local.
  6. Screen reader friendly.
- **Data:** local.
- **API and events:** none.
- **UI:** a practice view.
- **Repo placement:** `packages/core/src/guide/shortcut-practice.ts` (new), tests `packages/core/tests/shortcut-practice.test.ts` (new)
- **Dependencies:** PAL-006
- **Acceptance:**
  - [ ] Ten shortcuts.
  - [ ] No timer.
  - [ ] Local.
  - [ ] Accessible.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-005 Accessibility onboarding

- **Parent / sub-features:** TUT-001.
- **What it does:** Setup asks about text size, contrast, motion and input needs in plain words, and applies them at once.
- **Rules and edge cases:**
  1. Four questions with previews.
  2. Skip any.
  3. Changes can be undone.
  4. Stored in settings.
  5. Never asks for reasons.
  6. Reachable again from settings.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a setup sheet.
- **Repo placement:** `packages/core/src/guide/a11y-onboarding.ts` (new), tests `packages/core/tests/a11y-onboarding.test.ts` (new)
- **Dependencies:** STL-006, MAG-001
- **Acceptance:**
  - [ ] Four questions.
  - [ ] Preview.
  - [ ] Undo.
  - [ ] Reachable later.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-006 Release feature tours

- **Parent / sub-features:** TUT-001.
- **What it does:** A short tour for a major new feature, offered once and not forced.
- **Rules and edge cases:**
  1. Offered in what is new.
  2. Max 4 steps.
  3. Skip free.
  4. Not repeated.
  5. Accessible.
  6. Tours are data files.
- **Data:** tour data.
- **API and events:** none.
- **UI:** a tour sheet.
- **Repo placement:** `packages/core/src/guide/tours.ts` (new), tests `packages/core/tests/tours.test.ts` (new)
- **Dependencies:** CHG-001
- **Acceptance:**
  - [ ] Offered once.
  - [ ] Max four steps.
  - [ ] Skip free.
  - [ ] Data files.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-007 Empty state teaching

- **Parent / sub-features:** TUT-001.
- **What it does:** Empty states teach one action with a sample button that loads sample content.
- **Rules and edge cases:**
  1. Sample content is clearly labeled.
  2. Removing it is one action.
  3. Sample items are excluded from export.
  4. Sample never syncs.
  5. Both languages.
  6. Hidden after first real item.
- **Data:** sample flag.
- **API and events:** none.
- **UI:** a sample button.
- **Repo placement:** `packages/core/src/guide/sample-content.ts` (new), tests `packages/core/tests/sample-content.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] Labeled.
  - [ ] One action removal.
  - [ ] Excluded from export.
  - [ ] Never syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TUT-008 Support contact and feedback

- **Parent / sub-features:** TUT-001.
- **What it does:** A support route is in help with expected response time stated honestly.
- **Rules and edge cases:**
  1. Email and form routes.
  2. No account needed.
  3. Response time stated only if staffed (open).
  4. Attach a log bundle optionally (LOG-003).
  5. Language options.
  6. Receipt shown.
- **Data:** form.
- **API and events:** none.
- **UI:** a contact page.
- **Repo placement:** `packages/core/src/guide/support.ts` (new), tests `packages/core/tests/support.test.ts` (new)
- **Dependencies:** LOG-003, AXR-004
- **Acceptance:**
  - [ ] Routes.
  - [ ] No account.
  - [ ] Optional bundle.
  - [ ] Receipt.
- **Test plan:** manual.
- **Sources:** staffing not decided (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
