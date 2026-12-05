# 17.20 Capture to study and triage

**Status:** reachable - `packages/core/src/capture/triage.ts` exists and the import graph reaches it; `packages/core/tests/capture-triage.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover turning captures into study items, triage, relations, reminders and templates. Core capture is 17.1 to 17.16.

### CXS-001 Turn a capture into study items

- **Parent / sub-features:** CXS-000 capture to study. Children CXS-002 to CXS-008.
- **What it does:** From a capture, the user can create flashcard drafts, a note or a task, with the source linked.
- **Rules and edge cases:**
  1. Actions: card draft, note, task, reminder.
  2. Every created item links back to the capture and shows the link.
  3. Nothing is created without a tap on a preview.
  4. Drafts are marked draft until accepted.
  5. Deleting the capture asks about linked items.
  6. Created items follow their own spec rules.
- **Data:** `links(source_capture, target_id, kind)`, migration `067` (placeholder).
- **API and events:** event `capture.converted`.
- **UI:** an action sheet.
- **Repo placement:** `packages/core/src/capture/convert.ts` (new), tests `packages/core/tests/convert.test.ts` (new)
- **Dependencies:** CAP-001, RPI-001
- **Acceptance:**
  - [ ] Four actions exist.
  - [ ] Links shown both ways.
  - [ ] Preview before creating.
  - [ ] Delete asks about links.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified) for tasks.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-002 Suggest a destination

- **Parent / sub-features:** CXS-001.
- **What it does:** On capture, the app suggests a course or topic from words in the text, and the user confirms.
- **Rules and edge cases:**
  1. Suggestions use local word overlap with course names and tags, no model service.
  2. At most three suggestions are shown.
  3. No suggestion is applied without a tap.
  4. Wrong suggestions can be dismissed and are remembered for that source.
  5. Works offline.
  6. The method is described on the card in one line.
- **Data:** local index.
- **API and events:** none.
- **UI:** suggestion chips.
- **Repo placement:** `packages/core/src/capture/suggest.ts` (new), tests `packages/core/tests/suggest.test.ts` (new)
- **Dependencies:** CXS-001
- **Acceptance:**
  - [ ] Max three suggestions.
  - [ ] No auto apply.
  - [ ] Dismiss is remembered.
  - [ ] Works offline.
- **Test plan:** unit with fixtures.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** matching uses the Arabic fold.

### CXS-003 Inbox zero flow

- **Parent / sub-features:** CXS-001.
- **What it does:** A triage mode walks through the inbox one item at a time with keep, file, convert and discard.
- **Rules and edge cases:**
  1. Keyboard keys exist for each action.
  2. Progress shows as a count.
  3. Skip leaves the item.
  4. Undo is available for the last action.
  5. The mode can be left at any time.
  6. No guilt copy.
- **Data:** none.
- **API and events:** event `capture.triaged`.
- **UI:** a triage view.
- **Repo placement:** `packages/core/src/capture/triage.ts` (new), tests `packages/core/tests/triage.test.ts` (new)
- **Dependencies:** CXS-001, SWC-001
- **Acceptance:**
  - [ ] Four actions with keys.
  - [ ] Undo works.
  - [ ] Leave anytime.
  - [ ] Count shows.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-004 Related captures

- **Parent / sub-features:** CXS-001.
- **What it does:** A capture shows other captures with the same source or overlapping tags.
- **Rules and edge cases:**
  1. Related means same URL key or two shared tags.
  2. At most five items.
  3. Items are links, not copies.
  4. Hide related is a setting.
  5. No cross user data is used.
  6. Works offline.
- **Data:** derived.
- **API and events:** none.
- **UI:** a related list.
- **Repo placement:** `packages/core/src/capture/related.ts` (new), tests `packages/core/tests/related.test.ts` (new)
- **Dependencies:** BKL-005
- **Acceptance:**
  - [ ] Rule is as stated.
  - [ ] Max five.
  - [ ] Links only.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-005 Quote and attribution

- **Parent / sub-features:** CXS-001.
- **What it does:** A captured quote keeps its source and author text, and shows an attribution line wherever used.
- **Rules and edge cases:**
  1. Attribution is text from the source or the user.
  2. Missing attribution shows a prompt, not a guess.
  3. Attribution is kept when converting.
  4. Editing is allowed and marked edited.
  5. Export keeps it.
  6. Quotes over 500 characters warn about length (proposal).
- **Data:** fields.
- **API and events:** none.
- **UI:** an attribution line.
- **Repo placement:** `packages/core/src/capture/quote.ts` (new), tests `packages/core/tests/quote.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Never guessed.
  - [ ] Kept on convert.
  - [ ] Export keeps it.
  - [ ] Long quote warns.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-006 Capture reminders

- **Parent / sub-features:** CXS-001.
- **What it does:** A capture can have a reminder that returns it to the top at a chosen time.
- **Rules and edge cases:**
  1. Presets: tonight, tomorrow, next week.
  2. Reminders follow notification rules and quiet hours.
  3. A fired reminder offers snooze, file or done.
  4. Multiple reminders on one item are refused.
  5. Clearing is one action.
  6. Offline reminders fire from local schedule.
- **Data:** `remind_at`.
- **API and events:** event `capture.reminded`.
- **UI:** a reminder chip.
- **Repo placement:** `packages/core/src/capture/reminder.ts` (new), tests `packages/core/tests/reminder.test.ts` (new)
- **Dependencies:** NFH-001
- **Acceptance:**
  - [ ] Presets work.
  - [ ] Quiet hours respected.
  - [ ] Snooze works.
  - [ ] Offline fires.
- **Test plan:** unit.
- **Sources:** `packages/core/src/reminders/index.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-007 Pin and favorite captures

- **Parent / sub-features:** CXS-001.
- **What it does:** Captures can be pinned to the top of the inbox, up to 20.
- **Rules and edge cases:**
  1. Pins are shown in a separate group.
  2. Max 20 with a clear message.
  3. Pin order is manual and keyboard movable.
  4. Unpin is one action.
  5. Pins sync.
  6. Archived items lose their pin.
- **Data:** `pinned_at`.
- **API and events:** none.
- **UI:** a pin toggle.
- **Repo placement:** `packages/core/src/capture/pin.ts` (new), tests `packages/core/tests/pin.test.ts` (new)
- **Dependencies:** SWC-005
- **Acceptance:**
  - [ ] Max 20.
  - [ ] Manual order.
  - [ ] Syncs.
  - [ ] Archive clears pin.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### CXS-008 Capture templates for study

- **Parent / sub-features:** CXS-001.
- **What it does:** Templates prefill structure for lecture notes, book notes and meeting notes.
- **Rules and edge cases:**
  1. Three built in templates.
  2. Users can edit a copy, never the built in.
  3. Templates have headings and prompts only.
  4. Selecting a template never overwrites content.
  5. Template list syncs.
  6. Arabic and English versions exist.
- **Data:** `templates` table, migration `067` (placeholder).
- **API and events:** none.
- **UI:** a template picker.
- **Repo placement:** `packages/core/src/capture/study-templates.ts` (new), tests `packages/core/tests/study-templates.test.ts` (new)
- **Dependencies:** TPL-001
- **Acceptance:**
  - [ ] Three templates.
  - [ ] Built in is read only.
  - [ ] No overwrite.
  - [ ] Both languages.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic templates are written by hand and use RTL headings.
