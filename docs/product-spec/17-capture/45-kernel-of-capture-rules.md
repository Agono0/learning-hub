# 17.45 Capture routing rules

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover rules that route captures to courses, tags and tasks. Core capture is 17.1 to 17.16.

### KRN-001 Rule model
- **Parent / sub-features:** KRN-000 routing rules. Children KRN-002 to KRN-008.
- **What it does:** A rule has conditions, actions and an order, all stored as plain data.
- **Rules and edge cases:**
  1. Conditions: source, text contains, host, type, time.
  2. Actions: tag, course, task, pin.
  3. First match or all match setting.
  4. Rule names required.
  5. Max 100 rules (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** CLS-001
- **Acceptance:**
  - [ ] Rule saved and applied.
  - [ ] Order respected.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-002 Rule editor
- **Parent / sub-features:** KRN-001.
- **What it does:** A simple editor builds rules from lists, with a text preview.
- **Rules and edge cases:**
  1. Add condition and action rows.
  2. Preview in a sentence.
  3. Keyboard friendly.
  4. Validation messages.
  5. Arabic labels.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/editor.ts` (new), tests `packages/core/tests/editor.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Preview sentence correct.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-003 Test a rule on past items
- **Parent / sub-features:** KRN-001.
- **What it does:** Dry run shows which existing captures would match.
- **Rules and edge cases:**
  1. Count and sample.
  2. No change made.
  3. Apply to selection option.
  4. Undo of apply.
  5. Time limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/dryrun.ts` (new), tests `packages/core/tests/dryrun.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Dry run changes nothing.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-004 Rule conflicts and loops
- **Parent / sub-features:** KRN-001.
- **What it does:** Rules cannot trigger each other in loops and conflicts are shown.
- **Rules and edge cases:**
  1. Rules run once per capture.
  2. Conflicting actions listed.
  3. Order resolves.
  4. Warning in editor.
  5. Test with two rules.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] No loops.
  - [ ] Warning shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-005 Rules sync and export
- **Parent / sub-features:** KRN-001.
- **What it does:** Rules sync across devices and export as a file.
- **Rules and edge cases:**
  1. JSON file format with version.
  2. Import validates.
  3. Local only fields excluded.
  4. Merge by id.
  5. Conflict by timestamp.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Import validates.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-006 Rule suggestions from habits
- **Parent / sub-features:** KRN-001.
- **What it does:** The app may suggest a rule after repeated manual moves, computed locally.
- **Rules and edge cases:**
  1. After 5 same moves (proposal).
  2. Suggestion only.
  3. Dismiss and never again.
  4. No cloud model.
  5. Explained in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Suggest after 5.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-007 Rules on extension and share captures
- **Parent / sub-features:** KRN-001.
- **What it does:** Rules apply to captures from every source with source as a condition.
- **Rules and edge cases:**
  1. Source values listed.
  2. Host match for web.
  3. Test on each source.
  4. Offline apply on sync.
  5. Order stable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/sources.ts` (new), tests `packages/core/tests/sources.test.ts` (new)
- **Dependencies:** EXN-002
- **Acceptance:**
  - [ ] All sources covered.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KRN-008 Rule logs
- **Parent / sub-features:** KRN-001.
- **What it does:** Each applied rule is logged on the capture so users see why it moved.
- **Rules and edge cases:**
  1. Log line per rule.
  2. Visible in item details.
  3. Clear on request.
  4. No content in logs.
  5. Search by rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/rules/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** KRN-001
- **Acceptance:**
  - [ ] Log visible.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
