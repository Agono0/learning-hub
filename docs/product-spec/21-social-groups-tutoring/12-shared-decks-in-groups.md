# 21.12 Shared decks inside a group

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-101..1108 and LMS-021. Grounded in `packages/core/src/online/index.ts` (`filterContentSafety`, the 500 character room message cap) and the deck and card tables in `packages/db/src/schema.ts`. A shared deck is a read only copy for a group; it is not a co-edited document, and the file states that limit plainly.

### SOC-1201 Sharing a deck with a group

- **Parent / sub-features:** area 21 groups, SOC-303. Children SOC-1202 (roles).
- **What it does:** A user can share a deck with a group or guild they belong to, and the share is a snapshot the group can study from, not a live link to the author's deck.
- **Rules and edge cases:**
  - 1. Only the deck's owner can share it, and the share names one group.
  - 2. The shared copy is a snapshot taken at share time, and later edits to the author's deck do not change it until the author pushes an update.
  - 3. Card text in the snapshot passes `filterContentSafety` before the share completes, and a blocked card refuses the share with the card named.
  - 4. The author sees the group name and the copy count, and never which member studied what.
  - 5. Unsharing removes the deck for new members and keeps it for members who already downloaded it, and the confirm says both.
  - 6. A shared deck never includes the author's notes (PLN-206) or their review history.
  - 7. The share is recorded with the deck, the group, the actor and the time, and keeps no card text.
  - 8. A deck already shared to the community library (SOC-701) can also be shared to a group, and the two shares are separate records with separate states.
- **Data:** `group_decks` (`new`): id, deck_id, group_kind, group_id, snapshot (jsonb), copy_count, state, created_at.
- **API and events:** `POST /api/groups/:id/decks`, `DELETE /api/groups/:id/decks/:sharedId`. Events: `group.deck_shared`, `group.deck_unshared` (`new`).
- **UI:** share action on the deck screen and a shared decks list on the group page.
- **Repo placement:** `packages/core/src/groups/decks.ts` (`new`).
- **Dependencies:** SOC-101, SOC-303, LMS-021, SOC-701.
- **Acceptance:**
  - [x] A shared deck is a snapshot and does not track later edits.
  - [ ] A blocked card refuses the share with the card named.
  - [x] Unsharing keeps existing downloads and says so.
  - [ ] The author never sees which member studied what.
- **Test plan:** a snapshot test with a later author edit; a blocked card test; an access test that member progress is absent from the author's payload.
- **Sources:** our design; the safety filter is read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no group deck sharing exists.
- **Arabic and RTL:** The group page reads right to left; card text follows the deck language; the confirm is translated.

### SOC-1202 Who in a group may share and unshare

- **Parent / sub-features:** SOC-1201. Children SOC-1203 (study from it).
- **What it does:** Sharing into a group follows the group's roles, so a member cannot fill a guild's deck list and an officer can remove a share.
- **Rules and edge cases:**
  - 1. In a guild, any member may share a deck and only an officer or the owner may remove one, matching the guild roles in `packages/core/src/guilds/index.ts`.
  - 2. In a course group, a teacher may share and remove, and a learner may share only if the course allows learner decks.
  - 3. A member can remove their own share at any time regardless of role.
  - 4. A removed share keeps the copies members already downloaded, matching SOC-1201.
  - 5. Every share and removal is recorded with the actor, the deck and the time, and no content.
  - 6. The role check runs on the server, and hiding a button is never the only guard.
  - 7. A group with more than 20 shared decks is refused a new share with the cap named, and the list is capped on the group page with a count of the rest.
  - 8. A share never grants a member edit rights over the author's deck, and the deck page says so.
- **Data:** none new beyond `group_decks`.
- **API and events:** none new.
- **UI:** shared decks list with role aware actions.
- **Repo placement:** `packages/core/src/groups/deck-roles.ts` (`new`).
- **Dependencies:** SOC-1201, SOC-902, LMS-067.
- **Acceptance:**
  - [x] Each role's share and remove rights are enforced on the server.
  - [x] A member can always remove their own share.
  - [ ] The 20 deck cap is enforced and named.
  - [ ] A share grants no edit rights.
- **Test plan:** a matrix test of role against action; a test at the cap; a test that a member's share can be removed by its author.
- **Sources:** the guild roles are read from `packages/core/src/guilds/index.ts`; the server check rule restates LMS-067.
- **Baseline:** `[ ]` no group deck sharing exists.
- **Arabic and RTL:** The list reads right to left; role labels are translated; counts use locale digits.

### SOC-1203 Studying from a group deck without leaking progress

- **Parent / sub-features:** SOC-1202. Children SOC-1204 (comments).
- **What it does:** A member studies a shared deck as their own copy, and the group sees an aggregate count of who studied, never an individual's answers.
- **Rules and edge cases:**
  - 1. Studying a group deck creates the member's own copy with the credit line from SOC-703.
  - 2. The group page shows the count of members who studied it and the total reviews, and no per member figure.
  - 3. A member's answers, grades and schedule never leave their own record.
  - 4. The author sees the same aggregate as everyone else, and no more.
  - 5. A member can leave the group and keep their copy, matching SOC-703.
  - 6. The aggregate is computed from the copies and is stated as a count, not a percentage.
  - 7. A group deck with no studies yet shows zero rather than hiding the row, so the deck's state is visible.
  - 8. The aggregate is never used in a league score or a guild bonus, which come from the guild's own scoring (SOC-705).
- **Data:** none new; reads copies.
- **API and events:** `GET /api/groups/:id/decks/:sharedId/stats`. Events: none.
- **UI:** shared deck row with a count.
- **Repo placement:** `packages/core/src/groups/deck-stats.ts` (`new`).
- **Dependencies:** SOC-1201, SOC-703, SOC-705.
- **Acceptance:**
  - [ ] No per member figure appears to anyone.
  - [ ] The count is a count, not a percentage.
  - [ ] A zero study deck shows zero.
  - [ ] The aggregate never feeds a league score or a guild bonus.
- **Test plan:** a payload test asserting the aggregate has no member ids; a test for the zero case; a test that no league table is written.
- **Sources:** our design; the aggregate rule follows the no ranking rule in SOC-1005.
- **Baseline:** `[ ]` no group deck stats exist.
- **Arabic and RTL:** The row reads right to left; counts use locale digits.

### SOC-1204 Comments on a shared deck, or none

- **Parent / sub-features:** SOC-1203. Children SOC-1205 (updates).
- **What it does:** A group deck can carry comments on a card, and the group's setting decides whether comments exist at all, so a group that does not want them gets none.
- **Rules and edge cases:**
  - 1. Comments are off by default for a group deck and the owner of the share can turn them on.
  - 2. A comment is capped at 500 characters and passes the safety filter, matching the room message cap.
  - 3. A comment is attached to a card id in the snapshot and is visible to the group's members only.
  - 4. An officer can remove a comment and the removal leaves a placeholder with the reason code.
  - 5. Comments are kept for the life of the share and deleted with it.
  - 6. A comment never changes a card, a deck or anyone's schedule.
  - 7. The comment count on a card is shown to members and never to the author unless they are also a member.
  - 8. A member can report a comment through the group's moderation path (SOC-506), and the report goes to officers first.
- **Data:** `deck_comments` (`new`): shared_id, card_id, author_id, body, removed_at, removed_by, created_at.
- **API and events:** `POST /api/groups/:id/decks/:sharedId/comments`. Events: `deck_comment.posted` (`new`).
- **UI:** comment thread under a card in the group deck view.
- **Repo placement:** `packages/core/src/groups/deck-comments.ts` (`new`).
- **Dependencies:** SOC-1203, SOC-501, SOC-506.
- **Acceptance:**
  - [ ] Comments are off by default.
  - [ ] The 500 character cap and safety filter apply.
  - [ ] A removal leaves a placeholder with a reason.
  - [ ] A comment changes no card, deck or schedule.
- **Test plan:** a test for the default off state; cap and filter tests; a test that removal records the officer; a test that no schedule field changes.
- **Sources:** the cap and filter are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no deck comments exist.
- **Arabic and RTL:** Comments follow their own direction; the thread reads right to left; the placeholder is translated.

### SOC-1205 Pushing an update to a shared deck

- **Parent / sub-features:** SOC-1204, SOC-1201. Children SOC-1206.
- **What it does:** An author can publish a new snapshot to a group deck, and members are told once with a count of changed cards, and their own progress is kept.
- **Rules and edge cases:**
  - 1. Pushing an update replaces the snapshot and increments its version, and the previous version is kept for 30 days (`proposal`) for reference.
  - 2. The update states the count of cards added, changed and removed, and members see that before the change applies.
  - 3. A member's copy keeps its own progress, and a removed card is kept in the member's copy as archived rather than deleted, so no progress is lost.
  - 4. Members are told once per update with the counts, and the notice carries no card text.
  - 5. An update that removes more than half the cards requires a second confirmation naming the count.
  - 6. The author cannot push an update to a share they no longer own.
  - 7. Every push is recorded with the counts and no content.
  - 8. A member can decline an update, which keeps their copy at the old snapshot, and the screen says they will miss later changes.
- **Data:** `deck_snapshots` (`new`): shared_id, version, snapshot, added, changed, removed, created_at.
- **API and events:** `POST /api/groups/:id/decks/:sharedId/update`. Events: `group.deck_updated` (`new`).
- **UI:** update action for the sharer and an update notice for members.
- **Repo placement:** `packages/core/src/groups/deck-updates.ts` (`new`).
- **Dependencies:** SOC-1201, SOC-1203, SOC-708.
- **Acceptance:**
  - [ ] The update states added, changed and removed counts before applying.
  - [ ] A removed card is archived in a member's copy, not deleted.
  - [ ] An update removing over half the cards needs a second confirmation.
  - [ ] A member can decline and the consequence is stated.
- **Test plan:** a snapshot version test; a test that member progress survives a removed card; a test for the half rule; a test that a declined update leaves the copy at the old version.
- **Sources:** our design; the notice rule restates SOC-708.
- **Baseline:** `[ ]` no update path exists.
- **Arabic and RTL:** The notice is translated; counts use locale digits; the decline consequence is plain text.

### SOC-1206 A group deck and its author's account

- **Parent / sub-features:** SOC-1205, REL-604. Children SOC-1207.
- **What it does:** When the author deletes their account, the group deck stays usable with a stated author label, so a group's study material does not vanish.
- **Rules and edge cases:**
  - 1. On account deletion the share stays with the group and the author label becomes a removed author label, matching the removed teacher label in LMS-117.
  - 2. The credit line on member copies also becomes the removed author label, and the label is not editable.
  - 3. An officer or the owner can remove the share afterwards, and removal follows SOC-1201.
  - 4. The share can no longer be updated, because there is no author, and the group page says so.
  - 5. Comments written by the deleted author are removed with the account, and their placeholders are removed too rather than left blank.
  - 6. The deck's card text stays, because it is group material now, and the deletion confirm for the author says so before it runs.
  - 7. The record of the share keeps no author identifier after deletion.
  - 8. A member's copy keeps working and keeps its credit label.
- **Data:** none new; `group_decks.author_id` becomes null with a state flag (`new` column).
- **API and events:** none new.
- **UI:** the removed author label on the group page.
- **Repo placement:** `packages/core/src/groups/deck-offboarding.ts` (`new`).
- **Dependencies:** SOC-1201, REL-604, LMS-117.
- **Acceptance:**
  - [ ] The share stays with a removed author label.
  - [ ] An update is refused with no author and the page says so.
  - [ ] The author's comments are removed with the account.
  - [ ] The author's deletion confirm says the deck text stays.
- **Test plan:** a deletion test asserting the share survives with no author id; a test that an update is refused; a test that comments are removed.
- **Sources:** our design; the deletion rule restates REL-604 and the label restates LMS-117.
- **Baseline:** `[ ]` no offboarding rule exists.
- **Arabic and RTL:** The removed author label is translated; the group page reads right to left.

### SOC-1207 Reporting a group deck

- **Parent / sub-features:** SOC-1206, SOC-506. Children SOC-1208.
- **What it does:** A member can report a shared deck, and three open reports hide it from the group list until an officer decides.
- **Rules and edge cases:**
  - 1. The reasons are: wrong answers, offensive content, copied content, and other with a line of text.
  - 2. One report per member per share, and reporting again updates the first.
  - 3. Three open reports hide the share from the group list and the group is told the deck is under review without naming reporters.
  - 4. An officer decides, and a decision needs a reason code; a removal keeps member copies, matching SOC-1201.
  - 5. The reporter is told the outcome in one line when it closes.
  - 6. A report never deletes a member's copy.
  - 7. The report record is kept for the life of the share and carries no card text.
  - 8. Repeated unfounded reports from one member are rate limited after 10 in 30 days (`proposal`), matching the community rule in SOC-707.
- **Data:** `deck_reports` (`new`): shared_id, reporter_id, reason_code, note, state, created_at.
- **API and events:** `POST /api/groups/:id/decks/:sharedId/report`. Events: `deck.reported` (`new`).
- **UI:** report action and the officer's queue.
- **Repo placement:** `packages/core/src/groups/deck-reports.ts` (`new`).
- **Dependencies:** SOC-1201, SOC-506, SOC-707.
- **Acceptance:**
  - [ ] One report per member per share, updated not duplicated.
  - [ ] Three open reports hide the share from the list.
  - [ ] A removal keeps member copies.
  - [ ] The reporter is told the outcome.
- **Test plan:** upsert and threshold tests; a test that a copy survives removal; a test for the rate limit.
- **Sources:** our design; the reason list and threshold restate SOC-707.
- **Baseline:** `[ ]` no deck report exists.
- **Arabic and RTL:** Reasons are translated; the note accepts Arabic; the outcome line reads right to left.

### SOC-1208 What a shared deck never exposes

- **Parent / sub-features:** SOC-1207, SOC-603. Children none.
- **What it does:** One page lists what sharing a deck to a group does not reveal, so an author can decide to share without reading code.
- **Rules and edge cases:**
  - 1. The page lists what is shared: card fronts, backs, explanations and tags that the author chooses, in a snapshot.
  - 2. It lists what is never shared: the author's notes, review history, schedule, other decks, other courses and the list of who studied it.
  - 3. It states that members get their own copies and that the author cannot see their answers.
  - 4. It states that unsharing keeps existing copies and that a removal by an officer does the same.
  - 5. It states that the author's account deletion leaves the deck with the group, matching SOC-1206.
  - 6. The page is one screen long and is linked from the share confirm.
  - 7. Every claim is checked by a test against the payloads it names, so the copy cannot drift.
  - 8. The page version is recorded with each share so a later change is visible to the author.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/groups/decks/what-is-shared/page.tsx` (`new`).
- **Repo placement:** copy with the group pages; the assertion tests live with the groups module.
- **Dependencies:** SOC-1201, SOC-1203, PLN-206, SOC-1206.
- **Acceptance:**
  - [ ] The shared and never shared lists match the snapshot and the payloads, enforced by a test.
  - [ ] The page states that members' answers are invisible to the author.
  - [ ] The page states the deletion behaviour.
  - [ ] The page version is recorded with each share.
- **Test plan:** a test that the copy list and the snapshot field set share one source; payload tests for the author view; a copy review against the points.
- **Sources:** our design; the notes rule restates PLN-206 and the deletion rule restates SOC-1206.
- **Baseline:** `[ ]` no such page exists.
- **Arabic and RTL:** The page reads right to left and is written in the UI language.
