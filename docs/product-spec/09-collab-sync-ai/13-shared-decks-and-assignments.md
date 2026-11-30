# 09.13 Shared decks, group study and assignments

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`decks` with `name`, `description`, `emoji`, `desiredRetention`, `delayedFeedback` and FSRS weights; no membership or assignment tables), `packages/core/src/share-channels/engine.ts` (item revisions and learner state) and HIS-041 (cards and review history merge by union). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A shared deck is where collaboration meets spaced repetition, and the two do not behave alike: content can be shared, but a review history cannot be merged like text. These entries state what is shared, what stays personal, and what an assignment means when it is a study task rather than a message.

### COL-160 What is shared when a deck is shared

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-160.1 to COL-160.3
- **What it does:** Separates the deck's content from each learner's review state, so sharing a deck never shares anyone's memory of it.
- **Rules and edge cases:**
  1. A shared deck shares: card fronts and backs, deck name and description, card order within the deck, and the deck's tags.
  2. It never shares: review history, FSRS state per card, due dates, leech flags, personal notes on cards, or study statistics.
  3. Each member's scheduling stays theirs, and the deck's `desiredRetention` and `delayedFeedback` are deck-level settings that a member may override personally without changing the shared deck.
  4. A member adding a card to a shared deck adds it for everyone when they have edit permission, and the card is attributed to them in the deck's history.
  5. A member's personal card added to a shared deck is visible to others as content; the member's own scheduling of it is not.
  6. Deleting a card from a shared deck removes it for everyone but does not remove anyone's review history, which stays as a record attached to a deleted card.
  7. A shared deck that is a channel item follows HIS-120: channel content replaces where the member has not diverged, learner state is never written.
  8. Card counts shown in the deck list are content counts, not due counts, because due counts are personal.
  9. Two members studying the same deck at the same time do not see each other's answers or grades.
  10. A test asserts that a shared deck's payload contains no FSRS field and no due date.
- **Data:** `decks` shared content; `cards` content rows; per-learner scheduling rows keyed by card and learner.
- **API and events:** deck share path; events `deck.shared`, `card.added-to-shared`.
- **UI:** deck header shows content counts and a note that scheduling is personal.
- **Repo placement:** deck module in `packages/core/src/`, `packages/db/src/schema.ts`, deck view in `apps/web/src/`.
- **Dependencies:** HIS-041, HIS-120, COL-141.
- **Acceptance:**
  - [ ] A shared deck payload has no scheduling field.
  - [ ] Adding a card is attributed in deck history.
  - [ ] Deleting a card keeps review records as history.
  - [ ] Due counts never appear in a shared list.
- **Test plan:** payload assertion tests; an attribution test; a delete-and-review-record test.
- **Sources:** none external.
- **Baseline:** [~] `decks` and per-card scheduling exist locally. [ ] No sharing, no attribution, no separation rule stated.
- **Arabic and RTL:** Card text follows `dir="auto"` per side; card counts use locale digits and the personal-scheduling note is one localized sentence.

### COL-161 A deck used by a group

- **Parent / sub-features:** parent COL-160, children COL-161.1 to COL-161.3
- **What it does:** States what a group gains from studying the same deck together, without turning one member's progress into another's dashboard.
- **Rules and edge cases:**
  1. A group deck shows aggregate counts to everyone: cards total, cards reviewed by at least one member, and reviews in the last 7 days.
  2. It never shows a per-member breakdown to anyone, including the deck owner, beyond what a member chooses to share.
  3. A member may opt into a "study buddy" view that shares their due count with one other member for a session, and it ends when the session ends.
  4. The aggregate counts are computed locally from what each device has and are labelled as approximate, because the server does not hold scheduling.
  5. A deck with a group larger than 50 members (proposal) shows aggregates only and no per-member presence.
  6. Aggregate counts never include a member's personal cards added privately to their own copy.
  7. A member leaving the group does not change the deck content and removes their future contribution to aggregates.
  8. There is no leaderboard, streak comparison or ranking in this entry, and the aggregate view has no sortable member column.
  9. Aggregates are recomputed on open, not pushed live, so a group does not see counts change while studying.
  10. A test asserts that no per-member review count appears in any group response.
- **Data:** aggregate computation local; no per-member exposure table.
- **API and events:** group deck read path; event `deck.aggregates-refreshed`.
- **UI:** aggregate strip on the deck header; study-buddy toggle per session.
- **Repo placement:** deck view, aggregates in `packages/core/src/`.
- **Dependencies:** COL-160, COL-002, COL-133.
- **Acceptance:**
  - [ ] No per-member review count appears in a response, asserted on the body.
  - [ ] Aggregates are labelled approximate.
  - [ ] Study-buddy sharing ends with the session.
  - [ ] A 51 member group shows aggregates only.
- **Test plan:** route tests with three members; a session-end test; a body assertion.
- **Sources:** none external. The 50 member threshold is a proposal.
- **Arabic and RTL:** Aggregate labels use locale digits and localized plurals; the study-buddy control sits in the deck header without mirroring its label.
- **Baseline:** [~] Deck content and per-card scheduling exist locally. [ ] No group deck, no aggregates, no opt-in sharing.

### COL-162 Assigning study to a member

- **Parent / sub-features:** parent COL-160, children COL-162.1 to COL-162.3
- **What it does:** States what an assignment means when the thing assigned is study rather than a task, so it does not become a demand the app cannot verify.
- **Rules and edge cases:**
  1. An assignment names a deck, a card subset or a page, a due date, and the member or group it is for.
  2. The assignee may accept, decline with a reason, or accept later; declining notifies the assigner once and records the reason they gave, if any.
  3. Completion is reported by the assignee, not inferred from review counts, because the app does not hold a member's scheduling server-side.
  4. An assignment never blocks anything, never locks a page and never changes a member's schedule automatically.
  5. A due date is a date in the assignee's own timezone, resolved at assignment time and shown with the zone when the two differ.
  6. An assignment appears in the assignee's task list as an ordinary item and follows the same notification rules (COL-090).
  7. An assigner sees status as one of: not started, accepted, declined, reported done, overdue. Nothing finer.
  8. An assignment to a group records per-member status only for the assigner, and no member sees another member's status.
  9. Reassigning to a different member creates a new assignment and closes the old one as `reassigned`, keeping the record.
  10. Deleting the assigned deck closes the assignment as `target-deleted` rather than leaving it dangling.
- **Data:** `study_assignments` (id, workspace_id, target_kind, target_id, assignee, assigner, due_at, due_zone, state, decline_reason, created_at).
- **API and events:** assignment routes; events `assignment.created`, `assignment.updated`.
- **UI:** assignment card in the task list with accept and decline; assigner view with per-member status.
- **Repo placement:** assignment module in `packages/core/src/` marked `new`, `packages/db/src/schema.ts`, task list in `apps/web/src/`.
- **Dependencies:** COL-160, COL-036, COL-090, COL-092.
- **Acceptance:**
  - [ ] Completion is only reported by the assignee, never inferred.
  - [ ] A declined assignment notifies the assigner once.
  - [ ] A member never sees another member's status.
  - [ ] A deleted deck closes the assignment with `target-deleted`.
- **Test plan:** route tests per state transition; a timezone test across two zones; a visibility test.
- **Sources:** none external.
- **Arabic and RTL:** Dates use the assignee's locale format with the zone shown when it differs; the accept and decline actions are localized verbs at the logical end.
- **Baseline:** [ ] No assignment model exists for study targets.

### COL-163 Reviewing a shared deck's content

- **Parent / sub-features:** parent COL-160, children COL-163.1 to COL-163.3
- **What it does:** States how a member proposes a change to a shared deck's content, since a deck used by a group cannot be edited freely by everyone.
- **Rules and edge cases:**
  1. A member without edit permission can propose a change to a card or propose a new card; the proposal is a review item, not a live edit.
  2. A proposal shows a diff of front and back text and a short reason field that is optional.
  3. An owner or editor accepts or rejects with one action; rejection may carry a reason, and the proposer is notified once.
  4. Accepted proposals apply as one edit with the proposer recorded as the source and the acceptor as the actor, both in the deck's history.
  5. A proposal on a card that changed since the proposal was made is shown against the current version and marked `stale`, and the acceptor decides.
  6. Proposals expire after 30 days (proposal) and are listed as expired rather than deleted.
  7. A member can withdraw their own proposal at any time before a decision.
  8. Proposals never touch scheduling state; accepting a text change does not reset anyone's interval.
  9. A deck with more than 20 open proposals (proposal) shows a count and asks the editors to clear them before new ones are added.
  10. Nothing in a proposal notifies every member; only the proposer and the deciding editor are involved.
- **Data:** `deck_proposals` (id, deck_id, card_id, kind, diff json, reason, state, created_at, decided_at, decided_by).
- **API and events:** proposal routes; events `proposal.created`, `proposal.decided`.
- **UI:** proposal list for editors; a propose action on a card for members.
- **Repo placement:** deck module, proposal routes, deck view.
- **Dependencies:** COL-160, COL-036, COL-038, HIS-140.
- **Acceptance:**
  - [ ] Accepting a proposal produces one history entry naming both people.
  - [ ] A stale proposal is marked and still decidable.
  - [ ] Accepting does not change any scheduling state, asserted on scheduling rows.
  - [ ] A withdrawn proposal leaves the list.
- **Test plan:** route tests per state; a scheduling-untouched assertion; an expiry test with a fake clock.
- **Sources:** none external. The 30 day expiry and 20 proposal cap are proposals.
- **Arabic and RTL:** Diffs show front and back as separate blocks each `dir="auto"`; proposal states are localized labels, not enum values.
- **Baseline:** [ ] No proposal or review path exists for deck content.

### COL-164 Study session with a group

- **Parent / sub-features:** parent COL-160, children COL-164.1 to COL-164.3
- **What it does:** States what a shared review session does when several members review the same deck at once, given that each has their own due cards.
- **Rules and edge cases:**
  1. A group session shares a timer and a presence list (COL-084, COL-083) and does not share cards: each member reviews their own due cards.
  2. A member with no due cards sees "nothing due" and may study ahead, which is their own choice and is recorded in their own history only.
  3. Grades are never shared in a group session. The session summary shows each member their own counts only.
  4. The group session's shared element is the timer and an optional shared goal, such as "review 200 cards together", computed from each member's own count at the end.
  5. A shared goal never reveals a per-member contribution.
  6. A member can leave the session without ending it for others; the timer continues.
  7. A session ending writes a room summary per COL-088 on each member's device, from their own view.
  8. A member's cards never appear on another member's screen, including in a "who is on which card" indicator, which does not exist.
  9. The session does not change any member's schedule beyond the reviews they actually did.
  10. A group session with a shared deck follows the deck's content as it is at session start; a content change mid-session applies on the next session.
- **Data:** no new table beyond room state; per-member summary per COL-088.
- **API and events:** session frames from COL-084; events `session.started`, `session.ended`.
- **UI:** session view with timer, own card area, and own counts at the end.
- **Repo placement:** room and session UI in `apps/web/src/`, deck module for card selection.
- **Dependencies:** COL-083, COL-084, COL-088, COL-160.
- **Acceptance:**
  - [ ] No card content is sent to another member during a session.
  - [ ] Grades never leave the device, asserted on session frames.
  - [ ] A shared goal reveals no per-member contribution.
  - [ ] Leaving does not end the session for others.
- **Test plan:** frame assertion tests with two clients; a leave test.
- **Sources:** none external.
- **Arabic and RTL:** The shared goal counts use locale digits; the session summary is one column per member on their own device, so no mirrored comparison layout exists.
- **Baseline:** [~] Room timer and presence exist (COL-083, COL-084). [ ] No study session, no per-member summary link.

### COL-165 What a deck share never carries

- **Parent / sub-features:** parent COL-160, children COL-165.1 to COL-165.3
- **What it does:** Lists the things people assume travel with a shared deck and states that they do not, so nobody shares a deck expecting to share their progress or their notes.
- **Rules and edge cases:**
  1. Not carried: review history, due dates, FSRS parameters per card, leech status, personal notes on cards, personal tags.
  2. Not carried: the deck's own analytics, such as retention curves or review counts per day.
  3. Not carried: the deck owner's study settings beyond the deck-level `desiredRetention` and `delayedFeedback`, which are content-level choices.
  4. Not carried: attachments on cards, which follow COL-110 and are shared only when the card content references a shared attachment.
  5. Not carried: any record of who studied what and when.
  6. Carried: card content, order, deck metadata and tags that are deck-level.
  7. The share screen lists the carried and not-carried sets, in that order, before the learner confirms.
  8. A member's local copy of a shared deck keeps their scheduling when the deck is updated (HIS-120), which is the reason none of it is carried.
  9. Unsubscribing from a deck share keeps the member's scheduling for cards they still have (HIS-127).
  10. A test asserts each not-carried item is absent from a share payload, by field name.
- **Data:** no new table. The share payload builder has an explicit field allow-list.
- **API and events:** share payload builder; a test enumerating fields.
- **UI:** share confirmation listing carried and not carried.
- **Repo placement:** deck share module, `packages/core/src/`.
- **Dependencies:** COL-160, HIS-120, HIS-127, COL-110.
- **Acceptance:**
  - [ ] Each not-carried field is absent from the payload, by name.
  - [ ] The share screen lists both sets before confirming.
  - [ ] Unsubscribing keeps the member's scheduling.
- **Test plan:** payload field enumeration test; a screen text test.
- **Sources:** none external.
- **Baseline:** [~] Deck content and per-card scheduling exist locally. [ ] No share payload, no allow-list, no confirmation text.
- **Arabic and RTL:** The two lists are plain lists; field labels are localized and no raw field name is shown to learners.
