# 11.111 A shared queue of requests

A queue takes requests from many people and is worked by a few. These entries say who sees what in it.

### PRM-1138 A requester sees only their own requests

- **Parent / sub-features:** children PRM-1139, PRM-1140, PRM-1141, PRM-1145
- **What it does:** Anyone allowed to submit sees their own requests and replies and no one else's.
- **Rules and edge cases:**
  - 1. Submit is a right on the queue and is separate from read.
  - 2. A requester reads their request and the replies marked public.
  - 3. A requester never reads internal notes.
  - 4. A test asserts that two requesters cannot list each other's requests.
  - 5. A request id is random and not a counter, so ids cannot be guessed.
  - 6. A requester removed from the workspace keeps no access to the queue.
  - 7. The limits say that a requester can forward their own copy.
- **Data:** a request row with requester, state, and public flag per reply.
- **API and events:** request submitted event.
- **UI:** The requester view.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1139, PRM-1140, PRM-1141, PRM-1145
- **Acceptance:**
  - [ ] Submit is its own right.
  - [ ] Requesters read public replies only.
  - [ ] Internal notes are hidden.
  - [ ] The two requester test exists.
  - [ ] Ids are random.
  - [ ] Removal ends access.
  - [ ] The forward limit is stated.
- **Test plan:** a list test, an id test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no queue module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1139 Internal notes

- **Parent / sub-features:** parent PRM-1138
- **What it does:** Workers can write notes that the requester never sees, and the editor makes the difference clear.
- **Rules and edge cases:**
  - 1. Each reply has a visibility of public or internal, and internal is the default for workers.
  - 2. The editor shows a different colour and a text label for internal.
  - 3. A test asserts that an internal note never appears in a requester payload.
  - 4. Changing a note from internal to public asks for confirmation.
  - 5. Changing it back hides it again but cannot recall what was read.
  - 6. The limits say that a public note is read by the requester at once.
- **Data:** the visibility on the reply.
- **API and events:** note visibility changed event.
- **UI:** The editor label.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138
- **Acceptance:**
  - [ ] Visibility has two values.
  - [ ] Internal is the default.
  - [ ] The payload test exists.
  - [ ] Going public asks.
  - [ ] Going back hides.
  - [ ] The recall limit is stated.
- **Test plan:** a payload test, a flip test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The labels are Arabic.

### PRM-1140 Assigning work

- **Parent / sub-features:** parent PRM-1138
- **What it does:** A worker can assign a request to another worker, and the assignee gains read on that request only.
- **Rules and edge cases:**
  - 1. Assignment grants read and reply on that request and not on the queue.
  - 2. Assignment to a person outside the workers needs the approval step (PRM-1030).
  - 3. A test asserts that an assignee cannot list other requests.
  - 4. Unassigning removes the grant at once.
  - 5. The requester is not told who is assigned unless the queue says so.
  - 6. The limits say that a worker can describe the request to others.
- **Data:** an assignment row.
- **API and events:** request assigned event.
- **UI:** The assign menu.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138, PRM-1030
- **Acceptance:**
  - [ ] Assignment grants one request.
  - [ ] Outsiders need approval.
  - [ ] The list test exists.
  - [ ] Unassign is immediate.
  - [ ] The requester is not told by default.
  - [ ] The describe limit is stated.
- **Test plan:** a grant test, an unassign test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1141 Merging duplicate requests

- **Parent / sub-features:** parent PRM-1138
- **What it does:** Two requests can be merged, and each requester still sees only their own thread.
- **Rules and edge cases:**
  - 1. A merge keeps both requesters' threads apart for the requesters.
  - 2. Workers see one combined thread with both marks.
  - 3. A test asserts that a merge does not show requester A's text to requester B.
  - 4. Replies to the merged request can go to one or both requesters, chosen by the worker.
  - 5. A merge can be undone for 24 hours, our number.
  - 6. The limits say that a worker can paste text across by hand.
- **Data:** a merge link between requests.
- **API and events:** requests merged event.
- **UI:** The merge dialog.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138
- **Acceptance:**
  - [ ] Threads stay apart.
  - [ ] Workers see one thread.
  - [ ] The leak test exists.
  - [ ] Reply targets are chosen.
  - [ ] Undo lasts 24 hours.
  - [ ] The paste limit is stated.
- **Test plan:** a leak test, an undo test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1142 Attachments in a request

- **Parent / sub-features:** parent PRM-1138
- **What it does:** Attachments follow the visibility of the message that carries them.
- **Rules and edge cases:**
  - 1. An attachment on an internal note is internal.
  - 2. An attachment on a public reply is readable by the requester only through a link tied to the request.
  - 3. A test asserts that the link fails for another requester.
  - 4. An attachment waits for the scan result (see the held file entries).
  - 5. A link expires 7 days after issue, our number, and is reissued on request.
  - 6. The limits say that a downloaded file is outside the queue.
- **Data:** the file link tied to the request.
- **API and events:** attachment opened event.
- **UI:** The file chip.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138
- **Acceptance:**
  - [ ] Files follow visibility.
  - [ ] Links are tied to the request.
  - [ ] The other requester test exists.
  - [ ] Scans come first.
  - [ ] Links expire at 7 days.
  - [ ] The download limit is stated.
- **Test plan:** a link test, an expiry test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1143 Closing and reopening

- **Parent / sub-features:** parent PRM-1138
- **What it does:** A closed request stays readable by its requester, and reopening needs a worker.
- **Rules and edge cases:**
  - 1. A closed request keeps the requester's read right for 365 days, our number, and then ends.
  - 2. A requester can ask to reopen by replying.
  - 3. A test asserts that a reply to a closed request creates a reopen ask and not a state change.
  - 4. A worker confirms the reopen.
  - 5. Closing sends the requester a note only if the queue is set to.
  - 6. The limits say that closed means no work and not no access.
- **Data:** the closed time.
- **API and events:** request closed event.
- **UI:** The state chip.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138
- **Acceptance:**
  - [ ] Closed requests stay readable.
  - [ ] The period is 365 days.
  - [ ] The reopen test exists.
  - [ ] A worker confirms.
  - [ ] The note is optional.
  - [ ] The access limit is stated.
- **Test plan:** a time test, a reopen test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1144 Reports over the queue

- **Parent / sub-features:** parent PRM-1138
- **What it does:** A report counts requests and times and holds no text of any request.
- **Rules and edge cases:**
  - 1. A report shows counts by state and by week and the time to first reply.
  - 2. A group smaller than five requests in a report shows a range instead of a number, our number.
  - 3. A test asserts that no title or text appears in a report.
  - 4. A report by assignee is read only by people with the audit grant (PRM-1130).
  - 5. The report is exported only by workers.
  - 6. The limits say that a small queue can reveal a person by timing.
- **Data:** counts only.
- **API and events:** report viewed event.
- **UI:** The report page.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138, PRM-1130
- **Acceptance:**
  - [ ] Reports hold counts.
  - [ ] Small groups show a range.
  - [ ] The text test exists.
  - [ ] Assignee reports need the audit grant.
  - [ ] Export is for workers.
  - [ ] The timing limit is stated.
- **Test plan:** a count test, a range test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1145 What this cannot promise

- **Parent / sub-features:** parent PRM-1138
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A queue cannot stop a requester sharing their own thread.
  - 2. A queue cannot recall a public note once read.
  - 3. A queue cannot hide that a request exists from its requester.
  - 4. A queue cannot keep a worker from describing a case.
  - 5. A queue cannot make a small report anonymous.
  - 6. A queue cannot control a downloaded file.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/requests.ts` (new).
- **Dependencies:** PRM-1138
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
