# 16.18 Handoff and continuity between devices

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover moving from one device to another without losing the place: continuing a reading position, carrying a capture draft, and picking up a review session. Cross device sync mechanics live in folder 26; this file is the user-facing handoff. Verified anchors: `packages/db/src/sync.ts` and `packages/core/src/crypto-sync.ts` exist, so the transport is settled and this file is about what travels. Research: `research/obsidian-inventory-17-mobile.md` (verified), `research/gap7-platform-accessibility-performance.md` (verified).

### HND-001 Continue where I stopped, on another device

- **Parent / sub-features:** HND-000 continuity. Children HND-002 draft handoff, HND-003 session handoff, HND-004 conflict rules, HND-005 offline devices, HND-006 what never travels, HND-007 explicit send, HND-008 when it does not work.
- **What it does:** Opening the app on a second device offers the document and position the user was reading on the first, within a few seconds of the position changing.
- **Rules and edge cases:**
  1. The reading position syncs on page change and on background, with the device name stored.
  2. The second device shows a continue card only when the position came from another device and is newer than its own.
  3. Accepting the card opens the document at that position; dismissing it keeps the local position and suppresses the card for that document for a day.
  4. A position older than 24 hours does not produce a card.
  5. The card names the device in the user's own words, taken from the device name the user set.
  6. The position is stored per document, not per page, so a rotated or reordered page still resolves (PGM-002).
  7. The card appears once per document per session.
- **Data:** `reading_positions.device_id`, `reading_positions.device_label`, migration `058` (placeholder).
- **API and events:** positions travel through the existing sync; event `reading.position_synced`.
- **UI:** a continue card on the shelf and on the document screen.
- **Repo placement:** `packages/core/src/continuity/reading.ts` (new), tests `packages/core/tests/continuity-reading.test.ts` (new).
- **Dependencies:** SHE-001, `packages/db/src/sync.ts`, PGM-002.
- **Acceptance:**
  - [ ] A newer position from another device produces one card.
  - [ ] Dismissing suppresses it for a day.
  - [ ] A position over 24 hours old produces no card.
  - [ ] The card names the device.
- **Test plan:** unit on the newer and older cases, manual two device test, dismissal check.
- **Sources:** `packages/db/src/sync.ts` (verified), our design.
- **Baseline:** `[ ]` positions sync per document but no handoff exists.
- **Arabic and RTL:** the card follows interface direction and the device label shows as the user wrote it.

### HND-002 Carrying a capture draft across devices

- **Parent / sub-features:** HND-001.
- **What it does:** A clip draft started on the phone can be finished on the desktop, with its text, title and chosen destination intact.
- **Rules and edge cases:**
  1. A draft is saved locally first and offered to sync only when the user chooses send to another device.
  2. The draft carries text, title, tags, destination choice and attachments under the size cap.
  3. A draft is not synced automatically, because a half written capture is private until the user decides.
  4. A sent draft appears on the other device as a draft, not as an inbox item.
  5. Sending the same draft twice replaces the previous one on the receiving device.
  6. A draft expires after seven days if not finished, on both devices.
  7. Accepting a draft on the second device removes it from the first.
- **Data:** `capture_drafts` (id, text, title, tags, destination, attachments, expires at), migration `058` (placeholder).
- **API and events:** `POST /api/capture/drafts/:id/send`; events `capture.draft_sent`, `capture.draft_expired`.
- **UI:** a send to another device action with a device list, and a drafts section on the receiving device.
- **Repo placement:** `packages/core/src/continuity/drafts.ts` (new), tests `packages/core/tests/continuity-drafts.test.ts` (new).
- **Dependencies:** HND-001, CST-004, INX-004.
- **Acceptance:**
  - [ ] Drafts sync only when sent.
  - [ ] A sent draft arrives as a draft, not an item.
  - [ ] Sending twice replaces rather than duplicates.
  - [ ] Drafts expire at seven days.
- **Test plan:** unit on send and expiry, manual two device handoff.
- **Sources:** our design.
- **Baseline:** `[ ]` drafts are local only.
- **Arabic and RTL:** draft text keeps its own direction and the drafts list follows interface direction.

### HND-003 Handing a study session to another device

- **Parent / sub-features:** HND-001.
- **What it does:** A review session started on one device can be continued on another from the same card, without recounting the cards already answered.
- **Rules and edge cases:**
  1. The session state travels as a set of answered card ids and the current card, not as a replay of every answer.
  2. The second device continues at the first unanswered card.
  3. A card answered on both devices counts once, with the later answer kept.
  4. A session can be active on one device at a time; starting it elsewhere asks whether to move it.
  5. Moving a session marks the first device as inactive with a line, so the user is not answering into a dead session.
  6. Session statistics are computed from the answered set, not from a counter, so no double counting is possible.
  7. A session that ends on either device ends everywhere.
- **Data:** `study_sessions.answered_ids` JSON, `study_sessions.active_device_id`, migration `058` (placeholder).
- **API and events:** `POST /api/review/sessions/:id/move`; events `review.session_moved`, `review.session_ended`.
- **UI:** a continue session card on the second device and a moved line on the first.
- **Repo placement:** `packages/core/src/continuity/sessions.ts` (new), tests `packages/core/tests/continuity-sessions.test.ts` (new).
- **Dependencies:** HND-001, PLN-132, PLN-133.
- **Acceptance:**
  - [ ] The second device continues at the first unanswered card.
  - [ ] A card answered twice counts once.
  - [ ] Moving marks the first device inactive.
  - [ ] Ending on either device ends everywhere.
- **Test plan:** unit on the answered set and double answer, manual two device session move.
- **Sources:** our design.
- **Baseline:** `[ ]` sessions are single device.
- **Arabic and RTL:** the moved line follows interface language.

### HND-004 When both devices changed the same thing

- **Parent / sub-features:** HND-001.
- **What it does:** Two devices editing the same note, position or draft produce one result with a stated rule, not a silent overwrite.
- **Rules and edge cases:**
  1. Reading positions take the latest write, and the rule is stated in the settings section.
  2. Note text changes merge by block where the blocks are disjoint, and otherwise keep both versions with a comparison action.
  3. A draft edited on both devices keeps both as two drafts with the device name in the title.
  4. An ink page edited on both devices keeps both stroke sets and marks the page merged (INB-007).
  5. A deletion on one device and an edit on the other restores the edit and states what happened.
  6. Every conflict outcome is listed once in a conflict log the user can open.
  7. No conflict resolution is applied twice.
- **Data:** `conflict_log` (kind, item id, outcome, created at), migration `058` (placeholder).
- **API and events:** merge on sync; events `sync.conflict_merged`, `sync.conflict_kept_both`.
- **UI:** a conflict log in settings and a compare action on the affected item.
- **Repo placement:** `packages/core/src/continuity/conflicts.ts` (new), tests `packages/core/tests/continuity-conflicts.test.ts` (new).
- **Dependencies:** HND-001, INB-007, INX-007.
- **Acceptance:**
  - [ ] Disjoint note blocks merge and overlapping ones keep both.
  - [ ] Both drafts survive with device names.
  - [ ] A delete and edit restores the edit with a line.
  - [ ] Each conflict is logged once.
- **Test plan:** unit on the four cases, manual two device edits.
- **Sources:** `packages/db/src/sync.ts` (verified sync model), our design.
- **Baseline:** `[~]` sync exists; conflict outcomes are not user visible.
- **Arabic and RTL:** the compare view shows each version with its own direction.

### HND-005 A device that has been offline for a week

- **Parent / sub-features:** HND-001.
- **What it does:** A device that returns after a long absence catches up without duplicating items, and says what changed while it was away.
- **Rules and edge cases:**
  1. Catch-up is incremental and idempotent, per INX-007 rules for imported content.
  2. The returning device shows one summary line: three documents updated, one conflict kept both.
  3. A queue from a device offline for a week drains in the same bounded way as a reconnect (ODN-005).
  4. A queued write older than 30 days is reported once before it is sent.
  5. A document deleted on another device while this one was away is removed locally with a line, not restored.
  6. The catch-up never blocks the interface; the reading view works while it runs.
  7. A second catch-up while one is running is refused.
- **Data:** reads the sync cursors and the conflict log.
- **API and events:** catch-up through the sync path; event `sync.catch_up_finished`.
- **UI:** one summary line with a details action.
- **Repo placement:** `packages/core/src/continuity/catch-up.ts` (new), tests `packages/core/tests/continuity-catchup.test.ts` (new).
- **Dependencies:** HND-004, ODN-005, INX-007.
- **Acceptance:**
  - [ ] Catch-up is idempotent.
  - [ ] One summary line reports the changes.
  - [ ] A remote deletion is applied with a line.
  - [ ] The interface stays usable during catch-up.
- **Test plan:** unit on the idempotency, manual week long offline device, summary check.
- **Sources:** our design.
- **Baseline:** `[ ]` no catch-up summary exists.
- **Arabic and RTL:** the summary follows interface language.

### HND-006 What never travels

- **Parent / sub-features:** HND-001.
- **What it does:** A short list of things stay on the device they were made on, and the settings section states it.
- **Rules and edge cases:**
  1. Private marked captures never sync (CPA-005).
  2. Device permissions and device settings never sync (CPS-006).
  3. A local draft never syncs unless explicitly sent (HND-002).
  4. An uncommitted ink stroke segment never syncs.
  5. Screen reader and text size preferences stay local per device.
  6. A search index is rebuilt per device, not copied.
  7. The list is shown in the settings section so a missing item on another device is explainable.
- **Data:** none.
- **API and events:** the sync layer refuses these kinds.
- **UI:** a short list in the settings section.
- **Repo placement:** `packages/core/src/continuity/scope.ts` (new), tests `packages/core/tests/continuity-scope.test.ts` (new).
- **Dependencies:** HND-001, CPA-005, CPS-006.
- **Acceptance:**
  - [ ] Private items never appear on another device.
  - [ ] Device settings stay local.
  - [ ] Unsent drafts stay local.
  - [ ] The list is user visible.
- **Test plan:** unit on the refusal list, manual two device check for each kind.
- **Sources:** our design.
- **Baseline:** `[ ]` no scope rule exists.
- **Arabic and RTL:** the list follows interface direction.

### HND-007 Explicit send instead of magic

- **Parent / sub-features:** HND-001.
- **What it does:** Beyond the continue card, anything the user sends to another device is an explicit action with a device list, so nothing arrives unasked.
- **Rules and edge cases:**
  1. Send to device is available on a document, a draft and a session.
  2. The device list names each device with its last seen time.
  3. An offline device is listed with a queued mark and receives on return.
  4. Sending a document sends a reference, not a copy, when the other device already has it.
  5. Sending a large document offers download now or later.
  6. A send is confirmed with one line on the sending device.
  7. Nothing is sent to a device that was removed from the account.
- **Data:** `device_sends` (from device, to device, kind, item id, state), migration `058` (placeholder).
- **API and events:** `POST /api/continuity/send`; event `continuity.sent`.
- **UI:** a send to device action with the device list.
- **Repo placement:** `packages/core/src/continuity/send.ts` (new), tests `packages/core/tests/continuity-send.test.ts` (new).
- **Dependencies:** HND-001, HND-002, DISC-031.
- **Acceptance:**
  - [ ] Three kinds can be sent.
  - [ ] An offline device queues and receives on return.
  - [ ] A reference is sent when the document already exists there.
  - [ ] A removed device is never a target.
- **Test plan:** unit on the send states, manual send with one device offline, removed device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no send exists.
- **Arabic and RTL:** the device list follows interface direction.

### HND-008 When handoff does not work

- **Parent / sub-features:** HND-001.
- **What it does:** A missing card, a stale position or a device that never receives is explained in one line with the one thing the user can check.
- **Rules and edge cases:**
  1. No second device on the account means no card, and the settings section says that plainly.
  2. A device that has not synced in seven days is marked stale in the device list with its last seen time.
  3. A card that does not appear offers a refresh action that forces one sync.
  4. A send that has not arrived after an hour is marked delayed with the device state.
  5. A failing sync shows one line and does not block any feature.
  6. The diagnostics action copies the device list and the last sync times, with no content.
  7. The user is never told to reinstall as a first step.
- **Data:** reads sync cursors and device list.
- **API and events:** `GET /api/continuity/devices`; event `sync.diagnosed`.
- **UI:** a devices section with states and one refresh action.
- **Repo placement:** `apps/web/app/settings/` (extend), tests `apps/web/tests/continuity-diagnostics.test.ts` (new).
- **Dependencies:** HND-001, HND-007.
- **Acceptance:**
  - [ ] No second device is explained.
  - [ ] A stale device is marked with its last seen time.
  - [ ] Refresh forces one sync.
  - [ ] Diagnostics copy contains no content.
- **Test plan:** manual with one and two devices, stale device simulation, diagnostics check.
- **Sources:** our design.
- **Baseline:** `[ ]` no diagnostics exist.
- **Arabic and RTL:** the device section follows interface direction.
