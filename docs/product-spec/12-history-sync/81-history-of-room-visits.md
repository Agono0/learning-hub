# 12.81 History of room visits

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Visits hold no other person's name.

### HIS-870 Room visit record

- **Parent / sub-features:** parent HIS-001, children HIS-870.1 to HIS-870.2
- **What it does:** Keeps a short record of rooms a member joined.
- **Rules and edge cases:**
  1. A visit holds room title, start, end and the member's review count.
  2. It holds no other participant's name.
  3. The list keeps the last 100 visits (proposal).
  4. Visits are private to the member.
  5. A visit is written when the member leaves or the session ends.
  6. A test asserts that no other names are stored.
- **Data:** visit rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/me/room-visits`.
- **UI:** a visits list.
- **Repo placement:** `packages/core/src/history/room-visits.ts` (new)
- **Dependencies:** HIS-001, COL-1280
- **Acceptance:**
  - [ ] Own only.
  - [ ] No names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Participants are cleared on boot in study-room.ts and nothing is kept per visit.
- **Arabic and RTL:** Titles keep their own direction.

### HIS-871 Visit totals

- **Parent / sub-features:** parent HIS-870, children HIS-871.1 to HIS-871.2
- **What it does:** Summarizes visits.
- **Rules and edge cases:**
  1. Totals show visits, minutes and reviews for 7 and 30 days.
  2. Totals use the member's display zone for day edges.
  3. Totals update when a visit is written.
  4. Totals are computed locally from visit rows.
  5. Deleted visits leave totals at the next compute.
  6. A test asserts that day edges use the display zone.
- **Data:** none.
- **API and events:** none.
- **UI:** a totals strip.
- **Repo placement:** `packages/core/src/history/room-totals.ts` (new)
- **Dependencies:** HIS-870, HIS-770
- **Acceptance:**
  - [ ] Totals right.
  - [ ] Zone used.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No totals exist.
- **Arabic and RTL:** Digits follow the locale.

### HIS-872 Visit deletion

- **Parent / sub-features:** parent HIS-870, children HIS-872.1 to HIS-872.2
- **What it does:** Lets a member remove visits.
- **Rules and edge cases:**
  1. A member can delete one visit or all.
  2. Delete is local and on the server.
  3. A deleted visit never returns from another device.
  4. Delete is a tombstone until synced everywhere.
  5. Deleting all needs one confirm.
  6. A test asserts that deletes win over later syncs.
- **Data:** none.
- **API and events:** `DELETE /api/me/room-visits/:id`.
- **UI:** a delete action.
- **Repo placement:** `packages/core/src/history/room-visit-delete.ts` (new)
- **Dependencies:** HIS-870
- **Acceptance:**
  - [ ] Delete wins.
  - [ ] Confirm shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deletion exists.
- **Arabic and RTL:** Dialog text is translated.

### HIS-873 Visit retention

- **Parent / sub-features:** parent HIS-870, children HIS-873.1 to HIS-873.2
- **What it does:** Sets how long visits live.
- **Rules and edge cases:**
  1. Visits are kept 180 days (proposal).
  2. Older visits are deleted, totals for them are dropped.
  3. The member can choose 30, 90 or 180 days.
  4. A workspace owner cannot read visits.
  5. A data request returns the member's visits.
  6. A test asserts that owners cannot read visits.
- **Data:** retention setting; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a retention setting.
- **Repo placement:** `packages/core/src/history/room-visit-retention.ts` (new)
- **Dependencies:** HIS-870
- **Acceptance:**
  - [ ] Expiry runs.
  - [ ] Owners blocked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No retention exists.
- **Arabic and RTL:** Numbers follow the locale.

### HIS-874 Visit sync

- **Parent / sub-features:** parent HIS-870, children HIS-874.1 to HIS-874.2
- **What it does:** States how visits move between devices.
- **Rules and edge cases:**
  1. Visits are append only rows keyed by session id.
  2. Two devices writing one session merge by taking the larger review count.
  3. Offline visits queue in the outbox.
  4. A visit for a deleted room title keeps the saved title.
  5. A visit older than retention is dropped on arrival.
  6. A test asserts that the larger count wins.
- **Data:** none.
- **API and events:** visit ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/room-visit-sync.ts` (new)
- **Dependencies:** HIS-870, HIS-750
- **Acceptance:**
  - [ ] Larger wins.
  - [ ] Queue works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No visit sync exists.
- **Arabic and RTL:** None.

### HIS-875 Visit privacy for young members

- **Parent / sub-features:** parent HIS-870, children HIS-875.1 to HIS-875.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. A linked teacher sees visit totals, not titles.
  2. Visit titles of young members never reach other students.
  3. Young members can delete visits at any time.
  4. Retention for young members is at most 90 days.
  5. A parent link shows totals only.
  6. A test asserts that titles are not visible to teachers.
- **Data:** none.
- **API and events:** none.
- **UI:** a totals view.
- **Repo placement:** `packages/core/src/history/room-visit-young.ts` (new)
- **Dependencies:** HIS-870
- **Acceptance:**
  - [ ] Titles hidden.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young rule exists.
- **Arabic and RTL:** Text is translated.
