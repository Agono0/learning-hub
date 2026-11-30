# 11.133 A discussion forum and its moderators

A forum has posts by many people and a few who keep order. These entries say what a moderator can see and do.

### PRM-1314 Moderation is a role with limits

- **Parent / sub-features:** children PRM-1315, PRM-1316, PRM-1317, PRM-1321
- **What it does:** A moderator can hide, lock, and move posts, and cannot edit another person's words.
- **Rules and edge cases:**
  - 1. The moderator role is a grant on one forum.
  - 2. A hide removes a post from members and keeps it for moderators.
  - 3. A test asserts that a moderator cannot edit a post body.
  - 4. A lock stops new replies and keeps the thread readable.
  - 5. A move keeps the thread's id.
  - 6. Every action is logged with the moderator and the reason.
  - 7. The limits say that a moderator can see hidden posts and drafts they should not.
- **Data:** a moderator grant.
- **API and events:** post hidden event.
- **UI:** The moderator menu.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1315, PRM-1316, PRM-1317, PRM-1321
- **Acceptance:**
  - [ ] The role is a grant.
  - [ ] Hides keep posts.
  - [ ] The edit test exists.
  - [ ] Locks keep threads readable.
  - [ ] Moves keep ids.
  - [ ] Actions are logged.
  - [ ] The see limit is stated.
- **Test plan:** a role test, an edit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no forum module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1315 Reports from members

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A member can report a post and the reporter is hidden from the author.
- **Rules and edge cases:**
  - 1. A report names the post and a reason from a short list.
  - 2. A report goes to moderators.
  - 3. A test asserts that the author payload has no reporter.
  - 4. A moderator answers with a fixed outcome such as kept or hidden.
  - 5. A reporter is told the outcome only.
  - 6. The limits say that repeated reports can be misused.
- **Data:** a report row.
- **API and events:** post reported event.
- **UI:** The report button.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314
- **Acceptance:**
  - [ ] Reports have reasons.
  - [ ] Moderators receive them.
  - [ ] The test exists.
  - [ ] Outcomes are fixed.
  - [ ] Reporters get outcomes.
  - [ ] The misuse limit is stated.
- **Test plan:** a report test, an outcome test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1316 Drafts and edits

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A draft is private to its author, and an edit history is visible to moderators only.
- **Rules and edge cases:**
  - 1. A draft is not sent to anyone else.
  - 2. An edit keeps the earlier text for moderators.
  - 3. A test asserts that a draft is absent from other payloads.
  - 4. Members see an edited mark and the time.
  - 5. A deleted post shows a removed marker.
  - 6. The limits say that edit history shows what was said before.
- **Data:** an edit history.
- **API and events:** post edited event.
- **UI:** The edited mark.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314, PRM-1202
- **Acceptance:**
  - [ ] Drafts are private.
  - [ ] Moderators see edits.
  - [ ] The test exists.
  - [ ] Members see a mark.
  - [ ] Deleted posts show a marker.
  - [ ] The history limit is stated.
- **Test plan:** a draft test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1317 Bans

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A ban ends a person's right to post and keeps their old posts unless the moderator removes them.
- **Rules and edge cases:**
  - 1. A ban can be timed or lasting.
  - 2. A banned person can still read unless the forum says otherwise.
  - 3. A test asserts that a ban stops new posts at once.
  - 4. The person is told the reason and the end time.
  - 5. An appeal goes to a person other than the banning moderator.
  - 6. The limits say that a ban can be evaded with another account.
- **Data:** a ban row.
- **API and events:** person banned event.
- **UI:** The ban dialog.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314, PRM-410
- **Acceptance:**
  - [ ] Bans can be timed.
  - [ ] Reading may continue.
  - [ ] The test exists.
  - [ ] The person is told.
  - [ ] Appeals go elsewhere.
  - [ ] The evasion limit is stated.
- **Test plan:** a ban test, an appeal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1318 Anonymous posting

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A forum can allow posts with a chosen name that the moderators can resolve to a person.
- **Rules and edge cases:**
  - 1. The setting is off by default.
  - 2. A post shows the chosen name.
  - 3. A test asserts that members see no account name.
  - 4. Moderators see the account behind a post when they open a report.
  - 5. The reveal is logged.
  - 6. The limits say that moderators know who posted.
- **Data:** an account link kept apart.
- **API and events:** identity revealed event.
- **UI:** The post header.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314, PRM-1202
- **Acceptance:**
  - [ ] The default is off.
  - [ ] Chosen names show.
  - [ ] The test exists.
  - [ ] Moderators resolve on report.
  - [ ] Reveals are logged.
  - [ ] The moderator limit is stated.
- **Test plan:** a payload test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1319 Private threads

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A private thread is visible to its listed people and to moderators only when someone reports it.
- **Rules and edge cases:**
  - 1. A private thread lists its members.
  - 2. Moderators do not see it by default.
  - 3. A test asserts that a moderator cannot open a private thread without a report.
  - 4. A report gives moderators read on that thread only.
  - 5. The members are told that a report gave access.
  - 6. The limits say that private threads can hold harm.
- **Data:** a member list.
- **API and events:** private thread opened by report event.
- **UI:** The notice.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314
- **Acceptance:**
  - [ ] Members are listed.
  - [ ] Moderators do not see by default.
  - [ ] The test exists.
  - [ ] A report gives read.
  - [ ] Members are told.
  - [ ] The harm limit is stated.
- **Test plan:** a thread test, a report test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1320 Slow mode and limits

- **Parent / sub-features:** parent PRM-1314
- **What it does:** A forum can limit how fast a person posts, and moderators are exempt only if the forum says.
- **Rules and edge cases:**
  - 1. A limit is a number of posts per hour.
  - 2. The default is 20, our number.
  - 3. A test asserts that the 21st post in an hour is refused.
  - 4. A new member has a stricter limit for 24 hours.
  - 5. The limit is shown to the person.
  - 6. The limits say that a limit cannot judge content.
- **Data:** a counter.
- **API and events:** post throttled event.
- **UI:** The limit note.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314
- **Acceptance:**
  - [ ] The limit is a number.
  - [ ] The default is 20.
  - [ ] The test exists.
  - [ ] New members are stricter.
  - [ ] The limit is shown.
  - [ ] The content limit is stated.
- **Test plan:** a rate test, a new member test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1321 What this cannot promise

- **Parent / sub-features:** parent PRM-1314
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A moderator cannot be kept from seeing hidden posts.
  - 2. A moderator cannot prevent a person returning with a new account.
  - 3. A moderator cannot judge intent.
  - 4. A moderator cannot hide that a report happened from staff.
  - 5. A moderator cannot recall a post read before it was hidden.
  - 6. A moderator cannot make a private thread safe.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/forum.ts` (new).
- **Dependencies:** PRM-1314
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
