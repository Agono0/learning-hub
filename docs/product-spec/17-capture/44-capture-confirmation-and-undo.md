# 17.44 Capture confirmation and undo

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the user sees after capturing and how to undo. Core capture is 17.1 to 17.16.

### ORB-001 Confirmation toast and badge
- **Parent / sub-features:** ORB-000 confirmation. Children ORB-002 to ORB-008.
- **What it does:** After capture a short confirmation shows the destination and an undo action.
- **Rules and edge cases:**
  1. Toast 5 seconds at least (proposal).
  2. Text names the destination.
  3. Undo in the toast.
  4. Screen reader announces once.
  5. Badge shows inbox count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/toast.ts` (new), tests `packages/core/tests/toast.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Toast has undo.
  - [ ] Announced once.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-002 Undo window
- **Parent / sub-features:** ORB-001.
- **What it does:** Undo deletes the capture and its media if nothing else uses it.
- **Rules and edge cases:**
  1. Window 30 seconds in the toast, longer from inbox trash.
  2. Edited captures ask first.
  3. Linked items warn.
  4. Media removed after window.
  5. Result stated.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Undo removes capture.
  - [ ] Linked warns.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-003 Inbox trash and restore
- **Parent / sub-features:** ORB-001.
- **What it does:** Deleted captures stay 30 days in a trash list.
- **Rules and edge cases:**
  1. Restore and delete forever.
  2. Count and age shown.
  3. Auto purge after 30 days (proposal).
  4. Media purge with it.
  5. Search excludes trash.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/trash.ts` (new), tests `packages/core/tests/trash.test.ts` (new)
- **Dependencies:** ORB-002
- **Acceptance:**
  - [ ] Restore works.
  - [ ] Purge after 30 days.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-004 Silent capture mode
- **Parent / sub-features:** ORB-001.
- **What it does:** A setting reduces confirmations for quick repeat capture.
- **Rules and edge cases:**
  1. Off by default.
  2. Only a haptic or short sound.
  3. Never silent on errors.
  4. Visible badge still updates.
  5. Per device.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/silent.ts` (new), tests `packages/core/tests/silent.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Errors still show.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-005 Capture receipts for long items
- **Parent / sub-features:** ORB-001.
- **What it does:** Large items show progress and a final receipt.
- **Rules and edge cases:**
  1. Receipt has size and time.
  2. Failure receipt has reason.
  3. Kept in activity list.
  4. Cleared after 14 days.
  5. Link to item.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/receipt.ts` (new), tests `packages/core/tests/receipt.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Receipt shows size.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-006 Wrong destination fix
- **Parent / sub-features:** ORB-001.
- **What it does:** One tap moves a just captured item to another course or tag.
- **Rules and edge cases:**
  1. Move action in the toast and item.
  2. Recent destinations first.
  3. Keeps capture time.
  4. Undo of move.
  5. Audit entry.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/move.ts` (new), tests `packages/core/tests/move.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Move keeps time.
  - [ ] Undo works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-007 Accessibility of confirmations
- **Parent / sub-features:** ORB-001.
- **What it does:** Confirmations meet the announcement policy and do not trap focus.
- **Rules and edge cases:**
  1. Uses LNS policy.
  2. Toast reachable by keyboard.
  3. Does not steal focus.
  4. Timers pause on focus.
  5. Reduced motion respected.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Timer pauses on focus.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-008 Confirmation copy list
- **Parent / sub-features:** ORB-001.
- **What it does:** All confirmation texts are listed in one file in both languages.
- **Rules and edge cases:**
  1. Plain words.
  2. Arabic reviewed.
  3. No exclamation overuse.
  4. Placeholders documented.
  5. Lint for missing keys.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] No missing keys.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
