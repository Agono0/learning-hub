# 17.14 Inbox triage and review

**Status:** reachable - `apps/web/app/inbox/page.tsx` exists and the import graph reaches it; `packages/core/tests/inbox-empty.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what happens to an item after it lands: how the inbox is read, how items are accepted, merged, deferred or discarded, and how the inbox reaches zero without losing anything. Capture itself is 17.1 to 17.6 and the queue is 17.8. Verified anchor: `packages/core/src/reading.ts` holds the triage pattern used for highlights (states 0 new, 1 kept, 2 discarded), which this file follows for capture items so the two behave the same way. Research: `research/gap5-templates-clipping-capture-v2.md` (verified), `research/evernote-inventory-01-notes.md` (verified).

### ITG-001 The inbox is a queue, not a folder

- **Parent / sub-features:** ITG-000 triage. Children ITG-002 accept, ITG-003 merge, ITG-004 defer, ITG-005 discard, ITG-006 bulk triage, ITG-007 zero inbox, ITG-008 triage rules.
- **What it does:** Every captured item lands in one inbox with a state, and an item leaves the inbox only by being accepted, merged or discarded.
- **Rules and edge cases:**
  1. The three item states are new, kept and discarded, mirroring the highlight triage states.
  2. An accepted item leaves the inbox and appears in its destination with a link back to its source.
  3. A discarded item is kept for 30 days, searchable, and excluded from all lists by default.
  4. An item that arrives while the user is not looking is counted in the inbox badge only once.
  5. The inbox never auto accepts, and never expires an item on its own.
  6. An item's state change is undoable from a toast for the session.
  7. The inbox shows the count of new items and the count of items older than a week separately.
- **Data:** `capture_items.triage_state` integer (0, 1, 2), `capture_items.triaged_at`, migration `054` (placeholder).
- **API and events:** `PATCH /api/capture/items/:id` with triage state; events `capture.item_kept`, `capture.item_discarded`.
- **UI:** an inbox list with state filters and a badge counting new items only.
- **Repo placement:** `packages/core/src/capture/triage.ts` (new), `apps/web/app/ingest/inbox/` (extend), tests `packages/core/tests/capture-triage.test.ts` (new).
- **Dependencies:** CAP-001, CLP-001, QCP-001.
- **Acceptance:**
  - [ ] Three states exist and follow the highlight model.
  - [ ] Discarded items are searchable but hidden by default.
  - [ ] No item expires without the user.
  - [ ] The badge counts new items once.
- **Test plan:** unit on the state transitions, manual triage of ten items, badge check after a restart.
- **Sources:** `packages/core/src/reading.ts` (verified triage pattern), `research/evernote-inventory-01-notes.md` (verified).
- **Baseline:** `[~]` items land in a list; there is no triage state.
- **Arabic and RTL:** the list follows interface direction and item titles display as given.

### ITG-002 Accepting an item into a destination

- **Parent / sub-features:** ITG-001.
- **What it does:** Accepting an item moves it into a chosen destination, applies the item's tags and title, and keeps a record of where it came from.
- **Rules and edge cases:**
  1. Accept uses the item's resolved destination (CPS-001) and offers a change in the same action.
  2. The title and tags are editable in the accept step without opening the item.
  3. Accepting an item whose destination was deleted asks for a new destination instead of failing.
  4. The accepted item keeps its source url, capture time and surface.
  5. A PDF or EPUB item accepted into the reading library becomes a document (INX-004) rather than a note.
  6. Accept is one keystroke from the list and one tap from the item.
  7. A failed accept leaves the item in the inbox with the reason.
- **Data:** reads resolved settings; `capture_items.destination_id`, `capture_items.accepted_at`.
- **API and events:** `POST /api/capture/items/:id/accept` with an optional destination override; event `capture.item_accepted`.
- **UI:** an accept action with an inline destination picker and editable title.
- **Repo placement:** `packages/core/src/capture/accept.ts` (new), tests `packages/core/tests/capture-accept.test.ts` (new).
- **Dependencies:** ITG-001, CPS-001, INX-004.
- **Acceptance:**
  - [ ] Accept files the item into the resolved destination.
  - [ ] A deleted destination asks for a new one.
  - [ ] A document type becomes a document.
  - [ ] A failed accept keeps the item with the reason.
- **Test plan:** unit on the four cases, manual accept with an override, check of the source record.
- **Sources:** our design.
- **Baseline:** `[ ]` no accept flow exists.
- **Arabic and RTL:** the picker follows interface direction and Arabic titles stay as typed.

### ITG-003 Merging into an existing note

- **Parent / sub-features:** ITG-001.
- **What it does:** A captured item can be appended into an existing note instead of becoming a new one, with the addition marked as a capture.
- **Rules and edge cases:**
  1. Merge offers a search over the user's notes and a list of recent ones.
  2. The addition is appended with its source link and capture date in one line.
  3. Merge never overwrites the existing note body; it appends.
  4. Merging into a note the user cannot edit is refused with the reason.
  5. The merged item leaves the inbox and its state becomes kept with a merge record.
  6. A merge is undoable for the session and removes only the appended block.
  7. Merging an item that already has a merge record offers to add again rather than duplicating silently.
- **Data:** `capture_items.merged_into_id`, `capture_items.merge_block` JSON, migration `054` (placeholder).
- **API and events:** `POST /api/capture/items/:id/merge`; event `capture.item_merged`.
- **UI:** a merge action with a search field and a preview of the block to append.
- **Repo placement:** `packages/core/src/capture/merge.ts` (new), tests `packages/core/tests/capture-merge.test.ts` (new).
- **Dependencies:** ITG-001, INX-005.
- **Acceptance:**
  - [ ] Merge appends and never overwrites.
  - [ ] The appended block names its source and date.
  - [ ] A read only note is refused with the reason.
  - [ ] Undo removes only the appended block.
- **Test plan:** unit on append and undo, manual merge into a long note, check of a read only case.
- **Sources:** our design.
- **Baseline:** `[ ]` no merge exists.
- **Arabic and RTL:** the appended line keeps the source title as given and the block follows the note's own direction.

### ITG-004 Deferring an item

- **Parent / sub-features:** ITG-001.
- **What it does:** An item can be put off to a chosen day, and it comes back to the inbox that morning instead of disappearing.
- **Rules and edge cases:**
  1. Defer offers today later, tomorrow, this weekend and a date picker.
  2. A deferred item leaves the new count and returns as new on the chosen day at the user's morning time.
  3. Deferring is limited to 30 days ahead, with a message beyond that.
  4. A deferred item is visible in a deferred filter with its return date.
  5. Deferring twice replaces the date rather than stacking.
  6. The return happens in the user's timezone, using the same calendar rules as reminders.
  7. A deferred item that returns is counted once in the badge.
- **Data:** `capture_items.deferred_until` date, migration `054` (placeholder).
- **API and events:** `POST /api/capture/items/:id/defer` with a date; event `capture.item_deferred`.
- **UI:** a defer menu with the four choices and a filter for deferred items.
- **Repo placement:** `packages/core/src/capture/defer.ts` (new), `apps/worker/src/` return job, tests `packages/core/tests/capture-defer.test.ts` (new).
- **Dependencies:** ITG-001, REM-001.
- **Acceptance:**
  - [ ] Four choices exist and the date picker works.
  - [ ] A deferred item returns on its day in the user's timezone.
  - [ ] Deferring twice replaces the date.
  - [ ] The badge counts a returning item once.
- **Test plan:** unit on the return computation across a timezone, manual defer and return, check of the 30 day limit.
- **Sources:** our design; reminder time rules per `packages/core/src/reminders/index.ts` (verified quiet hours helper).
- **Baseline:** `[ ]` no defer exists.
- **Arabic and RTL:** dates use the locale calendar setting; the menu follows interface direction.

### ITG-005 Discarding, and getting it back

- **Parent / sub-features:** ITG-001.
- **What it does:** Discarding removes an item from the inbox and from default lists, keeps it for 30 days, and can be undone immediately or restored later.
- **Rules and edge cases:**
  1. Discard takes one action with a toast offering undo for ten seconds.
  2. A discarded item is excluded from lists and counts but still findable in search with a discarded mark (LSR-004 pattern).
  3. After 30 days the item and its attachments are deleted by the worker.
  4. Restoring an item returns it to the inbox as new.
  5. Discard never deletes a document that was already accepted; it only discards inbox items.
  6. Discarding an item that is open in another tab updates that tab with the state change.
  7. Bulk discard follows ITG-006 and states the count.
- **Data:** `capture_items.discarded_at`, migration `054` (placeholder).
- **API and events:** `POST /api/capture/items/:id/discard`, `POST /api/capture/items/:id/restore`; events `capture.item_discarded`, `capture.item_restored`.
- **UI:** a discard action with an undo toast, and a discarded filter in search.
- **Repo placement:** `packages/core/src/capture/discard.ts` (new), tests `packages/core/tests/capture-discard.test.ts` (new).
- **Dependencies:** ITG-001, LSR-004.
- **Acceptance:**
  - [ ] Undo is offered for ten seconds.
  - [ ] A discarded item is searchable with a mark.
  - [ ] Deletion happens at 30 days.
  - [ ] Accepted documents are never discarded by this action.
- **Test plan:** unit on the retention job, manual discard and restore, check of an accepted document.
- **Sources:** our design; retention wording per RDX-002.
- **Baseline:** `[ ]` no discard exists.
- **Arabic and RTL:** the mark follows interface direction.

### ITG-006 Triage several items at once

- **Parent / sub-features:** ITG-001.
- **What it does:** A user can select several inbox items and accept them into one destination, defer them to one day or discard them, with the count stated.
- **Rules and edge cases:**
  1. Selection supports a checkbox, shift click for a range and select all under the current filter.
  2. Bulk accept uses one destination for all selected items and keeps each item's own tags.
  3. Bulk defer uses one date for all selected items.
  4. Bulk discard states the count and offers undo for the whole batch.
  5. A bulk action that fails for some items reports the failures by title and completes the rest.
  6. Selection clears after the action and the scroll position is kept.
  7. Bulk accept never merges items into one; each stays its own item.
- **Data:** none new.
- **API and events:** the triage endpoints accept an id list; event `capture.bulk_triage` with the action and count.
- **UI:** a selection bar with count, actions and clear.
- **Repo placement:** `apps/web/src/components/capture/InboxSelection.tsx` (new), tests `apps/web/tests/inbox-bulk.test.ts` (new).
- **Dependencies:** ITG-001, ITG-002, ITG-005.
- **Acceptance:**
  - [ ] Select all applies to the current filter.
  - [ ] Bulk accept keeps per item tags.
  - [ ] Partial failures are listed by title.
  - [ ] Bulk accept never merges.
- **Test plan:** UI test with a partial failure, manual bulk accept of twenty items.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk triage exists.
- **Arabic and RTL:** the bar follows interface direction.

### ITG-007 Reaching an empty inbox

- **Parent / sub-features:** ITG-001.
- **What it does:** The inbox shows what was cleared today and the next thing to do, so an empty inbox is an ending rather than a dead screen.
- **Rules and edge cases:**
  1. The empty state names the count cleared today and the count deferred.
  2. It shows the next deferred item and its date.
  3. It offers the three capture paths as one line each.
  4. An inbox that is empty because of a filter says so and offers clear filters.
  5. The badge disappears when the new count is zero, including when items are only deferred.
  6. The empty state is not shown while items are loading.
  7. A first time empty inbox explains what the inbox is for in two lines.
- **Data:** reads counts by state and deferred dates.
- **API and events:** the inbox endpoint returns counts by state.
- **UI:** two empty states, one for a cleared inbox and one for a first visit.
- **Repo placement:** `apps/web/src/components/capture/InboxEmpty.tsx` (new), tests `apps/web/tests/inbox-empty.test.ts` (new).
- **Dependencies:** ITG-001, ITG-004.
- **Acceptance:**
  - [x] The cleared state names counts and the next deferred item.
  - [x] A filter empty state differs from a cleared state (rule built and tested; no filter control on the page yet to reach it).
  - [x] The badge clears when only deferring remains.
  - [x] No empty state flashes during loading.
- **Test plan:** UI test on the three states, manual clear and check.
- **Sources:** our design.
- **Baseline:** `[~]` the four endings, their counts, the next deferred item and the badge rule are built (`packages/core/src/capture/inbox-empty.ts`, `apps/web/src/components/capture/InboxEmpty.tsx`, wired into `apps/web/app/inbox/page.tsx`), with the route now sending counts by state. `[ ]` the filtered variant is unreachable because the inbox has no filter controls yet, and "cleared today" compares the date part of the UTC stamps, so a capture cleared just before midnight UTC counts on the reader's day only when the stamps agree.
- **Arabic and RTL:** copy follows interface language and dates follow locale settings.

### ITG-008 Rules that pre-sort the inbox

- **Parent / sub-features:** ITG-001.
- **What it does:** A user can write a small rule so items from a site or with a tag are accepted automatically into a destination, with a record of what the rule did.
- **Rules and edge cases:**
  1. A rule matches on origin, a word in the title, or a tag, and applies one destination and optional tags.
  2. Auto accept is off by default per rule and must be turned on explicitly.
  3. A rule can instead only tag and leave the item in the inbox, which is the safer default.
  4. Every automatic action is recorded with the rule name and shown in the item's history.
  5. A rule that would accept more than fifty items in a day pauses itself and says so.
  6. Rules run in order and the first match wins, with the order editable.
  7. Disabling a rule affects future items only.
- **Data:** `triage_rules` (id, match JSON, destination, tags, auto accept, order, paused at), migration `054` (placeholder).
- **API and events:** `POST /api/capture/triage-rules`; events `capture.rule_applied`, `capture.rule_paused`.
- **UI:** a rules list with an order, an auto accept switch and a preview of recent matches.
- **Repo placement:** `packages/core/src/capture/triage-rules.ts` (new), tests `packages/core/tests/triage-rules.test.ts` (new).
- **Dependencies:** ITG-001, ITG-002, CPS-002.
- **Acceptance:**
  - [ ] Auto accept is off until turned on.
  - [ ] Tag only is available and is the default.
  - [ ] A rule pausing at fifty items a day says so.
  - [ ] The first matching rule wins.
- **Test plan:** unit on matching and ordering, manual rule with ten matching items, pause check.
- **Sources:** our design.
- **Baseline:** `[ ]` no triage rules exist.
- **Arabic and RTL:** a rule matching a word matches Arabic text through the shared fold, and the rule list follows interface direction.
