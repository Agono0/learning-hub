# 09.76 Time-limited membership

Repo facts checked at commit 37105ab against COL-030 (members and invitations), COL-131 (default role) and COL-174 (session expiry). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner gives a member access until a date, such as the end of a course.

### COL-790 Setting an end date

- **Parent / sub-features:** parent COL-030, children COL-790.1 to COL-790.2
- **What it does:** An owner sets an access end date on a member or invitation.
- **Rules and edge cases:**
  1. The date must be in the future and within 2 years (proposal).
  2. Only owners can set or change it.
  3. The date is stored in UTC and shown in the viewer's zone (COL-540).
  4. A member can see their own end date.
  5. Owners cannot set an end date on themselves.
  6. A test asserts the bounds and the self refusal.
- **Data:** an `ends_at` field on memberships; new migration, number assigned at implementation.
- **API and events:** `PUT /api/members/:id/ends-at`; event `member.end_set`.
- **UI:** a date field in the member row.
- **Repo placement:** `packages/core/src/members/ends-at.ts` (new).
- **Dependencies:** COL-030
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] Owners only.
  - [ ] Member sees own date.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No membership end date exists; COL-174 covers session expiry only.
- **Arabic and RTL:** Dates follow the calendar setting.

### COL-791 Warning before the end

- **Parent / sub-features:** parent COL-790, children COL-791.1 to COL-791.2
- **What it does:** States notices.
- **Rules and edge cases:**
  1. The member is told 7 days and 1 day before the end (proposal).
  2. Owners get one digest line 7 days before listing members ending (COL-097).
  3. Mute and focus hold member notices (COL-099, COL-621).
  4. An extension cancels pending notices.
  5. No notice carries workspace content.
  6. A test asserts that an extension cancels notices.
- **Data:** none.
- **API and events:** notification path.
- **UI:** a banner for the member.
- **Repo placement:** `packages/core/src/members/end-warning.ts` (new).
- **Dependencies:** COL-790, COL-097
- **Acceptance:**
  - [ ] Two warnings.
  - [ ] Extension cancels.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No end warning exists.
- **Arabic and RTL:** Dates use the calendar setting.

### COL-792 At the end

- **Parent / sub-features:** parent COL-790, children COL-792.1 to COL-792.2
- **What it does:** States what changes when the date passes.
- **Rules and edge cases:**
  1. The member becomes a removed member for access, at the moment of the date in UTC.
  2. Their authored content stays with the workspace (HIS-432).
  3. Their private study state stays with them.
  4. Live sessions end for them within 60 seconds (proposal).
  5. Offline devices lose access on next sync.
  6. A test asserts content stays and sessions end.
- **Data:** none.
- **API and events:** event `member.ended`.
- **UI:** a no-access page.
- **Repo placement:** `packages/core/src/members/end-apply.ts` (new).
- **Dependencies:** COL-790, HIS-432
- **Acceptance:**
  - [ ] Access ends on time.
  - [ ] Content stays.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No end handling exists.
- **Arabic and RTL:** The page is Arabic-ready.

### COL-793 Extending and ending early

- **Parent / sub-features:** parent COL-790, children COL-793.1 to COL-793.2
- **What it does:** States owner actions.
- **Rules and edge cases:**
  1. An owner can extend, remove the date, or end now.
  2. Ending now is the same as removal (COL-214).
  3. Extending after the end date reinstates the member with their old role if done within 30 days (proposal).
  4. After 30 days a new invitation is needed.
  5. Each action is recorded (HIS-152).
  6. A test asserts the 30-day reinstate window.
- **Data:** none.
- **API and events:** none.
- **UI:** extend and end actions.
- **Repo placement:** `packages/core/src/members/end-actions.ts` (new).
- **Dependencies:** COL-790, COL-214, HIS-152
- **Acceptance:**
  - [ ] Three actions.
  - [ ] 30-day window.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No extension exists.
- **Arabic and RTL:** None.

### COL-794 Bulk end dates

- **Parent / sub-features:** parent COL-790, children COL-794.1 to COL-794.2
- **What it does:** Sets one date for many members.
- **Rules and edge cases:**
  1. An owner can select up to 200 members (proposal) and set one date.
  2. The preview lists who changes and who is skipped, such as owners.
  3. Skipped members are never changed.
  4. The action runs as one job and is undoable within 1 hour (proposal).
  5. A summary notice goes to the owner.
  6. A test asserts the skip of owners.
- **Data:** a job row.
- **API and events:** `POST /api/members/ends-at/bulk`.
- **UI:** a bulk action with preview.
- **Repo placement:** `packages/core/src/members/end-bulk.ts` (new).
- **Dependencies:** COL-790, HIS-011
- **Acceptance:**
  - [ ] Cap is 200.
  - [ ] Owners skipped.
  - [ ] Undo in 1 hour.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No bulk date exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-795 Groups and invitations with end dates

- **Parent / sub-features:** parent COL-790, children COL-795.1 to COL-795.2
- **What it does:** States scope.
- **Rules and edge cases:**
  1. An invitation can carry an end date that starts when it is accepted.
  2. A group can carry an end date for all its members' membership through it.
  3. A member in two groups keeps access until the latest end date.
  4. A member with no end date from any source has no end.
  5. Group end dates show in the group page (COL-580).
  6. A test asserts the latest-date rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a date in invitation and group forms.
- **Repo placement:** `packages/core/src/members/end-sources.ts` (new).
- **Dependencies:** COL-790, COL-580
- **Acceptance:**
  - [ ] Latest wins.
  - [ ] Invitations carry dates.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No scoped end date exists.
- **Arabic and RTL:** Dates follow the calendar setting.
