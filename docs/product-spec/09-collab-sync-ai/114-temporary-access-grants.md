# 09.114 Temporary access grants

**Status:** reachable - `packages/core/src/access/expiry-notice.ts` exists and the import graph reaches it; `packages/core/tests/expiry-notice-null.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against COL-031 and COL-032. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server clock decides when a grant ends.

### COL-1170 Temporary access grant

- **Parent / sub-features:** parent COL-031, children COL-1170.1 to COL-1170.2
- **What it does:** Gives a member access to a page that ends on its own.
- **Rules and edge cases:**
  1. A grant has a role from the matrix in COL-031 and an end time.
  2. The longest grant is 90 days (proposal).
  3. The shortest is 15 minutes (proposal).
  4. At the end time access drops without a prompt.
  5. The server checks the end time on every request.
  6. A test asserts that an expired grant is refused by the server.
- **Data:** grant rows with end time; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/grants`.
- **UI:** an expiry picker.
- **Repo placement:** `packages/core/src/access/temporary.ts` (new)
- **Dependencies:** COL-031
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Server checks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No temporary grant exists; COL-032 covers guests without expiry.
- **Arabic and RTL:** Times use the locale calendar.

### COL-1171 Expiry notice

- **Parent / sub-features:** parent COL-1170, children COL-1171.1 to COL-1171.2
- **What it does:** Tells the member before access ends.
- **Rules and edge cases:**
  1. A notice is sent 24 hours and 1 hour before the end for grants over 24 hours.
  2. Shorter grants get one notice at 10 minutes before the end.
  3. The notice says who can extend.
  4. A member with an open page sees a banner.
  5. No notice is sent after expiry.
  6. A test asserts that no notice follows expiry.
- **Data:** none.
- **API and events:** none.
- **UI:** a banner.
- **Repo placement:** `packages/core/src/access/expiry-notice.ts` (new)
- **Dependencies:** COL-1170
- **Acceptance:**
  - [ ] Notices sent.
  - [ ] None after.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No expiry notice exists.
- **Arabic and RTL:** Banner text is translated.

### COL-1172 Extend or end early

- **Parent / sub-features:** parent COL-1170, children COL-1172.1 to COL-1172.2
- **What it does:** Changes a grant.
- **Rules and edge cases:**
  1. An owner can extend a grant up to the 90 day limit from now.
  2. An owner can end it at once.
  3. Ending drops live connections within 5 seconds.
  4. An extension is logged with old and new end.
  5. A member cannot extend their own grant.
  6. A test asserts that live connections drop.
- **Data:** none.
- **API and events:** `PATCH /api/grants/:id`.
- **UI:** extend and end actions.
- **Repo placement:** `packages/core/src/access/extend.ts` (new)
- **Dependencies:** COL-1170
- **Acceptance:**
  - [ ] Drop within 5 seconds.
  - [ ] Self extend refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No extension exists.
- **Arabic and RTL:** None.

### COL-1173 Grant and edits made

- **Parent / sub-features:** parent COL-1170, children COL-1173.1 to COL-1173.2
- **What it does:** States what stays after a grant ends.
- **Rules and edge cases:**
  1. Edits made during the grant stay in the page.
  2. The member's comments stay with their name.
  3. Private notes of the member stay private to them and are hidden from them after expiry.
  4. Highlights of the member are hidden after expiry.
  5. If the member is granted again, hidden items return.
  6. A test asserts that hidden items return.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/access/grant-content.ts` (new)
- **Dependencies:** COL-1170, COL-970
- **Acceptance:**
  - [ ] Edits kept.
  - [ ] Items return.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### COL-1174 Grant sync and clock

- **Parent / sub-features:** parent COL-1170, children COL-1174.1 to COL-1174.2
- **What it does:** Keeps expiry honest across devices.
- **Rules and edge cases:**
  1. The end time is stored in UTC.
  2. The server clock decides, not the device clock.
  3. A device offline past the end time loses access to server data on reconnect.
  4. Local copies are removed on the next sync after expiry.
  5. Local removal keeps unsent edits flagged as rejected.
  6. A test asserts that the server clock decides.
- **Data:** none.
- **API and events:** error code `grant_expired`.
- **UI:** a rejected note.
- **Repo placement:** `packages/core/src/access/grant-sync.ts` (new)
- **Dependencies:** COL-1170
- **Acceptance:**
  - [ ] Server clock used.
  - [ ] Edits flagged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No grant sync exists.
- **Arabic and RTL:** Note text is translated.

### COL-1175 Grant limits and young mode

- **Parent / sub-features:** parent COL-1170, children COL-1175.1 to COL-1175.2
- **What it does:** Bounds grants.
- **Rules and edge cases:**
  1. A page has at most 50 active grants (proposal).
  2. A member has at most 100 grants across a workspace (proposal).
  3. Young members get grants only from a teacher.
  4. Young members' grants have a role of comment at most.
  5. Granting is logged with actor.
  6. A test asserts the comment cap for young members.
- **Data:** none.
- **API and events:** error code `grant_limit`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/access/grant-limits.ts` (new)
- **Dependencies:** COL-1170
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Young cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No grant limits exist.
- **Arabic and RTL:** Error text is translated.
