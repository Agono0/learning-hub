# 18.40 Shared reading groups

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover shared reading sessions, group marks, plans, questions, moderation, privacy and positions. Core reading is 18.4.

### RGR-001 Shared reading sessions

- **Parent / sub-features:** RGR-000 reading groups. Children RGR-002 to RGR-008.
- **What it does:** Named people can read the same document and see each other's position if they opt in.
- **Rules and edge cases:**
  1. Opt in per session.
  2. Position shown as a page chip with the name.
  3. No presence tracking outside the session.
  4. Leaving stops sharing at once.
  5. Works for documents everyone has access to.
  6. No audio or chat built in.
- **Data:** `reading_groups`, migration `079` (placeholder).
- **API and events:** event `reading.group_joined`.
- **UI:** a group bar.
- **Repo placement:** `packages/core/src/reading/groups.ts` (new), tests `packages/core/tests/groups.test.ts` (new)
- **Dependencies:** ARV-005, CLN-001
- **Acceptance:**
  - [ ] Opt in.
  - [ ] Names only.
  - [ ] Leave stops.
  - [ ] Access checked.
- **Test plan:** two user test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-002 Group annotations and filters

- **Parent / sub-features:** RGR-001.
- **What it does:** Group members' annotations show with names and can be filtered by person.
- **Rules and edge cases:**
  1. Colors are labeled by name.
  2. Filter by person.
  3. Own annotations are private until shared per mark.
  4. Share per mark or per document.
  5. Unshare removes from others at once.
  6. Count per person.
- **Data:** share flags.
- **API and events:** none.
- **UI:** a people filter.
- **Repo placement:** `packages/core/src/reading/group-marks.ts` (new), tests `packages/core/tests/group-marks.test.ts` (new)
- **Dependencies:** ARV-002, CMT-003
- **Acceptance:**
  - [ ] Labeled.
  - [ ] Filter.
  - [ ] Private by default.
  - [ ] Unshare.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-003 Group reading plan

- **Parent / sub-features:** RGR-001.
- **What it does:** A shared plan sets portions by date, and each member sees their own progress privately.
- **Rules and edge cases:**
  1. Plan owner sets portions.
  2. Members opt in.
  3. Progress is private by default.
  4. Members can share progress.
  5. Reminders per member rules.
  6. Plan ends on a date.
- **Data:** plan rows.
- **API and events:** none.
- **UI:** a plan page.
- **Repo placement:** `packages/core/src/reading/group-plan.ts` (new), tests `packages/core/tests/group-plan.test.ts` (new)
- **Dependencies:** PRG-003
- **Acceptance:**
  - [ ] Portions.
  - [ ] Opt in.
  - [ ] Private progress.
  - [ ] Per member reminders.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-004 Discussion questions per passage

- **Parent / sub-features:** RGR-001.
- **What it does:** Members can attach a question to a passage and others answer in a thread.
- **Rules and edge cases:**
  1. Question is a comment kind.
  2. Threads follow ARV-005.
  3. Questions list in order.
  4. Resolved state.
  5. Owner can hide.
  6. Notifications follow rules.
- **Data:** comments.
- **API and events:** none.
- **UI:** a questions list.
- **Repo placement:** `packages/core/src/reading/group-questions.ts` (new), tests `packages/core/tests/group-questions.test.ts` (new)
- **Dependencies:** ARV-005, ARV-006
- **Acceptance:**
  - [ ] Question kind.
  - [ ] Threads.
  - [ ] Resolve.
  - [ ] Hide.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-005 Moderation and removal

- **Parent / sub-features:** RGR-001.
- **What it does:** The owner can remove members and hide content, with notices.
- **Rules and edge cases:**
  1. Removal ends access at once.
  2. Their marks hide or stay by owner choice.
  3. A notice is shown to the removed person.
  4. Owner actions are logged.
  5. Reports go to the owner.
  6. No public groups.
- **Data:** log.
- **API and events:** none.
- **UI:** a members list.
- **Repo placement:** `packages/core/src/reading/group-mod.ts` (new), tests `packages/core/tests/group-mod.test.ts` (new)
- **Dependencies:** CLN-001
- **Acceptance:**
  - [ ] Removal ends access.
  - [ ] Choice for marks.
  - [ ] Log.
  - [ ] No public groups.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-006 Group privacy and data limits

- **Parent / sub-features:** RGR-001.
- **What it does:** A group sees only what each member shares, and leaving does not delete personal data.
- **Rules and edge cases:**
  1. Sharing is per item.
  2. Leaving keeps personal copies.
  3. Group deletion asks about shared marks.
  4. No analytics on members.
  5. Export includes own marks only.
  6. States rules in a page.
- **Data:** none.
- **API and events:** none.
- **UI:** a rules page.
- **Repo placement:** `packages/core/src/reading/group-privacy.ts` (new), tests `packages/core/tests/group-privacy.test.ts` (new)
- **Dependencies:** CLN-006
- **Acceptance:**
  - [ ] Per item.
  - [ ] Leave keeps copies.
  - [ ] No analytics.
  - [ ] Rules page.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-007 Sync of positions without presence

- **Parent / sub-features:** RGR-001.
- **What it does:** Positions update on page change only, not live cursors, to limit data and distraction.
- **Rules and edge cases:**
  1. Update on page change.
  2. Max one update per 5 seconds (proposal).
  3. No cursor or typing indicators.
  4. Stale positions marked with time.
  5. Offline shows last known.
  6. Opt out any time.
- **Data:** position rows.
- **API and events:** none.
- **UI:** a position chip.
- **Repo placement:** `packages/core/src/reading/group-position.ts` (new), tests `packages/core/tests/group-position.test.ts` (new)
- **Dependencies:** RGR-001
- **Acceptance:**
  - [ ] Page change only.
  - [ ] Rate limit.
  - [ ] Stale marked.
  - [ ] Opt out.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGR-008 Group reading tests

- **Parent / sub-features:** RGR-001.
- **What it does:** Tests cover join, leave, share, unshare and removal with three users.
- **Rules and edge cases:**
  1. Fixture of three users.
  2. Assertions on visibility.
  3. Leave and remove cases.
  4. Offline case.
  5. Failures block merge.
  6. Names listed.
- **Data:** tests.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/group-tests.ts` (new), tests `packages/core/tests/group-tests.test.ts` (new)
- **Dependencies:** RGR-001
- **Acceptance:**
  - [ ] Three users.
  - [ ] Visibility asserted.
  - [ ] Offline.
  - [ ] Blocks merge.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
