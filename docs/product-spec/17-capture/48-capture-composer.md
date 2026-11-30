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
- **What it does:** Named tests for the capture composer: draft autosave, parts, shortcuts and accessibility, with fixed inputs and expected outcomes.
- **Rules and edge cases:**
  1. Draft: typing 'hello' then waiting 1000 ms (proposal debounce) writes one draft with body 'hello'; typing again within 1000 ms resets the wait; closing the composer flushes the draft at once.
  2. Draft: reopening after a crash restores the body and the cursor position within 1 character.
  3. Empty submit: body '' or ' ' (spaces only) is blocked with the message 'Write something first' and focus stays in the field; body 'a' submits.
  4. Parts: adding 3 attachments, 2 tags and 1 course gives a capture with `attachments.length` 3, `tags.length` 2 and one `courseId`; removing the second attachment leaves 2 in the original order.
  5. Part limit: the 21st attachment is refused with 'Up to 20 attachments' (proposal limit) and nothing is lost.
  6. Shortcut: Ctrl+Enter (Cmd+Enter on Apple) submits; plain Enter inserts a new line; a submit while a submit is running does nothing (single flight).
  7. Direction: a body that starts with Arabic letters gets `dir="rtl"` and one starting with Latin gets `dir="ltr"`, and a body starting with a digit uses the previous direction.
  8. After submit the composer clears, focus returns to the field and the announcement 'Captured' is made once.
- **Data:** Fixtures: three bodies (hello, spaces, Arabic), 21 attachment stubs, a fake clock and a fake draft store.
- **API and events:** Functions under test: `createComposer(store, clock)`, `submit`, `addAttachment`, `detectDir(text)`.
- **UI:** Render tests: error message is linked with `aria-describedby`; the submit button shows its shortcut in its accessible description.
- **Repo placement:** `packages/core/src/composer/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] One draft is written 1000 ms after the last key, and a close flushes immediately.
  - [ ] Spaces only is blocked and focus stays.
  - [ ] The 21st attachment is refused with the named message.
  - [ ] Ctrl+Enter submits and plain Enter does not.
  - [ ] Direction follows the first strong letter.
  - [ ] A double submit sends once.
- **Test plan:** Vitest `packages/core/tests/composer.test.ts`: `draft_written_after_1000ms`, `typing_resets_debounce`, `close_flushes_draft`, `crash_restore_body_and_cursor`, `spaces_only_blocked_focus_stays`, `three_attachments_two_tags_one_course`, `remove_second_attachment_keeps_order`, `attachment_21_refused`, `ctrl_enter_submits_enter_newline`, `double_submit_sends_once`, `dir_arabic_rtl_latin_ltr_digit_keeps`, `announces_captured_once`.
- **Sources:** our design
- **Baseline:** `[ ]` composer code does not exist in the repo; the capture payload shape it targets is in `apps/extension/src/capture.ts` (`buildReaderIngest`, `buildCardCreate`, read).
- **Arabic and RTL:** no direction-specific behavior.
