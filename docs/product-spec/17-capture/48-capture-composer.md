# 17.48 Capture composer

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the in app composer for quick notes and mixed captures. Core capture is 17.1 to 17.16.

### CMP-001 Composer basics
- **Parent / sub-features:** CMP-000 composer. Children CMP-002 to CMP-008.
- **What it does:** One input accepts text, then adds attachments, tags and course.
- **Rules and edge cases:**
  1. Autosave drafts.
  2. Submit by shortcut.
  3. Empty submit blocked with message.
  4. Cursor stays.
  5. Both directions of text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/basic.ts` (new), tests `packages/core/tests/basic.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Draft survives restart.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-002 Mixed content in one capture
- **Parent / sub-features:** CMP-001.
- **What it does:** A capture can hold text, images, audio and links as parts.
- **Rules and edge cases:**
  1. Parts ordered.
  2. Reorder.
  3. Remove part.
  4. Limits per part.
  5. Preview.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/parts.ts` (new), tests `packages/core/tests/parts.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Parts stored in order.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-003 Inline formatting
- **Parent / sub-features:** CMP-001.
- **What it does:** Basic formatting: bold, italic, lists, links and code.
- **Rules and edge cases:**
  1. Markdown shortcuts.
  2. Toolbar optional.
  3. Paste rules per CBH.
  4. Export clean.
  5. RTL lists.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/format.ts` (new), tests `packages/core/tests/format.test.ts` (new)
- **Dependencies:** CBH-004
- **Acceptance:**
  - [ ] Markdown round trips.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-004 Mentions of courses and links to notes
- **Parent / sub-features:** CMP-001.
- **What it does:** Typing a trigger links courses, notes or sources.
- **Rules and edge cases:**
  1. Trigger characters proposal.
  2. List with search.
  3. Keyboard pick.
  4. Broken link style.
  5. Stored by id.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/links.ts` (new), tests `packages/core/tests/links.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Links by id.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-005 Dictation in the composer
- **Parent / sub-features:** CMP-001.
- **What it does:** System dictation works and Arabic is supported where the OS allows.
- **Rules and edge cases:**
  1. No custom speech service.
  2. Language switch.
  3. Punctuation by OS.
  4. Indicator state.
  5. Offline where OS allows.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/dictation.ts` (new), tests `packages/core/tests/dictation.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Works with OS dictation.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-006 Draft storage and recovery
- **Parent / sub-features:** CMP-001.
- **What it does:** Drafts are kept locally and shown as a list.
- **Rules and edge cases:**
  1. Per draft id.
  2. Recover after crash.
  3. Delete.
  4. Age limit 30 days.
  5. Not synced until submitted (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/drafts.ts` (new), tests `packages/core/tests/drafts.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Crash recovery works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-007 Composer on small screens
- **Parent / sub-features:** CMP-001.
- **What it does:** The composer works above the keyboard and respects safe areas.
- **Rules and edge cases:**
  1. Toolbar above keyboard.
  2. No overlap.
  3. Landscape.
  4. Floating keyboard.
  5. Tablet split.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/small.ts` (new), tests `packages/core/tests/small.test.ts` (new)
- **Dependencies:** DSP-001
- **Acceptance:**
  - [ ] No overlap in tests.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CMP-008 Composer tests
- **Parent / sub-features:** CMP-001.
- **What it does:** Tests for drafts, parts and shortcuts.
- **Rules and edge cases:**
  1. Draft cases.
  2. Part cases.
  3. Shortcut cases.
  4. A11y checks.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/composer/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
