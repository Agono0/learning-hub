# 17.25 Inbox rules and automation

**Status:** reachable - `packages/core/src/capture/auto-tags.ts` exists and the import graph reaches it; `packages/core/tests/capture-auto-tags.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover rules, conflicts, auto tags, weekly review, quotas, local hooks and folder import. Core capture is 17.1 to 17.16.

### RLS-001 Inbox rules

- **Parent / sub-features:** RLS-000 rules. Children RLS-002 to RLS-008.
- **What it does:** Simple rules file new captures by source, tag or words, with a preview before enabling.
- **Rules and edge cases:**
  1. A rule has one condition and one action.
  2. Conditions: source, contains word, has tag.
  3. Actions: add tag, file to course, pin.
  4. Rules run in order and stop on first match by choice.
  5. Preview shows what the last 20 captures would do.
  6. No rule deletes anything.
- **Data:** `capture_rules`, migration `073` (placeholder).
- **API and events:** event `capture.rule_applied`.
- **UI:** a rules page.
- **Repo placement:** `packages/core/src/capture/rules.ts` (new), tests `packages/core/tests/rules.test.ts` (new)
- **Dependencies:** BKL-006, CXS-002
- **Acceptance:**
  - [ ] One condition one action.
  - [ ] Preview of 20.
  - [ ] No delete action.
  - [ ] Order is explicit.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLS-002 Rule conflicts and undo

- **Parent / sub-features:** RLS-001.
- **What it does:** The app flags rules that conflict and lets the user undo a rule's effect.
- **Rules and edge cases:**
  1. Two rules setting different courses conflict.
  2. Conflicts show before saving.
  3. Undo reverts items touched by the last run.
  4. History lists last 100 applications.
  5. A paused rule does nothing.
  6. Rules sync.
- **Data:** rule log.
- **API and events:** none.
- **UI:** a conflict notice.
- **Repo placement:** `packages/core/src/capture/rule-conflicts.ts` (new), tests `packages/core/tests/rule-conflicts.test.ts` (new)
- **Dependencies:** RLS-001
- **Acceptance:**
  - [ ] Conflicts flagged.
  - [ ] Undo works.
  - [ ] History 100.
  - [ ] Pause works.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLS-003 Auto tags from patterns

- **Parent / sub-features:** RLS-001.
- **What it does:** Patterns such as a course code in text add a tag automatically.
- **Rules and edge cases:**
  1. Patterns are simple strings or numbers lists.
  2. No model service is used.
  3. Auto tags are marked auto.
  4. They can be removed and stay removed for that item.
  5. Patterns are per user.
  6. Test with Arabic and Latin text.
- **Data:** patterns.
- **API and events:** none.
- **UI:** a tag chip marked auto.
- **Repo placement:** `packages/core/src/capture/auto-tags.ts` (new), tests `packages/core/tests/auto-tags.test.ts` (new)
- **Dependencies:** RLS-001
- **Acceptance:**
  - [ ] Marked auto.
  - [ ] Removal sticks.
  - [ ] Per user.
  - [ ] Both scripts.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** pattern matching uses the Arabic fold.

### RLS-004 Scheduled inbox review

- **Parent / sub-features:** RLS-001.
- **What it does:** A weekly review prompt lists unfiled items with one tap file.
- **Rules and edge cases:**
  1. Day and time are chosen by the user.
  2. Off by default.
  3. Prompt follows quiet hours.
  4. List shows up to 20 oldest.
  5. Skip once or turn off.
  6. No guilt wording.
- **Data:** prefs.
- **API and events:** event `capture.review_prompt`.
- **UI:** a review card.
- **Repo placement:** `packages/core/src/capture/weekly-review.ts` (new), tests `packages/core/tests/weekly-review.test.ts` (new)
- **Dependencies:** NFH-001, CXS-003
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Quiet hours.
  - [ ] 20 oldest.
  - [ ] No guilt.
- **Test plan:** unit.
- **Sources:** `packages/core/src/reminders/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLS-005 Capture quotas and fairness

- **Parent / sub-features:** RLS-001.
- **What it does:** Per user capture limits are stated, and hitting a limit explains what to do.
- **Rules and edge cases:**
  1. Limits: items per day and total size (values open, unverified).
  2. Warning at 80 percent.
  3. At the limit new captures wait locally.
  4. Nothing is dropped.
  5. Limits are shown on the usage page.
  6. Limits are the same for every user unless a plan changes them (no paid tiers assumed).
- **Data:** counters.
- **API and events:** event `capture.limit`.
- **UI:** a limit banner.
- **Repo placement:** `packages/core/src/capture/quotas.ts` (new), tests `packages/core/tests/quotas.test.ts` (new)
- **Dependencies:** CHR-003
- **Acceptance:**
  - [ ] Warning at 80 percent.
  - [ ] Nothing dropped.
  - [ ] Shown on usage page.
  - [ ] Same for all.
- **Test plan:** unit.
- **Sources:** limit values undecided (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLS-006 Webhook free integration hooks

- **Parent / sub-features:** RLS-001.
- **What it does:** Local only shortcuts and share targets let other apps send captures with no cloud service.
- **Rules and edge cases:**
  1. Share targets on mobile.
  2. Shortcuts actions on supported platforms.
  3. Desktop drop folder via WNM-004 style watch.
  4. No third party tokens are stored.
  5. Each hook shows in a list with a disable.
  6. Data size follows file rules.
- **Data:** hook list.
- **API and events:** none.
- **UI:** a hooks page.
- **Repo placement:** `packages/core/src/capture/hooks.ts` (new), tests `packages/core/tests/hooks.test.ts` (new)
- **Dependencies:** BKL-002, WNM-004
- **Acceptance:**
  - [ ] Share target works.
  - [ ] No tokens.
  - [ ] Disable works.
  - [ ] Size rules.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RLS-007 Import from plain folders

- **Parent / sub-features:** RLS-001.
- **What it does:** A chosen folder of text and Markdown files becomes captures, with a preview.
- **Rules and edge cases:**
  1. Folder choice via the OS picker.
  2. Preview shows counts and names.
  3. Files are copied, not moved.
  4. Duplicates follow BKL-005 style by hash.
  5. Failed files are listed.
  6. Encoding is detected, UTF-8 preferred.
- **Data:** import job.
- **API and events:** event `capture.import_done`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/folder-import.ts` (new), tests `packages/core/tests/folder-import.test.ts` (new)
- **Dependencies:** FDV-007
- **Acceptance:**
  - [ ] Preview counts.
  - [ ] Copy not move.
  - [ ] Hash dupes.
  - [ ] Failures listed.
- **Test plan:** fixture folder.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic encodings such as Windows 1256 are detected and tested (unverified).

### RLS-008 Rule and automation tests

- **Parent / sub-features:** RLS-001.
- **What it does:** Rules have fixtures covering order, conflicts and undo.
- **Rules and edge cases:**
  1. Fixture of 50 captures.
  2. Cases per condition type.
  3. Undo restores state.
  4. Rule order tested.
  5. Arabic and Latin cases.
  6. Results real.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/rule-tests.ts` (new), tests `packages/core/tests/rule-tests.test.ts` (new)
- **Dependencies:** RLS-001
- **Acceptance:**
  - [ ] 50 captures.
  - [ ] Undo restores.
  - [ ] Order tested.
  - [ ] Both scripts.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
