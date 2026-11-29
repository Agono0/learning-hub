# 16.68 Keeping accessibility from regressing

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover ownership, design system rules and review habits that keep accessibility stable. Core accessibility is 16.1.

### MNT-001 Design system accessibility rules
- **Parent / sub-features:** MNT-000 maintenance. Children MNT-002 to MNT-008.
- **What it does:** Every shared component documents its keyboard, names, states and contrast.
- **Rules and edge cases:**
  1. Component docs template.
  2. Rules enforced in review.
  3. Examples for RTL.
  4. Version notes.
  5. Owner.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/design-system.ts` (new), tests `packages/core/tests/design-system.test.ts` (new)
- **Dependencies:** DPL-001
- **Acceptance:**
  - [ ] Each component documented.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-002 Definition of done
- **Parent / sub-features:** MNT-001.
- **What it does:** Features are done only when the accessibility rows pass.
- **Rules and edge cases:**
  1. Row list.
  2. Per feature note.
  3. Reviewer sign off.
  4. Exceptions logged.
  5. Template.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/dod.ts` (new), tests `packages/core/tests/dod.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Rows enforced.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-003 Pull request checklist
- **Parent / sub-features:** MNT-001.
- **What it does:** A short checklist in PR descriptions covers keyboard, names, contrast and motion.
- **Rules and edge cases:**
  1. Template file.
  2. Reviewer reads.
  3. Auto comment optional.
  4. Links.
  5. Update when needed.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/pr.ts` (new), tests `packages/core/tests/pr.test.ts` (new)
- **Dependencies:** MNT-002
- **Acceptance:**
  - [ ] Template in repo.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-004 Component snapshot tests
- **Parent / sub-features:** MNT-001.
- **What it does:** Snapshot of the accessibility tree per component.
- **Rules and edge cases:**
  1. Tree snapshot.
  2. Diff review.
  3. Stable names.
  4. RTL variant.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/snapshots.ts` (new), tests `packages/core/tests/snapshots.test.ts` (new)
- **Dependencies:** GRP-008
- **Acceptance:**
  - [ ] Diffs reviewed.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-005 Training notes for contributors
- **Parent / sub-features:** MNT-001.
- **What it does:** A short guide for new contributors on accessibility basics.
- **Rules and edge cases:**
  1. One page.
  2. Examples.
  3. Tools.
  4. Links.
  5. Updated yearly.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/guide.ts` (new), tests `packages/core/tests/guide.test.ts` (new)
- **Dependencies:** MNT-001
- **Acceptance:**
  - [ ] Guide exists.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-006 Bug intake and triage
- **Parent / sub-features:** MNT-001.
- **What it does:** A label and a route for accessibility bugs with severity.
- **Rules and edge cases:**
  1. Label.
  2. Template.
  3. Triage weekly.
  4. Severity from FNL.
  5. Close with test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/bugs.ts` (new), tests `packages/core/tests/bugs.test.ts` (new)
- **Dependencies:** FNL-006
- **Acceptance:**
  - [ ] Label used.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-007 Third party component review
- **Parent / sub-features:** MNT-001.
- **What it does:** New libraries are checked for accessibility before use.
- **Rules and edge cases:**
  1. Checklist.
  2. Keyboard and names.
  3. Fallback plan.
  4. Open license only.
  5. Record.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/libs.ts` (new), tests `packages/core/tests/libs.test.ts` (new)
- **Dependencies:** MNT-001
- **Acceptance:**
  - [ ] Record per library.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MNT-008 Dashboard of status
- **Parent / sub-features:** MNT-001.
- **What it does:** A simple page lists audit status per area.
- **Rules and edge cases:**
  1. Rows.
  2. Last checked.
  3. Owner.
  4. Open defects.
  5. No scores.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/maint/dashboard.ts` (new), tests `packages/core/tests/dashboard.test.ts` (new)
- **Dependencies:** FNL-008
- **Acceptance:**
  - [ ] Rows shown.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
