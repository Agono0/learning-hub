# 09.47 A comment on a specific version

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes, noteBullets, noteLinks with `context`), COL-020 to COL-029 (comments, anchors, composer, lifecycle, permissions, moderation, reactions, mentions, inbox), HIS-029 (versions), HIS-300 (page timeline). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A comment anchors to a block in the current text. When the block changes, the comment drifts. Reviewers want a comment that stays with the version they read. These entries state version-anchored comments.

### COL-500 Anchoring a comment to a version

- **Parent / sub-features:** parent COL-022, children COL-500.1 to COL-500.3
- **What it does:** Adds an option to pin a comment to the version being read.
- **Rules and edge cases:**
  1. A pinned comment holds the version id and the block id in that version.
  2. An unpinned comment keeps today's behaviour and follows the block (COL-022).
  3. A pinned comment is marked in the thread list with the version number.
  4. A pinned comment on a version that is later deleted from history keeps its text and states the version is gone.
  5. A reply inherits the pin of its parent unless the replier unpins it.
  6. A test asserts the pin fields and the reply inheritance.
- **Data:** comment rows gain `version_id`; no new table.
- **API and events:** `POST /api/pages/:id/comments` with `version_id`; no new event.
- **UI:** a pin toggle in the composer and a version label on the thread.
- **Repo placement:** `packages/core/src/comments/version-anchor.ts` (new).
- **Dependencies:** COL-022, HIS-029.
- **Acceptance:**
  - [ ] A pinned comment stores version and block.
  - [ ] Unpinned comments behave as today.
  - [ ] The version label appears.
  - [ ] A reply inherits the pin.
- **Test plan:** unit tests per rule; a deleted-version test.
- **Sources:** none external.
- **Baseline:** [~] Comments anchor to a block; no version anchor exists.
- **Arabic and RTL:** The version label uses Western digits; comment text keeps its own direction.

### COL-501 Reading a page as it was, with its comments

- **Parent / sub-features:** parent COL-500, children COL-501.1 to COL-501.2
- **What it does:** States what a reader sees when they open an old version with pinned comments.
- **Rules and edge cases:**
  1. Opening an old version shows the comments pinned to it and hides comments pinned to other versions.
  2. Unpinned comments appear when their block exists in that version and are hidden otherwise, with a count.
  3. A reader cannot comment on an old version; the composer offers to open the current version.
  4. A reader with view access to the current page may read old versions' comments (COL-025).
  5. The version view states that it is not the current version.
  6. A test asserts the hidden count and the composer behaviour.
- **Data:** none.
- **API and events:** read path filters by version; no new event.
- **UI:** a version banner and a comment list for that version.
- **Repo placement:** `packages/core/src/comments/version-view.ts` (new).
- **Dependencies:** COL-500, COL-025, HIS-029.
- **Acceptance:**
  - [ ] Only that version's pinned comments show.
  - [ ] Hidden unpinned comments are counted.
  - [ ] Commenting on an old version is refused with an offer.
  - [ ] The version banner appears.
- **Test plan:** unit tests per rule; a mixed-comment test.
- **Sources:** none external.
- **Baseline:** [ ] Old versions cannot be read with comments.
- **Arabic and RTL:** The banner is Arabic-ready.

### COL-502 A comment whose block changed

- **Parent / sub-features:** parent COL-500, children COL-502.1 to COL-502.2
- **What it does:** States what a pinned comment shows when its block was edited in a later version.
- **Rules and edge cases:**
  1. The pinned comment shows the block text as it was in its version, quoted and shortened to 200 characters (proposal).
  2. The current version's block is not quoted, so the reader is not misled about what was commented on.
  3. A block that no longer exists in the current version is stated as removed, not as drifted.
  4. A reviewer can jump from the pinned comment to the current block when it still exists.
  5. Resolving a pinned comment resolves it for its version and leaves later comments alone (COL-024).
  6. A test asserts the quoted text and the removed state.
- **Data:** none.
- **API and events:** none.
- **UI:** a quoted block under the comment.
- **Repo placement:** `packages/core/src/comments/version-quote.ts` (new).
- **Dependencies:** COL-500, COL-024, HIS-029.
- **Acceptance:**
  - [ ] The quoted text comes from the pinned version.
  - [ ] The current block is not quoted.
  - [ ] A removed block is stated as removed.
  - [ ] A jump is offered when the block exists.
- **Test plan:** unit tests per rule; a removed-block test.
- **Sources:** none external; the 200-character limit is our proposal.
- **Baseline:** [ ] Comment anchors follow the current block; no version quote exists.
- **Arabic and RTL:** The quoted block keeps its own direction.

### COL-503 Pinned comments and the inbox

- **Parent / sub-features:** parent COL-500, children COL-503.1 to COL-503.2
- **What it does:** States how pinned comments appear in a member's comment inbox.
- **Rules and edge cases:**
  1. A pinned comment appears in the inbox like any other, with its version label.
  2. Opening it opens the version, not the current page.
  3. A filter for "current version only" hides pinned comments on older versions.
  4. A pinned comment on a version the reader cannot open is hidden from the inbox.
  5. Clearing a thread from the inbox clears its pinned and unpinned comments together.
  6. A test asserts the filter and the unreadable-version case.
- **Data:** none.
- **API and events:** inbox read path; no new event.
- **UI:** the version label on inbox rows and a filter.
- **Repo placement:** `packages/core/src/comments/inbox-version.ts` (new).
- **Dependencies:** COL-500, COL-029.
- **Acceptance:**
  - [ ] Pinned comments appear with a label.
  - [ ] Opening one opens its version.
  - [ ] The filter hides older-version comments.
  - [ ] Unreadable versions are hidden.
- **Test plan:** unit tests per rule; a filter test.
- **Sources:** none external.
- **Baseline:** [~] The inbox exists; it has no version concept.
- **Arabic and RTL:** The inbox filter labels are Arabic-ready.

### COL-504 A pinned comment when the page is restored

- **Parent / sub-features:** parent COL-500, children COL-504.1 to COL-504.2
- **What it does:** States what happens to pinned comments when a page is restored from trash or from a version.
- **Rules and edge cases:**
  1. Restoring a page from trash brings back all comments with their pins (HIS-303).
  2. Restoring a page to an older version does not move pinned comments; each stays on its version.
  3. A restore that removes versions (retention) also removes pinned comments on them, and the count is stated.
  4. A pinned comment on a version created after the restore point remains on its version.
  5. The restore records which pinned comments were removed.
  6. A test asserts the kept pins and the removed count.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** the restore summary lists removed pinned comments.
- **Repo placement:** `packages/core/src/comments/version-restore.ts` (new).
- **Dependencies:** COL-500, HIS-303, HIS-203.
- **Acceptance:**
  - [ ] Trash restore keeps pins.
  - [ ] Version restore does not move pins.
  - [ ] Removed versions remove their pinned comments with a count.
  - [ ] The restore records removals.
- **Test plan:** unit tests per rule; a retention test.
- **Sources:** none external.
- **Baseline:** [ ] Restore paths do not consider comments.
- **Arabic and RTL:** The restore summary is Arabic-ready.

### COL-505 Pinned comments and review rounds

- **Parent / sub-features:** parent COL-500, children COL-505.1 to COL-505.2
- **What it does:** States how pinned comments feed a review round.
- **Rules and edge cases:**
  1. A review round collects pinned comments made during the round and unpinned ones on the same version.
  2. A pinned comment on an older version is shown as context and not as a round item (COL-263).
  3. Approving a round does not resolve pinned comments; the reviewer resolves them.
  4. The review history records which version the round reviewed (COL-264).
  5. A round on a page with no version change since the last round states that nothing changed.
  6. A test asserts the round item selection and the unchanged state.
- **Data:** none.
- **API and events:** review path; no new event.
- **UI:** the round view groups pinned and unpinned comments.
- **Repo placement:** `packages/core/src/comments/version-review.ts` (new).
- **Dependencies:** COL-500, COL-263, COL-264.
- **Acceptance:**
  - [ ] Round items come from the reviewed version.
  - [ ] Older pinned comments are context only.
  - [ ] Approval does not resolve comments.
  - [ ] The round records its version.
- **Test plan:** unit tests per rule; an unchanged-round test.
- **Sources:** none external.
- **Baseline:** [ ] Review rounds have no version binding.
- **Arabic and RTL:** The round view is Arabic-ready.
