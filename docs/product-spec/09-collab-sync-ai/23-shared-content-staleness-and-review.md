# 09.23 Staleness and review of shared content

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes carry no review or freshness field), COL-122 (index freshness), COL-123 (snippets and result labels), COL-031 (roles and permission matrix), COL-039 (collaboration digest), HIS-022 (history retention), HIS-023 (version authors and attribution). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A shared page is edited by several people over months. Nothing in the app says when a page was last checked against its sources, so a reader cannot tell a reviewed page from one nobody has opened since a course changed. These entries add a review date, a stale state and a way for an owner to ask for a review, without turning a study workspace into a compliance system.

### COL-260 A review date on shared content

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-260.1 to COL-260.3
- **What it does:** Lets a page carry the date it was last reviewed and the member who reviewed it, and shows both to anyone who reads it.
- **Rules and edge cases:**
  1. A page has an optional review date and reviewer; a page that was never reviewed has neither and says so plainly.
  2. Marking a review sets the date to now and the reviewer to the acting member; an explicit date is allowed only within the last day.
  3. A review is a separate fact from an edit: editing a page does not clear or move its review date.
  4. A review date in the future is refused.
  5. Any member with edit permission can mark a review; a reader can see the date but not change it (COL-031).
  6. A review on a page whose content changed after the review keeps the date and adds a marker that the page changed since.
  7. The review date is one value per page, not per block, because a block-level date is noise for a learner.
  8. A test asserts an edit does not move the review date and that a future date is refused.
- **Data:** notes gain `reviewed_at`, `reviewed_by`; migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/review`; event `page.reviewed`.
- **UI:** a small line under the page title: reviewed on a date by a member, or never reviewed; a mark-reviewed action in the page menu.
- **Repo placement:** `packages/core/src/review/index.ts` (new); `packages/db/src/schema.ts`; handler `apps/web/src/server/handlers/pages/[id]/review/route.ts` (new); page header in `apps/web/src/components/`.
- **Dependencies:** COL-031, COL-023 (page header), HIS-023.
- **Acceptance:**
  - [ ] A never-reviewed page says so.
  - [ ] An edit does not move the review date.
  - [ ] A future date is refused.
  - [ ] A reader sees the date and cannot change it.
- **Test plan:** unit tests over the review write; a test that an edit leaves the date alone; a UI test for the header line in both states.
- **Sources:** none external.
- **Baseline:** [ ] No review date exists on any page.
- **Arabic and RTL:** The date uses the learner's calendar setting and Western digits; the reviewer name keeps its own direction.

### COL-261 What makes a page stale

- **Parent / sub-features:** parent COL-260, children COL-261.1 to COL-261.2
- **What it does:** Computes a stale state from the review date and the workspace's review interval, and shows it as one plain word rather than a score.
- **Rules and edge cases:**
  1. A workspace sets a review interval (proposal: 30, 90 or 180 days, default 90).
  2. A page is stale when its review date is older than the interval, or when it was never reviewed and is older than the interval since creation.
  3. A page edited after its review is marked changed-since-review, which is a separate state from stale.
  4. A stale state is computed at read time from stored dates, so no nightly job can leave it wrong.
  5. A stale page is not hidden, down-ranked in search, or blocked from editing; the state is information only.
  6. The state appears on the page header, in the page list and in search results (COL-123), with the same word in all three.
  7. A page in trash has no stale state.
  8. A test asserts the boundary day counts as stale and the day before does not.
- **Data:** workspace setting `review_interval_days`; state derived, not stored.
- **API and events:** computed in the page read; no event.
- **UI:** one label in three places; a filter in the page list for stale pages.
- **Repo placement:** `packages/core/src/review/state.ts` (new); page list and search result components in `apps/web/src/components/`.
- **Dependencies:** COL-260, COL-130, COL-123, COL-122.
- **Acceptance:**
  - [ ] The boundary day is stale and the day before is not.
  - [ ] A stale page is not hidden or down-ranked.
  - [ ] The same word appears in all three surfaces.
  - [ ] A trashed page has no stale state.
- **Test plan:** unit tests with a fixed clock at the boundary; a search test asserting no ranking change; a component test for the shared label.
- **Sources:** none external; the interval values are our proposal.
- **Baseline:** [ ] No freshness state exists; pages carry only a creation and update time.
- **Arabic and RTL:** The label is one translatable word with a defined plural form for "days"; dates follow the learner's calendar setting.

### COL-262 Asking an owner for a review

- **Parent / sub-features:** parent COL-260, children COL-262.1 to COL-262.2
- **What it does:** Lets a reader request a review of a stale page and gives the owner one place to see those requests.
- **Rules and edge cases:**
  1. A reader can request a review with one action and an optional note.
  2. A request goes to the page's owner, or to workspace owners when the page has no single owner (COL-210).
  3. A second request from the same reader on the same page within 7 days does nothing and says so.
  4. Requests appear in the collaboration digest rather than as a separate notification class (COL-039).
  5. A request is cleared when the page is reviewed, and the requester is told once.
  6. A request never changes the page, its permissions or its position.
  7. An owner can dismiss a request with a reason from a short list: will review, out of date on purpose, not mine.
  8. A test asserts the 7-day duplicate rule and that a review clears open requests.
- **Data:** `review_requests` (id, page_id, requester, note, state, at, resolved_at).
- **API and events:** `POST /api/pages/:id/review-request`; events `review.requested`, `review.request_resolved`.
- **UI:** request action next to the stale label; owner queue on the workspace page.
- **Repo placement:** `packages/core/src/review/requests.ts` (new); handler under `apps/web/src/server/handlers/pages/[id]/`; owner queue component in `apps/web/src/components/`.
- **Dependencies:** COL-260, COL-261, COL-039, COL-210.
- **Acceptance:**
  - [ ] A duplicate request within 7 days does nothing.
  - [ ] A review clears open requests.
  - [ ] A request changes no content.
  - [ ] A dismissal records a reason.
- **Test plan:** unit tests for the duplicate window with a fixed clock; a test that a request leaves content untouched; a UI test for the owner queue.
- **Sources:** none external.
- **Baseline:** [ ] No review request exists.
- **Arabic and RTL:** Request and dismissal copy is Arabic-ready; the note field takes Arabic text with its own direction.

### COL-263 Review rounds for a group

- **Parent / sub-features:** parent COL-260, children COL-263.1 to COL-263.2
- **What it does:** Lets an owner ask several members to review different pages in one round, and shows the round's progress.
- **Rules and edge cases:**
  1. A round names a set of pages and one reviewer per page; a page can appear once per round.
  2. A round has states: `open`, `closed`, `canceled`.
  3. Progress is the count reviewed of the count assigned, shown as a number and a list.
  4. A reviewer sees only their own assignments in the round, not the whole set, unless they are an owner.
  5. Closing a round keeps the review dates set during it and clears the outstanding assignments.
  6. A page deleted during a round drops out of the round and the progress denominator drops with it.
  7. A round never assigns a page to a member who cannot edit it.
  8. A test asserts the denominator drops on delete and that a non-owner sees only their assignments.
- **Data:** `review_rounds` (id, workspace_id, title, state, created_by, at) and `review_round_items` (round_id, page_id, reviewer, state).
- **API and events:** `POST /api/collab/review-rounds`; events `round.opened`, `round.item_reviewed`, `round.closed`.
- **UI:** round screen with a progress number and a per-page list; reviewer sees a short list.
- **Repo placement:** `packages/core/src/review/rounds.ts` (new); handler `apps/web/src/server/handlers/collab/review-rounds/route.ts` (new); page `apps/web/app/workspace/reviews/page.tsx` (new).
- **Dependencies:** COL-260, COL-261, COL-031, COL-036.
- **Acceptance:**
  - [ ] Progress counts reviewed of assigned.
  - [ ] A reviewer sees only their assignments.
  - [ ] Deleting a page drops the denominator.
  - [ ] No assignment to a member without edit rights.
- **Test plan:** unit tests over progress and the delete case; an authorization test for the reviewer view; a handler test for round creation.
- **Sources:** none external.
- **Baseline:** [ ] No review round exists; assignments are limited to study decks (COL-162).
- **Arabic and RTL:** Progress reads as a number then a word, with Arabic plural forms for the counts; the round title keeps its own direction.

### COL-264 Review history and who reviewed what

- **Parent / sub-features:** parent COL-260, children COL-264.1 to COL-264.2
- **What it does:** Records each review as a history event, so an owner can see who last confirmed a page and when.
- **Rules and edge cases:**
  1. Each review writes a history entry with the reviewer, the time and whether the page had changed since the previous review.
  2. Reviews are kept for the history retention window and then compacted to the latest one per page (HIS-022).
  3. A review entry never includes the page content, only the fact and the actor.
  4. A page's review history is readable by any member who can read the page.
  5. A review by a member who later leaves keeps the name at the time of review, marked as a former member.
  6. A review cannot be edited or deleted; a mistaken review is corrected by a new review.
  7. A test asserts a compacted history keeps the latest review and that a review entry carries no content.
- **Data:** history entries of kind `review`; no new table.
- **API and events:** written in the review path; no new event.
- **UI:** review entries in the page's history panel with the reviewer and date.
- **Repo placement:** `packages/core/src/review/history.ts` (new), history reader shared with HIS-020.
- **Dependencies:** COL-260, HIS-020, HIS-022, HIS-023.
- **Acceptance:**
  - [ ] Each review writes exactly one history entry.
  - [ ] Compaction keeps the latest review.
  - [ ] A review entry carries no page content.
  - [ ] A former member's review is marked.
- **Test plan:** unit tests over the write and the compaction; a test that no content is copied; a component test for the history row.
- **Sources:** none external.
- **Baseline:** [ ] Reviews do not exist, so no review history exists.
- **Arabic and RTL:** History rows are Arabic-ready sentences; names keep their own direction and dates follow the learner's calendar setting.

### COL-265 Review settings per workspace

- **Parent / sub-features:** parent COL-260, children COL-265.1 to COL-265.2
- **What it does:** Puts the review interval, whether the stale label is shown and who may request reviews in one settings block, with the defaults stated.
- **Rules and edge cases:**
  1. Settings are: interval in days, stale label on or off, who may request a review (any reader, editors only), digest inclusion on or off.
  2. Turning the stale label off hides the label everywhere and keeps the stored dates and the requests.
  3. A change takes effect on the next page read, with no recompute job.
  4. Defaults for a new workspace: 90 days, label on, any reader may request, digest inclusion on.
  5. A change is recorded with old and new values in the settings history (HIS-220).
  6. A member's personal setting cannot override the workspace interval, because the interval describes the content, not the reader.
  7. A test asserts turning the label off keeps dates and requests and that the change is recorded.
- **Data:** workspace settings keys `review_interval_days`, `review_label`, `review_request_role`, `review_digest`.
- **API and events:** settings write path; event `review.settings_changed`.
- **UI:** settings section with four controls and the default shown next to each.
- **Repo placement:** settings module, `apps/web/app/settings/workspace/page.tsx` (new).
- **Dependencies:** COL-260, COL-261, COL-262, COL-130, HIS-220.
- **Acceptance:**
  - [ ] Defaults are stated and applied to a new workspace.
  - [ ] Hiding the label keeps dates and requests.
  - [ ] The change is recorded with both values.
  - [ ] A personal setting cannot override the interval.
- **Test plan:** unit tests per key; a test for the hidden-label case; a settings history test.
- **Sources:** none external.
- **Baseline:** [ ] No review settings exist.
- **Arabic and RTL:** Control labels and the default hints are Arabic-ready; the interval number uses Western digits with a localized day form.
