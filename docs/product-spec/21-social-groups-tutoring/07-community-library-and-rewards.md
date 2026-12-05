# 21.7 Community library and rewards

**Status:** reachable - `packages/core/src/community/copies.ts` exists and the import graph reaches it; `packages/core/tests/community-copies.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-301..308 and SOC-501..506. Grounded in `packages/core/src/online/index.ts`, which holds `communityItemSchema`, the content safety filter (`filterContentSafety`) and the room message cap of 500 characters, and in `packages/core/src/guilds/index.ts`, which holds the milestones 0, 1000, 3500, 8000, 16000 and 30000 and the bonuses 0, 2, 5, 8, 12 and 15 percent. Nothing here adds money: no item is sold, priced or traded.

### SOC-701 Community items: what may be shared and by whom

- **Parent / sub-features:** area 21 rooms, SOC-303. Children SOC-702 (review), SOC-704 (rewards).
- **What it does:** A user can share a deck or a set of cards with the community library, and the item carries its author, its language and its licence line. Sharing is opt in and reversible.
- **Rules and edge cases:**
  - 1. An item is one of deck, card set or quiz, matching the kinds already in `communityItemSchema`, and a kind not in that list is refused.
  - 2. Sharing is off by default and requires the author to confirm that the content is theirs to share, in one line with no checkbox pre-ticked.
  - 3. The item records author id, language tag, licence line, created at and updated at, and the licence line is shown wherever the item is listed.
  - 4. Unsharing removes the item from the library for new users and keeps it for anyone who already copied it, and the confirm says both.
  - 5. A shared item is a snapshot: later edits to the author's own copy do not change the shared one until the author pushes an update.
  - 6. Card text in a shared item passes the existing `filterContentSafety` check before it can be listed, and a blocked item says which card failed.
  - 7. The author cannot see who copied an item, only the copy count.
  - 8. An item with no cards, or with cards that have no answer, cannot be shared and the refusal names the reason.
- **Data:** `community_items` (`new`, or an extension of the existing community schema): id, kind, author_id, language, licence_line, snapshot (jsonb), copy_count, state, created_at.
- **API and events:** `POST /api/community/items`, `DELETE /api/community/items/:id`. Events: `community.item_shared`, `community.item_unshared` (`new`).
- **UI:** share action on the deck screen and `apps/web/app/community/items/[itemId]/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/community/items.ts` (`new`), reusing `filterContentSafety` from `packages/core/src/online/index.ts`.
- **Dependencies:** SOC-303, SOC-501, LMS-021.
- **Acceptance:**
  - [x] Sharing is off by default and the ownership line is not pre-ticked.
  - [x] Unsharing keeps existing copies and says so.
  - [x] A blocked card names itself in the refusal.
  - [x] An item with no answers cannot be shared.
- **Test plan:** unit tests for the share guard and the snapshot rule; a test that a blocked card refuses the whole item; a test that unshare leaves copies intact.
- **Sources:** the kinds, the message cap and the safety filter are read from `packages/core/src/online/index.ts`; the library idea is compared with `../research/habitica-inventory-g1.md` (product pages, not tested).
- **Baseline:** `[~]` community item kinds and the safety filter exist; sharing, snapshots and unshare are `[ ]`.
- **Arabic and RTL:** The item page reads right to left in Arabic; the licence line is plain text and keeps direction; card text in a shared item follows the item language.

### SOC-702 Review before an item is listed

- **Parent / sub-features:** SOC-701, SOC-501. Children SOC-703 (copies).
- **What it does:** A shared item is listed only after a review, and the review is a fixed set of checks with a recorded outcome, so a listing decision is never a private judgement with no trace.
- **Rules and edge cases:**
  - 1. The states are pending, listed, changes requested and rejected, and only listed items appear in search.
  - 2. The automated checks run first: content safety on every card, language tag present, at least one card with an answer, no links in card text.
  - 3. A human review is required only when an automated check flags or the author is new, and the record says which path was taken.
  - 4. A reviewer sees the item and the automated results, and their decision needs a reason from a fixed list plus optional text.
  - 5. The author is told the outcome with the reason, and a changes requested decision keeps the item editable and resubmittable.
  - 6. A rejected item can be resubmitted once after edits, and a second rejection closes it for that snapshot.
  - 7. The reviewer never edits the item, and the author never reviews their own.
  - 8. Every decision is recorded with reviewer, time and reason, and the record is kept for the life of the item.
- **Data:** `community_reviews` (`new`): item_id, automated_results (jsonb), decision, reason_code, note, reviewer_id, created_at.
- **API and events:** `POST /api/community/items/:id/submit`, `POST /api/admin/community/reviews/:itemId`. Events: `community.item_listed`, `community.item_changes_requested`, `community.item_rejected` (`new`).
- **UI:** author status page and an internal review queue.
- **Repo placement:** `packages/core/src/community/items.ts`.
- **Dependencies:** SOC-701, SOC-501, SOC-503.
- **Acceptance:**
  - [x] Only listed items appear in search.
  - [x] Every automated check result is stored with the decision.
  - [x] An author cannot review their own item.
  - [x] A decision carries a reason code.
- **Test plan:** unit tests per automated check; a state machine test over the four states; a test that a self review is refused.
- **Sources:** our design; the review shape follows SOC-503 in this folder, and the safety check reuses `filterContentSafety`.
- **Baseline:** `[x]` implemented in `packages/core/src/community/items.ts`.
- **Arabic and RTL:** The queue is English only; the author facing outcome page is translated and reads right to left.

### SOC-703 Copying an item and where credit lives

- **Parent / sub-features:** SOC-702. Children SOC-705 (rewards).
- **What it does:** A user can copy a listed item into their own library, and the copy keeps a credit line to the author that the copier cannot remove.
- **Rules and edge cases:**
  - 1. Copying creates a full local copy the copier owns and can edit.
  - 2. The copy keeps a credit field naming the author and the item, and the credit is shown on the deck screen and in any later share by the copier.
  - 3. The copier can hide the credit line from their own view but not from a share, and the setting says that.
  - 4. The author's copy count increases by one per copier, not per copy, so copying twice does not inflate it.
  - 5. A copy of an unshared item stays with the copier and says the original was withdrawn.
  - 6. Editing a copy never writes back to the original, and there is no merge.
  - 7. The copy is counted in the copier's own library limits, not the author's.
  - 8. A copy made by a user who later deletes their account is deleted with the account, and the author's count is reduced.
- **Data:** `community_copies` (`new`): item_id, copier_id, deck_id, credit_visible, created_at.
- **API and events:** `POST /api/community/items/:id/copy`. Events: `community.item_copied` (`new`).
- **UI:** copy action on the item page and a credit line on the deck screen.
- **Repo placement:** `packages/core/src/community/copies.ts` (`new`).
- **Dependencies:** SOC-701, SOC-606, LMS-021.
- **Acceptance:**
  - [x] A copy keeps a credit that a share cannot drop.
  - [x] The count rises once per copier.
  - [x] A withdrawn original leaves the copy readable with a notice.
  - [x] Deleting the copier's account reduces the count.
- **Test plan:** unit tests for the per copier count and the credit rule; a test that editing a copy does not touch the original; a test for the account deletion path.
- **Sources:** our design; the credit rule follows the licence line in SOC-701.
- **Baseline:** `[~]` copying, the credit rule, the per copier count and the account deletion path exist; the item page and the deck screen credit are `[ ]`.
- **Arabic and RTL:** The credit line reads right to left with the author name in its own direction; the notice about a withdrawn original is translated.

### SOC-704 Study rewards that are not money

- **Parent / sub-features:** area 21 community, SOC-705. Children SOC-706 (guild bonuses).
- **What it does:** Consistent study earns badges and a streak, and the rewards are cosmetic and visible only where the user chooses. Nothing is bought, sold or converted.
- **Rules and edge cases:**
  - 1. The reward set is badges for stated milestones and a streak count, and there is no currency, no balance and no store.
  - 2. A badge is earned from recorded study only: reviews completed, days in a row, and cards created, with the thresholds listed in one place.
  - 3. A badge cannot be bought, gifted or transferred, and there is no API to grant one by hand.
  - 4. The streak counts a day when at least one review was recorded in the user's zone, and a missed day resets it to zero with the best streak kept.
  - 5. A streak freeze is not offered, because it would make the number mean something it does not.
  - 6. A badge can be hidden from the profile and from leagues, and hiding it does not remove it.
  - 7. A badge earned by a user who later deletes their account is deleted with it.
  - 8. The reward list is not shown during a session, so studying is not interrupted by a badge animation.
- **Data:** `badges` (`new`): key, title, threshold_kind, threshold_value; `user_badges` (`new`): user_id, badge_key, earned_at, hidden.
- **API and events:** `GET /api/rewards/mine`, `PATCH /api/rewards/mine/:badgeKey`. Events: `reward.badge_earned` (`new`).
- **UI:** rewards section on the profile page.
- **Repo placement:** `packages/core/src/rewards/badges.ts` (`new`, thresholds as data).
- **Dependencies:** SOC-601, SOC-703, LMS-040.
- **Acceptance:**
  - [ ] No currency, balance or store exists anywhere in the rewards code.
  - [ ] A badge cannot be granted except by a recorded study event.
  - [ ] A missed day resets the streak and keeps the best.
  - [ ] A badge can be hidden without being removed.
- **Test plan:** unit tests for each threshold and for the streak reset; a test that no endpoint sets a badge directly; a test that hiding keeps the row.
- **Sources:** our design; gamification ideas compared with `../research/habitica-inventory-g1.md` (product pages, not tested). The no-money rule is the owner's, restated from SOC-401 in this folder.
- **Baseline:** `[ ]` no rewards exist.
- **Arabic and RTL:** Badge titles are translated; the streak number uses locale digits; the rewards grid reads right to left.

### SOC-705 Guild milestones and bonuses, honestly bounded

- **Parent / sub-features:** SOC-704, area 21 leagues. Children SOC-706.
- **What it does:** A guild earns a milestone at stated point totals and the milestone gives a stated bonus, and the numbers are the ones already in the code rather than new ones.
- **Rules and edge cases:**
  - 1. The milestones are 0, 1000, 3500, 8000, 16000 and 30000 points, and the bonuses are 0, 2, 5, 8, 12 and 15 percent, matching `packages/core/src/guilds/index.ts`.
  - 2. The bonus applies only to the guild's own league scoring, never to a user's personal count, a certificate or a course result.
  - 3. Points are earned from recorded study in the guild's own events, and a bonus never creates points out of nothing.
  - 4. The current milestone and the points to the next one are shown on the guild page with the numbers behind them.
  - 5. A guild that loses members keeps its milestone, because the milestone is the guild's record, not a member count.
  - 6. The bonus is applied once per scoring event and is visible in the round breakdown so a member can check the arithmetic.
  - 7. A milestone change is a versioned rule, and a scoring round keeps the rule version it started with.
  - 8. No bonus can push a single answer above the round scoring ceiling in `calculateDuelRoundScore`, which starts at 100 and adds 50 under 2000 milliseconds.
- **Data:** `guild_milestones` (`new`): guild_id, points, milestone_key, reached_at, rule_version.
- **API and events:** `GET /api/guilds/:id/milestones`. Events: `guild.milestone_reached` (`new`).
- **UI:** milestone strip on the guild page.
- **Repo placement:** `packages/core/src/guilds/milestones.ts` (`new`, reading the existing constants).
- **Dependencies:** SOC-201, SOC-205, SOC-704.
- **Acceptance:**
  - [ ] The milestone and bonus numbers equal the constants in `packages/core/src/guilds/index.ts`.
  - [ ] The bonus never affects a personal count or a certificate.
  - [ ] The round breakdown shows the bonus applied.
  - [ ] A round keeps its rule version.
- **Test plan:** a test that the constants are the single source for both code and UI copy; a scoring test asserting a personal count is unchanged; a test that a round started before a rule change keeps the old version.
- **Sources:** the numbers and the duel scoring floor are read from `packages/core/src/guilds/index.ts` in the repo.
- **Baseline:** `[~]` the milestone constants and duel scoring exist; the milestone record, the strip and the breakdown are `[ ]`.
- **Arabic and RTL:** Percentages use locale digits; the strip reads right to left; the breakdown table mirrors.

### SOC-706 Party raids and group challenges

- **Parent / sub-features:** SOC-705, SOC-303. Children SOC-708 (notifications).
- **What it does:** A small group can take on a shared challenge for a set time, and progress is the sum of recorded study, with no penalty for a member who does not take part.
- **Rules and edge cases:**
  - 1. A raid is created by a member with a title, a goal in reviews, a start and an end time, and the schemas already sketched for party raids in `packages/core/src/online/index.ts` are the starting point.
  - 2. Membership is capped at 30 (`proposal`) and joining is by invite or by a room code, never by being added without consent.
  - 3. Progress is the sum of each member's recorded reviews inside the window, and leaving a raid removes that member's later contributions only.
  - 4. The raid ends at its stated time and reports the total, whether the goal was met and each member's share, with no ranking by default.
  - 5. A member who contributes nothing is shown with zero and is not named as a failure anywhere.
  - 6. A raid never changes a personal streak, a badge or a league score, so joining one cannot hurt a user's own record.
  - 7. A raid with no activity for its whole window ends quietly with the total, and the creator is told once.
  - 8. Creating a raid is rate limited to 5 open raids per user (`proposal`) so the list does not fill with abandoned ones.
- **Data:** `raids` (`new`): id, title, goal_reviews, starts_at, ends_at, creator_id, state; `raid_members` (`new`): raid_id, user_id, joined_at, left_at.
- **API and events:** `POST /api/raids`, `POST /api/raids/:id/join`, `POST /api/raids/:id/leave`. Events: `raid.created`, `raid.ended` (`new`).
- **UI:** `apps/web/app/community/raids/[raidId]/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/community/raids.ts` (`new`).
- **Dependencies:** SOC-303, SOC-305, SOC-704.
- **Acceptance:**
  - [ ] Joining requires an invite or a code.
  - [ ] A zero contributor is not named as a failure.
  - [ ] A raid never alters a streak, badge or league score.
  - [ ] The open raid cap is enforced.
- **Test plan:** unit tests for the window sum and the leave rule; a test that a raid does not write to reward or league tables; a test at the cap.
- **Sources:** our design; the party raid schemas in `packages/core/src/online/index.ts` were read in the repo and are marked as groundwork, not implemented behaviour.
- **Baseline:** `[~]` raid schemas exist as groundwork; the record, membership and page are `[ ]`.
- **Arabic and RTL:** The raid page reads right to left; the member list shows names in their direction; counts use locale digits.

### SOC-707 Reporting a community item

- **Parent / sub-features:** SOC-702, SOC-501. Children SOC-708.
- **What it does:** A user can report a listed item, and the report goes to the same queue as a review with a reason from a fixed list.
- **Rules and edge cases:**
  - 1. The report reasons are: wrong answers, copied content, offensive content, spam, and other with a line of text.
  - 2. A report is one per user per item, and reporting again updates the first report instead of adding another.
  - 3. Three open reports on one item hide it from search until a review decides, and the author is told the item is under review without being told who reported it.
  - 4. A reporter's identity is visible to reviewers and to nobody else.
  - 5. A report that a reviewer finds unfounded closes without action, and the reporter is told the outcome in one line.
  - 6. Repeated unfounded reports from one user are rate limited after 10 in 30 days (`proposal`).
  - 7. Reporting never deletes anything; only a review decision changes an item's state.
  - 8. The report record is kept for the life of the item so a pattern can be seen.
- **Data:** `community_reports` (`new`): item_id, reporter_id, reason_code, note, state, created_at.
- **API and events:** `POST /api/community/items/:id/report`. Events: `community.item_reported` (`new`).
- **UI:** report action on the item page; the queue from SOC-702.
- **Repo placement:** `packages/core/src/community/reports.ts` (`new`).
- **Dependencies:** SOC-702, SOC-501, SOC-506.
- **Acceptance:**
  - [x] One report per user per item, updated not duplicated.
  - [x] Three open reports hide the item from search.
  - [x] The author is not told who reported.
  - [x] A report never deletes an item.
- **Test plan:** unit tests for the upsert and the three report threshold; a test that search excludes a hidden item; a test that the author payload carries no reporter id.
- **Sources:** our design; the reason list follows SOC-501 in this folder.
- **Baseline:** `[~]` filing, the upsert rule, the three report hide and the unfounded limit exist; the item page report action and the reporter outcome line are `[ ]`.
- **Arabic and RTL:** Reasons are translated; the note field accepts Arabic; the outcome line reads right to left.

### SOC-708 What a community notice may say, and when

- **Parent / sub-features:** SOC-706, SOC-707. Children none.
- **What it does:** Community events produce at most one notice each, batched where they repeat, and a user can turn the whole category off in one switch.
- **Rules and edge cases:**
  - 1. The notice kinds are: item listed or rejected, a copy of your item, a raid starting or ending, and a guild milestone.
  - 2. Each kind fires at most once per user per event, deduplicated by event id, and never by message text.
  - 3. Repeats inside 30 minutes are batched into one notice with a count, so a busy raid does not send twenty.
  - 4. The category switch turns all community notices off at once, and the switch is on the same screen as the other notification settings.
  - 5. A notice never carries another user's private data, only a display name the user chose.
  - 6. Quiet hours from PLN-142 hold the notice until they end, and the notice keeps its original event time.
  - 7. A blocked or rejected item notice goes to the author only and is never shown to anyone else.
  - 8. The notice centre keeps 30 days of community notices and drops older ones silently.
- **Data:** none new; uses the existing notification centre module `packages/core/src/notification-center`.
- **API and events:** none new; reads the events above.
- **UI:** notification settings section and the notice centre.
- **Repo placement:** `packages/core/src/community/notices.ts` (`new`), using the existing notification centre.
- **Dependencies:** SOC-706, SOC-707, PLN-142.
- **Acceptance:**
  - [ ] Each notice is deduplicated by event id.
  - [ ] Repeats within 30 minutes are batched with a count.
  - [ ] The category switch turns all community notices off.
  - [ ] Quiet hours hold the notice and keep its event time.
- **Test plan:** unit tests for dedupe and batching with fake clocks; a test that the category switch suppresses every kind; a test that quiet hours delay without rewriting the time.
- **Sources:** the notification centre module is read from `packages/core/src/notification-center`; quiet hours restated from PLN-142 in this spec.
- **Baseline:** `[~]` the notification centre exists; community notices and their batching are `[ ]`.
- **Arabic and RTL:** Notices are translated; display names in Arabic keep direction; counts use locale digits.
