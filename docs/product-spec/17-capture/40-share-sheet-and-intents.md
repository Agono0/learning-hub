# 17.40 Share sheet and app intents

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover receiving shares, share targets, app intents and quick actions on mobile and desktop. Core capture is 17.1 to 17.16.

### SNB-001 Receive from the system share sheet
- **Parent / sub-features:** SNB-000 share intake. Children SNB-002 to SNB-008.
- **What it does:** The app appears in the share sheet for text, links, images, PDFs and audio.
- **Rules and edge cases:**
  1. Types are listed in the manifest.
  2. A confirm screen shows the item and destination.
  3. Large files copy in the background.
  4. Unknown types are refused with a message.
  5. Result is a capture with source share.
  6. Works signed out by queueing.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/receive.ts` (new), tests `packages/core/tests/receive.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-002 Share target choose course and tags
- **Parent / sub-features:** SNB-001.
- **What it does:** The share confirm screen lets the user pick course and tags quickly.
- **Rules and edge cases:**
  1. Last used choice preselected.
  2. One tap to save.
  3. Search to change.
  4. New tag inline.
  5. Inbox is the default.
  6. Keyboard reachable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/choose.ts` (new), tests `packages/core/tests/choose.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-003 Multiple items in one share
- **Parent / sub-features:** SNB-001.
- **What it does:** Sharing several items makes one capture each and one batch result.
- **Rules and edge cases:**
  1. Per item status.
  2. One undo for the batch.
  3. Failures listed.
  4. Order preserved.
  5. Cap of 50 items (proposal).
  6. Progress shown.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/multi.ts` (new), tests `packages/core/tests/multi.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-004 Quick actions and app intents
- **Parent / sub-features:** SNB-001.
- **What it does:** Home screen quick actions start a text, photo or voice capture.
- **Rules and edge cases:**
  1. Three actions.
  2. Names localized.
  3. Open directly to the capture.
  4. Works when locked only for voice if allowed.
  5. Disabled when signed out with a note.
  6. Tested on iOS and Android.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/quick.ts` (new), tests `packages/core/tests/quick.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-005 Share out from the app
- **Parent / sub-features:** SNB-001.
- **What it does:** Sharing a note, quote or citation uses the system sheet with plain text and a file option.
- **Rules and edge cases:**
  1. Plain text first.
  2. File export optional.
  3. Citation formatting from CIT-001.
  4. No private tags included.
  5. Preview before sharing.
  6. Cancel safe.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/share-out.ts` (new), tests `packages/core/tests/share-out.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-006 Shared item errors and recovery
- **Parent / sub-features:** SNB-001.
- **What it does:** Failed shares stay in a retry list.
- **Rules and edge cases:**
  1. Reason in text.
  2. Retry and delete.
  3. Persist across restarts.
  4. Size and type reasons.
  5. No silent loss.
  6. Count in badge.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** FDV-006
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-007 Desktop drag and drop and protocol links
- **Parent / sub-features:** SNB-001.
- **What it does:** Desktop accepts dropped files and links using a custom protocol for capture.
- **Rules and edge cases:**
  1. Protocol name proposal only.
  2. Links confirm before acting.
  3. No action without a prompt.
  4. Dropped files go through the same checks.
  5. Logged as capture events.
  6. Disabled option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/desktop.ts` (new), tests `packages/core/tests/desktop.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SNB-008 Share intake tests
- **Parent / sub-features:** SNB-001.
- **What it does:** Tests for each type, batch and error path.
- **Rules and edge cases:**
  1. Fixtures for six types.
  2. Batch tests.
  3. Error path tests.
  4. Signed out queue test.
  5. Manual device checks listed.
  6. CI for logic parts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/intake/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SNB-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
