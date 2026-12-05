# 16.66 Keyboard first workflows

**Status:** reachable - `packages/core/src/keyfirst/flows.ts` exists and the import graph reaches it; `packages/core/tests/flows.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover heavy keyboard use: navigation, selection and bulk work without a pointer. Core accessibility is 16.1.

### KLM-001 Full keyboard path for each core flow

- **Parent / sub-features:** KLM-000 keyboard first. Children KLM-002 to KLM-008.
- **What it does:** Capture, file, read, annotate and review all work with the keyboard only.
- **Rules and edge cases:**
  1. Flow checklist.
  2. No pointer only steps.
  3. Shortcuts shown in menus.
  4. Test script per flow.
  5. Gaps tracked.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/flows.ts` (new), tests `packages/core/tests/flows.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Each flow completes by keyboard.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-002 List navigation and selection

- **Parent / sub-features:** KLM-001.
- **What it does:** Lists support arrows, space to select, shift ranges and select all.
- **Rules and edge cases:**
  1. Standard keys.
  2. Selection count announced.
  3. Bulk action menu key.
  4. Home End.
  5. Type ahead.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** KLM-001
- **Acceptance:**
  - [ ] Range select works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-003 Quick switcher

- **Parent / sub-features:** KLM-001.
- **What it does:** A switcher jumps to documents, courses and notes by typing.
- **Rules and edge cases:**
  1. Fuzzy match.
  2. Recent first.
  3. Arabic normalization.
  4. Open in split.
  5. Escape closes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/switcher.ts` (new), tests `packages/core/tests/switcher.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] Fuzzy match ranks recent.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-004 Vim style optional keys

- **Parent / sub-features:** KLM-001.
- **What it does:** Optional single key navigation in lists and reader, off by default.
- **Rules and edge cases:**
  1. Settings toggle.
  2. Documented keys.
  3. No conflict with typing.
  4. Disabled in inputs.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/vim.ts` (new), tests `packages/core/tests/vim.test.ts` (new)
- **Dependencies:** KLM-001
- **Acceptance:**
  - [ ] Off in inputs.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-005 Focus return and history

- **Parent / sub-features:** KLM-001.
- **What it does:** Back and forward keys move through visited views.
- **Rules and edge cases:**
  1. History stack.
  2. Keys proposal.
  3. Reader positions kept.
  4. Clear.
  5. Mobile back gesture parity.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** KLM-001
- **Acceptance:**
  - [ ] Back restores position.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-006 Text editing shortcuts

- **Parent / sub-features:** KLM-001.
- **What it does:** Standard text shortcuts work in all text fields.
- **Rules and edge cases:**
  1. Select word, line.
  2. Undo and redo.
  3. No overrides of OS keys.
  4. Custom ones listed.
  5. Test per OS.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/text.ts` (new), tests `packages/core/tests/text.test.ts` (new)
- **Dependencies:** KYB-005
- **Acceptance:**
  - [ ] Standard keys work.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-007 Menus and dialogs by keyboard

- **Parent / sub-features:** KLM-001.
- **What it does:** Menus open with a key, dialogs have default and cancel keys.
- **Rules and edge cases:**
  1. Enter and Escape rules.
  2. Mnemonics.
  3. Arrows in menus.
  4. Focus trap.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/dialogs.ts` (new), tests `packages/core/tests/dialogs.test.ts` (new)
- **Dependencies:** TRF-006
- **Acceptance:**
  - [ ] Enter and Escape work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### KLM-008 Keyboard usage telemetry off

- **Parent / sub-features:** KLM-001.
- **What it does:** No keystroke logging or analytics exist.
- **Rules and edge cases:**
  1. Statement.
  2. Code review rule.
  3. Test that no hooks exist, unverified.
  4. Audit.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/keyfirst/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** KLM-001
- **Acceptance:**
  - [ ] Audit finds no logging.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
