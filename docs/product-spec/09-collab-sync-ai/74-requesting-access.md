# 09.74 Requesting access to a deck or page

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` and COL-030 to COL-032 (members, invitations, guests). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A person who opens a link they cannot read can ask the owner for access.

### COL-770 The request

- **Parent / sub-features:** parent COL-030, children COL-770.1 to COL-770.2
- **What it does:** A signed-in person asks for access to a deck or page they cannot open.
- **Rules and edge cases:**
  1. The ask is available only when the link points to something in a workspace that allows requests.
  2. A request holds the target, the requester and an optional note of at most 300 characters (proposal).
  3. A person has at most 1 open request per target.
  4. A person has at most 10 open requests overall (proposal).
  5. The page never reveals the title or content to the requester before access.
  6. A test asserts that no title is revealed.
- **Data:** request rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/access-requests`; event `access.requested`.
- **UI:** a request screen with a note field.
- **Repo placement:** `packages/core/src/access/request.ts` (new).
- **Dependencies:** COL-030, COL-032
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] No title leaks.
  - [ ] One per target.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No access request exists.
- **Arabic and RTL:** The note keeps its own direction.

### COL-771 Who receives it

- **Parent / sub-features:** parent COL-770, children COL-771.1 to COL-771.2
- **What it does:** States routing.
- **Rules and edge cases:**
  1. Owners of the target are notified; with several owners all are.
  2. Editors are not notified unless the owner delegates (COL-420).
  3. A request goes into the digest, not an instant push (COL-097).
  4. A workspace that disallows requests shows a no-access page without an ask.
  5. An owner who left is skipped and the next owner is used.
  6. A test asserts the owner-only default.
- **Data:** none.
- **API and events:** notification path.
- **UI:** none.
- **Repo placement:** `packages/core/src/access/route.ts` (new).
- **Dependencies:** COL-770, COL-097, COL-420
- **Acceptance:**
  - [ ] Owners only by default.
  - [ ] Digest delivery.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No routing exists.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-772 Deciding

- **Parent / sub-features:** parent COL-770, children COL-772.1 to COL-772.2
- **What it does:** States the owner's actions.
- **Rules and edge cases:**
  1. An owner can approve as reader, commenter or editor, decline, or ignore.
  2. Approval creates a membership with the chosen role and records who approved.
  3. Decline sends one neutral notice with no reason.
  4. Ignoring leaves the request open for 30 days, then it expires (proposal).
  5. A decided request cannot be decided again.
  6. A test asserts the role choice and the single decision.
- **Data:** none.
- **API and events:** `POST /api/access-requests/:id/decide`; events `access.approved`, `access.declined`.
- **UI:** approve, decline buttons.
- **Repo placement:** `packages/core/src/access/decide.ts` (new).
- **Dependencies:** COL-770, COL-131
- **Acceptance:**
  - [ ] Three roles.
  - [ ] Single decision.
  - [ ] Expiry in 30 days.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No decision flow exists.
- **Arabic and RTL:** None.

### COL-773 Abuse limits

- **Parent / sub-features:** parent COL-770, children COL-773.1 to COL-773.2
- **What it does:** States limits against spam.
- **Rules and edge cases:**
  1. A requester declined twice for one target cannot ask again for 30 days (proposal).
  2. An owner can block a requester from one workspace.
  3. A block is silent and the ask screen shows a generic message.
  4. A requester can send at most 20 requests per day (proposal).
  5. Blocks appear in the settings record (HIS-220).
  6. A test asserts the re-ask limit.
- **Data:** block rows.
- **API and events:** none.
- **UI:** a block action.
- **Repo placement:** `packages/core/src/access/limits.ts` (new).
- **Dependencies:** COL-770, HIS-220
- **Acceptance:**
  - [ ] Re-ask is limited.
  - [ ] Blocks are silent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** None.

### COL-774 After approval

- **Parent / sub-features:** parent COL-770, children COL-774.1 to COL-774.2
- **What it does:** States what the new member sees.
- **Rules and edge cases:**
  1. The link opens the target directly.
  2. The member sees only what the role allows; earlier history is shown by the workspace's history rule (HIS-146).
  3. The member is added to no groups.
  4. The requester gets one notice.
  5. Offline devices pick up access on next sync.
  6. A test asserts no group membership.
- **Data:** none.
- **API and events:** none.
- **UI:** a welcome line.
- **Repo placement:** `packages/core/src/access/after-approval.ts` (new).
- **Dependencies:** COL-770, HIS-146
- **Acceptance:**
  - [ ] Opens target.
  - [ ] No groups.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No post-approval rule exists.
- **Arabic and RTL:** The line is Arabic-ready.

### COL-775 Requests across workspaces

- **Parent / sub-features:** parent COL-770, children COL-775.1 to COL-775.2
- **What it does:** States boundaries.
- **Rules and edge cases:**
  1. A request only grants access to the one target, not the workspace.
  2. A request for a workspace itself uses the invite path (COL-150).
  3. Guest requests are refused; guests are invited by an owner (COL-032).
  4. Requests for an archived target are refused with a clear message.
  5. Deleted targets show a not found page.
  6. A test asserts that approval grants only the one target.
- **Data:** none.
- **API and events:** none.
- **UI:** error pages.
- **Repo placement:** `packages/core/src/access/scope.ts` (new).
- **Dependencies:** COL-770, COL-150
- **Acceptance:**
  - [ ] Target only.
  - [ ] Archived and deleted states handled.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No request scope rule exists.
- **Arabic and RTL:** Messages are Arabic-ready.
