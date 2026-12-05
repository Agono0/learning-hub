# 09.48 What an external reader can request

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (shareChannel tables, member rows), `packages/core/src/share-channels/engine.ts` (per-item content cap, version cap), COL-220 to COL-225 (link that opens one page, inviting a non-member, what an external reader never sees, stopping a share, an external recipient's activity, channel versus page share), COL-032 (guest access), COL-034 (invite link security). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An external reader opens a link and wants something: a copy, an account, a question answered, a change made. Each request has a different answer and nothing states them. These entries state what an external reader can ask for and what happens.

### COL-510 Asking for an account

- **Parent / sub-features:** parent COL-221, children COL-510.1 to COL-510.3
- **What it does:** States what happens when an external reader wants an account from inside a shared link.
- **Rules and edge cases:**
  1. The link page offers account creation and the new account joins as a member of the workspace that shared the link only when an owner approves.
  2. Without approval the account exists and can read only what the link allows (COL-032).
  3. The request states the workspace name and the role that would be granted.
  4. An owner's refusal is stated to the requester without a reason field.
  5. A request from a reader whose link expired is refused and no account is created.
  6. A test asserts the approval gate and the expired-link refusal.
- **Data:** none.
- **API and events:** `POST /api/join-requests`; event `join.requested`.
- **UI:** a join request form on the link page and a requests list for owners.
- **Repo placement:** `packages/core/src/external/join.ts` (new).
- **Dependencies:** COL-221, COL-032, COL-030.
- **Acceptance:**
  - [ ] A new account reads only the link until approved.
  - [ ] The request names the workspace and role.
  - [ ] A refusal is stated without a reason.
  - [ ] An expired link cannot request.
- **Test plan:** unit tests per rule; an approval test; an expiry test.
- **Sources:** none external.
- **Baseline:** [~] Guest access exists; no join request path exists.
- **Arabic and RTL:** The request form is Arabic-ready; the workspace name keeps its own direction.

### COL-511 Asking for a copy

- **Parent / sub-features:** parent COL-510, children COL-511.1 to COL-511.2
- **What it does:** States what an external reader may copy or download and in what form.
- **Rules and edge cases:**
  1. An external reader may copy text and download attachments the link allows.
  2. A PDF or HTML copy of the page is offered only when the link's permission includes download (COL-222).
  3. A copy carries a line naming the workspace and the link, and the reader cannot remove it (COL-431).
  4. A page marked no-copy blocks both copy and download, and the link states that before opening.
  5. A deck shared externally downloads as images, not as an editable file, unless the owner allowed the editable form.
  6. A test asserts the no-copy block and the deck download form.
- **Data:** none.
- **API and events:** download handler; event `link.downloaded`.
- **UI:** copy and download actions on the link page.
- **Repo placement:** `packages/core/src/external/copy.ts` (new).
- **Dependencies:** COL-510, COL-222, COL-431.
- **Acceptance:**
  - [ ] Copy and download follow the link permission.
  - [ ] The attribution line cannot be removed.
  - [ ] No-copy blocks both.
  - [ ] A deck downloads as images by default.
- **Test plan:** unit tests per rule; a no-copy test; a deck test.
- **Sources:** none external.
- **Baseline:** [ ] No copy or download rules exist for external readers.
- **Arabic and RTL:** The attribution line is Arabic-ready.

### COL-512 Asking a question about the page

- **Parent / sub-features:** parent COL-510, children COL-512.1 to COL-512.2
- **What it does:** States whether an external reader can reach a member with a question.
- **Rules and edge cases:**
  1. The link page offers a question form that sends to the link's creator only.
  2. The message carries no attachment and is limited to 1,000 characters (proposal).
  3. The creator's reply goes to the address the reader typed and is not shown on the page.
  4. A reader's address is stored with the message and not shown to other readers.
  5. An owner can turn the form off per link.
  6. A test asserts the single recipient and the form-off state.
- **Data:** question rows with reader address; no new table.
- **API and events:** `POST /api/links/:id/question`; event `link.question`.
- **UI:** a question form on the link page.
- **Repo placement:** `packages/core/src/external/questions.ts` (new).
- **Dependencies:** COL-510, COL-224.
- **Acceptance:**
  - [ ] Questions reach the creator only.
  - [ ] The 1,000-character limit holds.
  - [ ] The reply goes to the reader's address.
  - [ ] The form can be turned off.
- **Test plan:** unit tests per rule; a form-off test.
- **Sources:** none external; the 1,000-character limit is our proposal.
- **Baseline:** [ ] External readers have no way to reach a member.
- **Arabic and RTL:** The form is Arabic-ready; the message keeps its own direction.

### COL-513 Asking for a change

- **Parent / sub-features:** parent COL-510, children COL-513.1 to COL-513.2
- **What it does:** States whether an external reader can suggest an edit and who sees it.
- **Rules and edge cases:**
  1. An external reader cannot edit the page, whatever the link permission.
  2. The reader may send a suggested correction as text through the question form (COL-512).
  3. A suggestion is shown to the creator as text, never applied automatically.
  4. A link with edit permission for members still refuses an external edit and states why.
  5. A suggestion is recorded with the link id so the creator can tell which share it came through.
  6. A test asserts the refusal and the link id on the suggestion.
- **Data:** none.
- **API and events:** none.
- **UI:** the refusal states that an account and membership are needed to edit.
- **Repo placement:** `packages/core/src/external/suggest.ts` (new).
- **Dependencies:** COL-510, COL-512, COL-031.
- **Acceptance:**
  - [ ] External editing is refused.
  - [ ] Suggestions are text only.
  - [ ] Nothing applies automatically.
  - [ ] Suggestions record their link.
- **Test plan:** unit tests per rule; a refusal test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for external edit attempts.
- **Arabic and RTL:** The refusal message is Arabic-ready.

### COL-514 Asking to be forgotten

- **Parent / sub-features:** parent COL-510, children COL-514.1 to COL-514.2
- **What it does:** States what an external reader can do about the record of their visit.
- **Rules and edge cases:**
  1. A reader who sent a question can ask the creator to delete it, and the creator deletes it.
  2. The reader's address is deleted with the question.
  3. A reader with no question has no record to delete, because open links store counts only (HIS-481).
  4. A deletion request that arrives after the question was deleted is answered as already deleted.
  5. The creator cannot refuse a deletion; they can keep a copy only as text they typed themselves.
  6. A test asserts the address deletion and the already-deleted answer.
- **Data:** none.
- **API and events:** `DELETE /api/links/:id/question/:qid`; event `link.question_deleted`.
- **UI:** a delete action on each question for the creator.
- **Repo placement:** `packages/core/src/external/forget.ts` (new).
- **Dependencies:** COL-510, COL-512, HIS-481.
- **Acceptance:**
  - [ ] The address is deleted with the question.
  - [ ] Open-link readers have no record.
  - [ ] An already-deleted question is answered as such.
  - [ ] Refusal is not offered.
- **Test plan:** unit tests per rule; a double-delete test.
- **Sources:** none external.
- **Baseline:** [ ] No deletion path exists for external questions.
- **Arabic and RTL:** The answer text is Arabic-ready.

### COL-515 Asking why access stopped

- **Parent / sub-features:** parent COL-510, children COL-515.1 to COL-515.2
- **What it does:** States what an external reader is told when a link stops working.
- **Rules and edge cases:**
  1. A revoked link states that sharing stopped, without naming who stopped it.
  2. An expired link states the expiry time.
  3. A link to a page moved to another workspace states that the page is unavailable, not where it went (COL-223).
  4. A reader who was a named recipient and was removed states that access ended.
  5. None of these messages reveal whether content exists behind the link.
  6. A test asserts the four messages and the no-disclosure rule.
- **Data:** none.
- **API and events:** link resolution; no new event.
- **UI:** four distinct states on the link page.
- **Repo placement:** `packages/core/src/external/stopped.ts` (new).
- **Dependencies:** COL-510, COL-223, COL-222.
- **Acceptance:**
  - [ ] Revocation is stated without an actor.
  - [ ] Expiry time is stated.
  - [ ] A moved page is unavailable without a location.
  - [ ] No message reveals content.
- **Test plan:** unit tests per state; a disclosure test.
- **Sources:** none external.
- **Baseline:** [ ] Link failure states are not distinguished.
- **Arabic and RTL:** All four messages are Arabic-ready.
