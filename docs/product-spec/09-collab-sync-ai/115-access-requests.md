# 09.115 Access requests

Repo facts checked at commit 37105ab against COL-031. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A request reveals nothing about page content.

### COL-1180 Request access

- **Parent / sub-features:** parent COL-031, children COL-1180.1 to COL-1180.2
- **What it does:** A person without access asks the owner for it.
- **Rules and edge cases:**
  1. A visitor with a valid link but no role sees a request button.
  2. A request holds the requester id and an optional note of up to 200 characters.
  3. A person can have one open request per page.
  4. The owner gets one notice per request.
  5. Requests expire after 14 days (proposal).
  6. A test asserts one open request per page.
- **Data:** request rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/pages/:id/access-requests`.
- **UI:** a request button.
- **Repo placement:** `packages/core/src/access/request.ts` (new)
- **Dependencies:** COL-031
- **Acceptance:**
  - [ ] One open request.
  - [ ] Expiry works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No access request exists.
- **Arabic and RTL:** The note takes its own direction.

### COL-1181 Approve or decline

- **Parent / sub-features:** parent COL-1180, children COL-1181.1 to COL-1181.2
- **What it does:** Lets an owner answer.
- **Rules and edge cases:**
  1. An owner approves with a role and optional end time.
  2. A decline needs no reason.
  3. The requester gets a neutral notice either way.
  4. Approval uses COL-1170 if an end time is set.
  5. A declined person can ask again after 7 days (proposal).
  6. A test asserts the 7 day wait.
- **Data:** none.
- **API and events:** `POST /api/access-requests/:id/answer`.
- **UI:** approve and decline actions.
- **Repo placement:** `packages/core/src/access/answer.ts` (new)
- **Dependencies:** COL-1180, COL-1170
- **Acceptance:**
  - [ ] Roles applied.
  - [ ] Wait enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No answer flow exists.
- **Arabic and RTL:** Notice text is translated.

### COL-1182 Request privacy

- **Parent / sub-features:** parent COL-1180, children COL-1182.1 to COL-1182.2
- **What it does:** States what a requester learns.
- **Rules and edge cases:**
  1. A requester without access sees only the page owner's display name, not the title.
  2. The owner list is limited to 3 names.
  3. A page set to hide existence shows a generic message.
  4. Requests never reveal page content.
  5. A request for a missing page looks the same as for a hidden one.
  6. A test asserts that missing and hidden pages look the same.
- **Data:** none.
- **API and events:** none.
- **UI:** a generic message.
- **Repo placement:** `packages/core/src/access/request-privacy.ts` (new)
- **Dependencies:** COL-1180
- **Acceptance:**
  - [ ] No title leak.
  - [ ] Same response.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No request privacy exists.
- **Arabic and RTL:** Message text is translated.

### COL-1183 Request rate

- **Parent / sub-features:** parent COL-1180, children COL-1183.1 to COL-1183.2
- **What it does:** Stops spam.
- **Rules and edge cases:**
  1. A person can send at most 10 requests per day (proposal).
  2. A page owner can block a requester.
  3. A block hides the button for that person.
  4. Blocks are listed and can be lifted.
  5. Over the limit shows a retry time.
  6. A test asserts the 10 per day cap.
- **Data:** block rows; new migration, number assigned at implementation.
- **API and events:** error code `request_rate_limited`.
- **UI:** a retry note.
- **Repo placement:** `packages/core/src/access/request-rate.ts` (new)
- **Dependencies:** COL-1180
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Block works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No request rate exists.
- **Arabic and RTL:** Note text is translated.

### COL-1184 Delegated approval

- **Parent / sub-features:** parent COL-1180, children COL-1184.1 to COL-1184.2
- **What it does:** Lets others approve for a busy owner.
- **Rules and edge cases:**
  1. An owner can name up to 3 approvers (proposal).
  2. Approvers can grant at most the role they hold.
  3. Approver actions are logged with their name.
  4. An owner can remove an approver at any time.
  5. A request goes to approvers and owners together.
  6. A test asserts that approvers cannot grant above their role.
- **Data:** approver rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/pages/:id/approvers`.
- **UI:** an approvers list.
- **Repo placement:** `packages/core/src/access/approvers.ts` (new)
- **Dependencies:** COL-1180, COL-031
- **Acceptance:**
  - [ ] Cap on role.
  - [ ] Logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No approvers exist.
- **Arabic and RTL:** Names keep their direction.

### COL-1185 Request and young mode

- **Parent / sub-features:** parent COL-1180, children COL-1185.1 to COL-1185.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members request only through a teacher.
  2. The note field is hidden for young members.
  3. A teacher answers on behalf of the class.
  4. Requests from young members never reach outside the class group.
  5. Answers are logged.
  6. A test asserts that the note is hidden.
- **Data:** none.
- **API and events:** none.
- **UI:** a teacher flow.
- **Repo placement:** `packages/core/src/access/request-young.ts` (new)
- **Dependencies:** COL-1180
- **Acceptance:**
  - [ ] Routed to teacher.
  - [ ] No note.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young request rule exists.
- **Arabic and RTL:** Text is translated.
