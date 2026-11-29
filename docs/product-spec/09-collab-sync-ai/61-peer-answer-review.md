# 09.61 Peer review of written answers

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes) and COL-036 (review requests). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members can ask a peer to read a written answer. These entries state who sees what.

### COL-640 Asking for a review

- **Parent / sub-features:** parent COL-036, children COL-640.1 to COL-640.2
- **What it does:** A member sends a written answer to one or more peers.
- **Rules and edge cases:**
  1. The answer is at most 5,000 characters (proposal).
  2. A request names 1 to 5 peers from the workspace (proposal).
  3. Peers get the answer and the question text only, not study state.
  4. A request can be withdrawn before the first reply.
  5. A member has at most 10 open requests (proposal).
  6. A test asserts the length and peer caps.
- **Data:** request rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/reviews`; event `review.requested`.
- **UI:** an ask action on a note.
- **Repo placement:** `packages/core/src/peer-review/request.ts` (new).
- **Dependencies:** COL-036
- **Acceptance:**
  - [ ] C
  - [ ] a
  - [ ] p
  - [ ] s
  - [ ]
  - [ ] h
  - [ ] o
  - [ ] l
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] p
  - [ ] e
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] e
  - [ ] e
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ]
  - [ ] t
  - [ ] h
  - [ ] e
  - [ ]
  - [ ] a
  - [ ] n
  - [ ] s
  - [ ] w
  - [ ] e
  - [ ] r
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No peer review exists.
- **Arabic and RTL:** The answer keeps its own direction.

### COL-641 Giving feedback

- **Parent / sub-features:** parent COL-640, children COL-641.1 to COL-641.2
- **What it does:** A peer replies with notes on the answer.
- **Rules and edge cases:**
  1. Feedback is plain text of at most 2,000 characters (proposal).
  2. A peer can reply once per request and edit for 15 minutes (proposal).
  3. Feedback goes to the requester only.
  4. A peer can decline without a reason.
  5. A decline is not shown as declined, only as no reply yet.
  6. A test asserts the one-reply rule.
- **Data:** feedback rows.
- **API and events:** `POST /api/reviews/:id/feedback`.
- **UI:** a reply box.
- **Repo placement:** `packages/core/src/peer-review/feedback.ts` (new).
- **Dependencies:** COL-640
- **Acceptance:**
  - [ ] O
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] p
  - [ ] l
  - [ ] y
  - [ ] ;
  - [ ]
  - [ ] p
  - [ ] r
  - [ ] i
  - [ ] v
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ]
  - [ ] t
  - [ ] o
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] q
  - [ ] u
  - [ ] e
  - [ ] s
  - [ ] t
  - [ ] e
  - [ ] r
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No feedback exists.
- **Arabic and RTL:** Each side keeps its direction.

### COL-642 Anonymous mode

- **Parent / sub-features:** parent COL-640, children COL-642.1 to COL-642.2
- **What it does:** A requester can ask for reviewers to be unnamed.
- **Rules and edge cases:**
  1. Anonymous reviews hide the reviewer name from the requester.
  2. Owners can still resolve a name for a safety report (COL-250).
  3. Anonymous mode hides the requester name from peers as well when chosen.
  4. The mode cannot change after the first reply.
  5. Leaving the workspace keeps the review but shows no name.
  6. A test asserts the lock after first reply.
- **Data:** an `anonymous` flag.
- **API and events:** none.
- **UI:** an anonymous toggle.
- **Repo placement:** `packages/core/src/peer-review/anonymous.ts` (new).
- **Dependencies:** COL-640, COL-250
- **Acceptance:**
  - [ ] N
  - [ ] a
  - [ ] m
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] h
  - [ ] i
  - [ ] d
  - [ ] d
  - [ ] e
  - [ ] n
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] w
  - [ ] n
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] s
  - [ ] a
  - [ ] f
  - [ ] e
  - [ ] t
  - [ ] y
  - [ ]
  - [ ] p
  - [ ] a
  - [ ] t
  - [ ] h
  - [ ]
  - [ ] k
  - [ ] e
  - [ ] p
  - [ ] t
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No anonymous mode exists.
- **Arabic and RTL:** None.

### COL-643 Reviews and notifications

- **Parent / sub-features:** parent COL-640, children COL-643.1 to COL-643.2
- **What it does:** States how peers are nudged.
- **Rules and edge cases:**
  1. A request notifies each peer once.
  2. One reminder follows after 3 days with no reply (proposal).
  3. Focus and mute hold notices (COL-621, COL-099).
  4. A reply notifies the requester once.
  5. No notice shows the answer text in the lock screen preview.
  6. A test asserts the preview rule.
- **Data:** none.
- **API and events:** notification path.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-review/notify.ts` (new).
- **Dependencies:** COL-640, COL-621
- **Acceptance:**
  - [ ] O
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ] i
  - [ ] c
  - [ ] e
  - [ ] ,
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] m
  - [ ] i
  - [ ] n
  - [ ] d
  - [ ] e
  - [ ] r
  - [ ] ;
  - [ ]
  - [ ] p
  - [ ] r
  - [ ] e
  - [ ] v
  - [ ] i
  - [ ] e
  - [ ] w
  - [ ] s
  - [ ]
  - [ ] h
  - [ ] i
  - [ ] d
  - [ ] e
  - [ ]
  - [ ] t
  - [ ] e
  - [ ] x
  - [ ] t
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No notification class exists.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-644 Closing a review

- **Parent / sub-features:** parent COL-640, children COL-644.1 to COL-644.2
- **What it does:** States how a request ends.
- **Rules and edge cases:**
  1. A request closes when all peers replied or after 14 days (proposal).
  2. Closed requests are read-only.
  3. The requester can mark feedback as helpful, seen only by that peer.
  4. A closed review stays with the note for the requester.
  5. Deleting the note deletes the review for everyone.
  6. A test asserts the 14-day close.
- **Data:** none.
- **API and events:** event `review.closed`.
- **UI:** a closed state.
- **Repo placement:** `packages/core/src/peer-review/close.ts` (new).
- **Dependencies:** COL-640
- **Acceptance:**
  - [ ] C
  - [ ] l
  - [ ] o
  - [ ] s
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] b
  - [ ] y
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] p
  - [ ] l
  - [ ] i
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] o
  - [ ] r
  - [ ]
  - [ ] t
  - [ ] i
  - [ ] m
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No closing exists.
- **Arabic and RTL:** None.

### COL-645 Safety limits

- **Parent / sub-features:** parent COL-640, children COL-645.1 to COL-645.2
- **What it does:** States abuse limits.
- **Rules and edge cases:**
  1. A member cannot send reviews to someone who blocked them.
  2. A peer can report feedback through moderation (COL-250).
  3. Repeated declines by a peer stop new requests from that requester for 7 days (proposal).
  4. Reviews never leave the workspace.
  5. Content safety filtering applies (`filterContentSafety`).
  6. A test asserts the block rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a report action on feedback.
- **Repo placement:** `packages/core/src/peer-review/safety.ts` (new).
- **Dependencies:** COL-640, COL-250
- **Acceptance:**
  - [ ] B
  - [ ] l
  - [ ] o
  - [ ] c
  - [ ] k
  - [ ] s
  - [ ]
  - [ ] h
  - [ ] o
  - [ ] l
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] p
  - [ ] o
  - [ ] r
  - [ ] t
  - [ ] s
  - [ ]
  - [ ] w
  - [ ] o
  - [ ] r
  - [ ] k
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Safety filtering exists in `packages/core/src/online/index.ts` for online content only.
- **Arabic and RTL:** None.
