# 21.14 Community events and study challenges

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-701..708 and SOC-901..908. Grounded in `packages/core/src/online/index.ts` (`partyRaidStateSchema` and `partyRaidMemberSchema`, `communityItemSchema` with `title` `max(120)`, `description` `max(1000)`, `author` `max(60)` and `rating` between 0 and 5 defaulting to 5, and `filterContentSafety`), and in `packages/core/src/guilds/index.ts` (milestones at 0, 1000, 3500, 8000, 16000 and 30000, bonuses of 0, 2, 5, 8, 12 and 15 per cent, and `calculateDuelRoundScore`). There is no event table in the repo, so events are new here. Nothing in this file charges money, and no event produces a ranking of learners against each other.

### SOC-1401 A time-boxed community event with rules stated before it opens

- **Parent / sub-features:** SOC-701, area 21 community. Children SOC-1402 (joining), SOC-1407 (ending).
- **What it does:** An event has a start, an end, one counted measure and one stated goal, and the rules are readable before anyone joins.
- **Rules and edge cases:**
  - 1. An event records a start time, an end time, a counted measure, a goal and the group it belongs to, and the times are stored in UTC with the group's zone shown to members.
  - 2. The measure is one of a fixed list (`proposal`: reviews, minutes, lessons, days active) and the event screen states what does not count.
  - 3. The rules are shown on the event page before the start, and joining is not required to read them.
  - 4. An event cannot be edited after it opens except to end it early, and ending early is announced to every member who joined.
  - 5. The goal is a group total, not a per-person target, so no member's contribution is presented as a target they must meet.
  - 6. An event with the same measure as another active event in the same group is refused, and the refusal names the active one.
  - 7. The event page states that participation grants no points that can be spent and no access to a course or a certificate.
  - 8. An event is created by a group owner or officer only, and the role check is the one used for guild operations in SOC-901.
- **Data:** `community_events` (`new`): id, group_id, title, measure, goal, starts_at, ends_at, state, created_by.
- **API and events:** `POST /api/groups/:id/events`, `PATCH /api/events/:id`. Events: `event.created`, `event.ended.early` (`new`).
- **UI:** event page with the rules block and a countdown to start.
- **Repo placement:** `packages/core/src/community/events.ts` (`new`).
- **Dependencies:** SOC-701, SOC-901, SOC-103.
- **Acceptance:**
  - [ ] The rules are readable before joining.
  - [ ] The measure list is fixed and states what does not count.
  - [ ] The goal is a group total, never a per-person target.
  - [ ] Only an owner or officer can create an event.
- **Test plan:** a role matrix test for creation; a test that an edit after open is refused; a time zone display test.
- **Sources:** our design; group roles follow SOC-901 and SOC-105, and the schema has no event table today.
- **Baseline:** `[ ]` no event model.
- **Arabic and RTL:** The event page mirrors; the countdown uses the user's numerals and the times show the group's zone by name.

### SOC-1402 Joining an event, leaving it, and what a member sees

- **Parent / sub-features:** SOC-1401, SOC-1403.
- **What it does:** Joining is one action, leaving is one action, and the member always sees their own contribution separately from the group total.
- **Rules and edge cases:**
  - 1. Joining records the time and the member, and a member joins once per event.
  - 2. The member sees their own contribution, the group total, and the goal, in that order, with the total never broken down per person for anyone else.
  - 3. A member can leave before the event ends, and leaving removes their contribution from the group total from that moment.
  - 4. A member who leaves can rejoin once, and a second leave is final for that event.
  - 5. A member who joins after the start sees the total as it stands and is not asked to catch up.
  - 6. The group's officers see the group total and the number of joined members, and no per-person breakdown.
  - 7. A member removed from the group is removed from the event in the same action, and the total adjusts.
  - 8. A member who never joins can still read the event page and the total.
- **Data:** `event_members` (`new`): event_id, user_id, joined_at, left_at, rejoined_at.
- **API and events:** `POST /api/events/:id/join`, `POST /api/events/:id/leave`. Events: `event.joined`, `event.left` (`new`).
- **UI:** join and leave actions, member view with own contribution and total.
- **Repo placement:** `packages/core/src/community/events.ts` (`new`).
- **Dependencies:** SOC-1401, SOC-1403.
- **Acceptance:**
  - [ ] A member sees their own contribution and the total, in that order.
  - [ ] No per-person breakdown is visible to anyone else.
  - [ ] Leaving removes the contribution from the total.
  - [ ] Group removal removes event membership in the same action.
- **Test plan:** a payload test asserting no per-member list for non-owners; a leave-adjusts-total test; a rejoin-once test.
- **Sources:** our design; group membership removal is SOC-105 and the no-ranking stance follows SOC-704.
- **Baseline:** `[ ]` no event membership.
- **Arabic and RTL:** The member view mirrors; the three figures are laid out in a column that keeps its order in both directions.

### SOC-1403 Event progress counted from real records

- **Parent / sub-features:** SOC-1402, SOC-1401.
- **What it does:** An event counts the same records the planner already writes, so a contribution cannot be inflated by a second action on the same day.
- **Rules and edge cases:**
  - 1. The count reads review and session records for the event window only, and a record outside the window is never counted.
  - 2. A record counted for one event in a group is not counted again for a second event with the same measure running in the same window, because a second overlapping event is refused in SOC-1401.
  - 3. A deleted or corrected record reduces the total, and the total is recomputed rather than decremented from a cached number.
  - 4. A member's contribution is capped at their own per-day ceiling from PLN-126, so a burst of one day cannot carry an event.
  - 5. The total is recomputed at read time and on a stated cadence for the group page, and the page shows the time of the last computation.
  - 6. A record created while offline counts once it syncs, inside the event window by its own timestamp, and the total updates then.
  - 7. The event never counts a card reviewed twice in one session as two reviews, following the session rules in PLN-130.
  - 8. A test compares the total against a direct query over the same records for a fixture, and the two must match exactly.
- **Data:** no new table; the total is derived from existing records, with `event_totals` (`new`) as a cache carrying its computed time.
- **API and events:** `GET /api/events/:id/total`. Events: `event.total.recomputed` (`new`).
- **UI:** total bar with the last computed time.
- **Repo placement:** `packages/core/src/community/event-totals.ts` (`new`).
- **Dependencies:** SOC-1401, PLN-130, PLN-126.
- **Acceptance:**
  - [ ] Only records inside the window count.
  - [ ] A corrected record changes the recomputed total.
  - [ ] The per-day ceiling applies to contributions.
  - [ ] A fixture total matches a direct query exactly.
- **Test plan:** a window boundary test with a fake clock; a correction test; an offline sync test.
- **Sources:** our design; the review and session records are the ones cited in PLN-130, and the ceiling rule is PLN-126.
- **Baseline:** `[ ]` no event totals. `[x]` the underlying records exist.
- **Arabic and RTL:** The total bar mirrors and the computed time is shown in the group's zone with the user's numerals.

### SOC-1404 A party raid: a small group target with a stated member limit

- **Parent / sub-features:** SOC-1401, SOC-1403.
- **What it does:** A raid is a small event with a fixed member limit and a shared target, and it uses the existing raid state shape rather than a second model.
- **Rules and edge cases:**
  - 1. A raid is created from `partyRaidStateSchema` in `packages/core/src/online/index.ts` with `members` defaulting to an empty list, and this entry adds the event link.
  - 2. The member limit is stated on the raid page before joining (`proposal`: 8), and a join beyond the limit is refused with the limit named.
  - 3. The target is a group total, and the raid page shows the total against the target with the remaining amount.
  - 4. A raid has an end time and ends on time even if the target is not met, and the page states that the target was not met rather than hiding it.
  - 5. A member who leaves frees their place, and the freed place is offered in join order rather than to a chosen person.
  - 6. The raid leader has no power over members beyond starting and ending the raid, and cannot remove a member.
  - 7. A raid that fails to reach its target produces no penalty, no lost points and no mark on any member's record.
  - 8. The raid state is stored as validated JSON, and a state that fails validation is refused on read rather than repaired silently.
- **Data:** `party_raids` (`new`): id, event_id, state_json (validated by `partyRaidStateSchema`), created_at.
- **API and events:** `POST /api/raids`, `POST /api/raids/:id/join`. Events: `raid.joined`, `raid.ended` (`new`).
- **UI:** raid page with the member list, limit and target bar.
- **Repo placement:** Real: `partyRaidStateSchema` and `partyRaidMemberSchema` in `packages/core/src/online/index.ts` (boss and party HP, a members array). Not built: a member-limit constant and the raid rules.
- **Dependencies:** SOC-1403, SOC-1401.
- **Acceptance:**
  - [ ] The member limit is stated before joining and enforced.
  - [ ] An unmet target is stated plainly at the end.
  - [ ] A member cannot be removed by the raid leader.
  - [ ] Invalid raid state is refused, not repaired.
- **Test plan:** a limit boundary test; a validation test with a malformed state; a target-not-met test.
- **Sources:** the raid state and member shapes are read from `packages/core/src/online/index.ts` (`partyRaidStateSchema`, `partyRaidMemberSchema`); the target rules are our design.
- **Baseline:** `[x]` the raid state shape exists. `[ ]` no raid table, join rule or end rule.
- **Arabic and RTL:** The raid page mirrors; the member list keeps a fixed row height so the target bar does not shift with long Arabic names.

### SOC-1405 Submitting something to an event, and the safety filter

- **Parent / sub-features:** SOC-1401, SOC-501.
- **What it does:** A member can submit a short item to an event, it passes the existing content filter before anyone sees it, and the submitter knows the limits.
- **Rules and edge cases:**
  - 1. A submitted item is created against `communityItemSchema`: `title` up to 120, `description` up to 1000, `author` up to 60, and a `rating` between 0 and 5 that defaults to 5 and is not shown as a quality score in the event.
  - 2. The text passes `filterContentSafety` before it is stored, and a refused item keeps the text in the composer with a neutral message.
  - 3. An item is visible to the group only, and a link to it does not work for a non-member.
  - 4. A member can delete their own item at any time, and deletion removes it from the event list immediately.
  - 5. An officer can hide an item with a reason, and the author is told it was hidden and by which role, not which person.
  - 6. The `rating` field is stored for compatibility and is not used to order or rank items in an event.
  - 7. An item carries its author handle and creation time, and no other personal field.
  - 8. Submitting an item does not count toward the event total unless the event's measure says submissions count, and the measure list in SOC-1401 is the only place that decides.
- **Data:** `event_items` (`new`): id, event_id, author_id, title, description, created_at, hidden_at, hidden_reason.
- **API and events:** `POST /api/events/:id/items`, `DELETE /api/events/items/:id`. Events: `event.item.added`, `event.item.hidden` (`new`).
- **UI:** item composer with the three limits, item list in the event page.
- **Repo placement:** `packages/core/src/community/items.ts` (`new`).
- **Dependencies:** SOC-1401, SOC-501, SOC-505.
- **Acceptance:**
  - [ ] The schema limits are enforced on the server, not only in the composer.
  - [ ] A refused item keeps the text and stores nothing.
  - [ ] A non-member cannot open an item link.
  - [ ] `rating` does not affect order or ranking.
- **Test plan:** boundary tests at 120 and 1000 characters; a filter refusal test; a non-member access test.
- **Sources:** `communityItemSchema` and `filterContentSafety` are read from `packages/core/src/online/index.ts`; hiding and appeals follow SOC-505.
- **Baseline:** `[x]` the item schema and the safety filter exist. `[ ]` no event item store.
- **Arabic and RTL:** The composer mirrors and the character count is by character so Arabic text is not cut early; item cards keep the author handle left-to-right.

### SOC-1406 Results without a ranking of people

- **Parent / sub-features:** SOC-1403. Related SOC-901.
- **What it does:** An event ends with a group result and a recognition for the group, and no member is placed above another.
- **Rules and edge cases:**
  - 1. The result states the group total, the goal, whether it was met, and the number of members who joined.
  - 2. The result does not list members by contribution, and there is no per-member table, podium or "top contributor".
  - 3. A group that meets the goal reaches the next guild milestone where the milestone thresholds apply (0, 1000, 3500, 8000, 16000, 30000 in `packages/core/src/guilds/index.ts`), and the bonus is the guild bonus from the same file (0, 2, 5, 8, 12, 15 per cent).
  - 4. The bonus applies to the guild's own score and never to a learner's grade, certificate or course access.
  - 5. A member can see their own contribution in their own view after the event, and no one else can see it.
  - 6. The result is kept with the event and is readable by members after it ends.
  - 7. An event that no one joined ends with a result that says so, rather than a zero result presented as a failure.
  - 8. A test asserts that no event endpoint returns a member-ordered list.
- **Data:** no new table; the result is computed from `event_totals` and the guild score.
- **API and events:** `GET /api/events/:id/result`. Events: `event.result.published` (`new`).
- **UI:** result card with the four figures and the milestone line when it changes.
- **Repo placement:** Not built. There is no group-result-without-ranking module; `calculateGuildLevel` in `packages/core/src/guilds/index.ts` covers milestones only, with no event total and no result surface. The result rule belongs in `eventResults` in `packages/core/src/community/results.ts` (new).
- **Dependencies:** SOC-1403, SOC-901, SOC-704.
- **Acceptance:**
  - [ ] The result carries no member ordering.
  - [ ] The milestone and bonus values come from the guilds module, not from new numbers.
  - [ ] A bonus never affects a grade, certificate or access.
  - [ ] An event with no members says so.
- **Test plan:** a payload test asserting no ordered member list; a milestone boundary test at 1000 and 3500; an empty-event test.
- **Sources:** the milestone thresholds and bonus percentages are read from `packages/core/src/guilds/index.ts`; the no-ranking rule follows SOC-704.
- **Baseline:** `[x]` guild milestones and bonuses exist. `[ ]` no event result.
- **Arabic and RTL:** The result card mirrors; the four figures are labelled in the interface language and use the user's numerals.

### SOC-1407 Ending an event and what is kept

- **Parent / sub-features:** SOC-1401, SOC-1406.
- **What it does:** An event ends on time or early, its result is kept, and everything that identified individual activity in it is gone or reduced to a total.
- **Rules and edge cases:**
  - 1. An event ends automatically at its end time, and the result is computed once and stored.
  - 2. Ending early sets the end time to the moment of ending and computes the result from records up to that moment.
  - 3. After the end, `event_members` keeps only the count of joined members in the result, and the per-member rows are deleted on the retention window (`proposal`: 30 days).
  - 4. Submitted items stay in the group's library unless the author deletes them, and the event link on them is cleared at the same window.
  - 5. The result is readable by members indefinitely while the group exists, and is deleted with the group.
  - 6. An event cannot be reopened; a new event is created with a new id, and the page links the two by measure.
  - 7. Ending an event does not change any guild score beyond the bonus already applied in SOC-1406.
  - 8. A group deleted while an event runs deletes the event and its member rows in the same action.
- **Data:** `community_events.ended_at` and `state` (`new` fields); the retention job for `event_members`.
- **API and events:** `POST /api/events/:id/end`. Events: `event.ended` (`new`).
- **UI:** ended state on the event page with the result card.
- **Repo placement:** `packages/core/src/community/events.ts` (`new`).
- **Dependencies:** SOC-1406, REL-604, SOC-901.
- **Acceptance:**
  - [ ] The event ends on time and the result is computed once.
  - [ ] Per-member rows are deleted on the stated window and the count survives.
  - [ ] An ended event cannot be reopened.
  - [ ] Group deletion removes the event and its members together.
- **Test plan:** a fake clock test for automatic ending; a retention test for member rows; a group deletion test.
- **Sources:** our design; retention follows REL-604 and REL-605, and guild scores follow SOC-901.
- **Baseline:** `[ ]` no end state and no retention job.
- **Arabic and RTL:** The ended state and the result card mirror; the period the event ran is written as a sentence in the user's language.

### SOC-1408 Reporting something inside an event

- **Parent / sub-features:** SOC-1405, SOC-501.
- **What it does:** An event item or a member's conduct in an event can be reported through the same moderation path as the rest of the app.
- **Rules and edge cases:**
  - 1. The report control sits on an event item and on a member row in the event, and both use the fixed reason list from SOC-501.
  - 2. A report carries the event id, the item id when an item is reported, and the reporter's account, and not the reporter's handle.
  - 3. A reported item is not hidden automatically; hiding needs a moderation or officer action with a reason.
  - 4. The reported member is not told who reported them and is not removed from the event by the report alone.
  - 5. A report about conduct that happened outside the app is out of scope, and the form says what it can and cannot act on.
  - 6. Duplicate reports of the same item from the same account add a count rather than a second queue item.
  - 7. An officer who is the subject of a report cannot act on it, and the queue routes it to another moderator.
  - 8. The event's result is not altered by a report or by a later hiding, and the record of what happened stays as it was.
- **Data:** `reports` (from SOC-501) with `event_id` and `item_ref` (`new` fields).
- **API and events:** `POST /api/reports`. Events: `report.filed` (`new`).
- **UI:** report action on items and member rows.
- **Repo placement:** `packages/core/src/community/report.ts` (`new`).
- **Dependencies:** SOC-1405, SOC-501, SOC-505.
- **Acceptance:**
  - [ ] A report carries the event id and the item id when applicable.
  - [ ] A reported item is not auto-hidden.
  - [ ] An officer who is the subject cannot act on the report.
  - [ ] A report never changes a published result.
- **Test plan:** a payload test for the reporter handle absence; a conflict-of-interest test; a result-immutability test.
- **Sources:** our design; reasons, enforcement and appeals are SOC-501 and SOC-505.
- **Baseline:** `[ ]` no report path from an event.
- **Arabic and RTL:** The report form mirrors and the reason list is written in the interface language; the confirmation is one short sentence.
