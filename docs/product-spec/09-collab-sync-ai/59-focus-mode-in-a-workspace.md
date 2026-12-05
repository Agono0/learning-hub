# 09.59 Focus mode in a workspace

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/core/tests/focus-session.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `apps/web/public/sw.js` (notifications) and COL-092, COL-099. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member can pause collaboration noise while they study.

### COL-620 Turning focus on

- **Parent / sub-features:** parent COL-099, children COL-620.1 to COL-620.2
- **What it does:** A member silences workspace notifications for a set time.
- **Rules and edge cases:**
  1. Durations are 25 minutes, 1 hour, 3 hours or until the end of the day.
  2. Focus is per member and per device account, not per workspace.
  3. Starting focus does not leave rooms or change presence.
  4. Focus can end early.
  5. Focus ends on its own at the time set.
  6. A test asserts the four durations.
- **Data:** a focus window row; new migration, number assigned at implementation.
- **API and events:** `POST /api/focus`; events `focus.started` and `focus.ended`.
- **UI:** a focus control in the header.
- **Repo placement:** `packages/core/src/focus/model.ts` (new).
- **Dependencies:** COL-099
- **Acceptance:**
  - [ ] F
  - [ ] o
  - [ ] u
  - [ ] r
  - [ ]
  - [ ] d
  - [ ] u
  - [ ] r
  - [ ] a
  - [ ] t
  - [ ] i
  - [ ] o
  - [ ] n
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] e
  - [ ] n
  - [ ] d
  - [ ] s
  - [ ]
  - [ ] o
  - [ ] n
  - [ ]
  - [ ] t
  - [ ] i
  - [ ] m
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] e
  - [ ] a
  - [ ] r
  - [ ] l
  - [ ] y
  - [ ]
  - [ ] e
  - [ ] n
  - [ ] d
  - [ ]
  - [ ] w
  - [ ] o
  - [ ] r
  - [ ] k
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the durations are our proposals.
- **Baseline:** [ ] No focus mode exists.
- **Arabic and RTL:** Durations are shown with Western digits.

### COL-621 What focus silences

- **Parent / sub-features:** parent COL-620, children COL-621.1 to COL-621.2
- **What it does:** States which notices stop.
- **Rules and edge cases:**
  1. Comments, announcements and digests are held, not dropped.
  2. Mentions are held unless the member allows them through.
  3. Security and account notices still arrive.
  4. Reminders the member set themselves still arrive.
  5. Held notices arrive as one summary when focus ends.
  6. A test asserts the held and allowed classes.
- **Data:** none.
- **API and events:** notification path.
- **UI:** a held count in the header.
- **Repo placement:** `packages/core/src/focus/silence.ts` (new).
- **Dependencies:** COL-620, COL-097
- **Acceptance:**
  - [ ] H
  - [ ] e
  - [ ] l
  - [ ] d
  - [ ]
  - [ ] c
  - [ ] l
  - [ ] a
  - [ ] s
  - [ ] s
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] l
  - [ ] i
  - [ ] s
  - [ ] t
  - [ ] e
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] s
  - [ ] e
  - [ ] c
  - [ ] u
  - [ ] r
  - [ ] i
  - [ ] t
  - [ ] y
  - [ ]
  - [ ] a
  - [ ] l
  - [ ] w
  - [ ] a
  - [ ] y
  - [ ] s
  - [ ]
  - [ ] p
  - [ ] a
  - [ ] s
  - [ ] s
  - [ ] e
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] s
  - [ ] u
  - [ ] m
  - [ ] m
  - [ ] a
  - [ ] r
  - [ ] y
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No holding exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### COL-622 Focus and presence

- **Parent / sub-features:** parent COL-620, children COL-622.1 to COL-622.2
- **What it does:** States what others see.
- **Rules and edge cases:**
  1. Others see a generic busy mark, not the word focus.
  2. The end time is never shown.
  3. Direct requests still arrive but wait in the summary.
  4. Owners cannot see who is in focus.
  5. A member can hide presence entirely instead.
  6. A test asserts the generic mark.
- **Data:** none.
- **API and events:** presence path.
- **UI:** a busy dot.
- **Repo placement:** `packages/core/src/focus/presence.ts` (new).
- **Dependencies:** COL-620, COL-004
- **Acceptance:**
  - [ ] G
  - [ ] e
  - [ ] n
  - [ ] e
  - [ ] r
  - [ ] i
  - [ ] c
  - [ ]
  - [ ] m
  - [ ] a
  - [ ] r
  - [ ] k
  - [ ] ;
  - [ ]
  - [ ] n
  - [ ] o
  - [ ]
  - [ ] e
  - [ ] n
  - [ ] d
  - [ ]
  - [ ] t
  - [ ] i
  - [ ] m
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] w
  - [ ] n
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] e
  - [ ] e
  - [ ]
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ] h
  - [ ] i
  - [ ] n
  - [ ] g
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No focus presence exists.
- **Arabic and RTL:** The dot is direction neutral.

### COL-623 Focus during a shared session

- **Parent / sub-features:** parent COL-620, children COL-623.1 to COL-623.2
- **What it does:** States how focus meets a group session.
- **Rules and edge cases:**
  1. Starting a group session never ends focus.
  2. Joining a session from an invite is allowed in focus.
  3. Session chat notices appear in the room only.
  4. Focus ends if the member leaves the session and chooses to end it.
  5. A scheduled session reminder arrives even in focus (COL-540).
  6. A test asserts the reminder pass-through.
- **Data:** none.
- **API and events:** none.
- **UI:** a prompt on leaving a session.
- **Repo placement:** `packages/core/src/focus/session.ts` (new).
- **Dependencies:** COL-620, COL-540
- **Acceptance:**
  - [ ] S
  - [ ] e
  - [ ] s
  - [ ] s
  - [ ] i
  - [ ] o
  - [ ] n
  - [ ] s
  - [ ]
  - [ ] a
  - [ ] l
  - [ ] l
  - [ ] o
  - [ ] w
  - [ ] e
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] m
  - [ ] i
  - [ ] n
  - [ ] d
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] p
  - [ ] a
  - [ ] s
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### COL-624 Focus across devices

- **Parent / sub-features:** parent COL-620, children COL-624.1 to COL-624.2
- **What it does:** States sync of the focus window.
- **Rules and edge cases:**
  1. Focus applies to every device of the member.
  2. A change on one device reaches others within one sync (HIS-034).
  3. An offline device applies the window from the stored end time.
  4. A clock far off the server time uses server time.
  5. Focus never extends past 24 hours.
  6. A test asserts the offline end time.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/focus/sync.ts` (new).
- **Dependencies:** COL-620, HIS-034
- **Acceptance:**
  - [ ] A
  - [ ] l
  - [ ] l
  - [ ]
  - [ ] d
  - [ ] e
  - [ ] v
  - [ ] i
  - [ ] c
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] f
  - [ ] o
  - [ ] l
  - [ ] l
  - [ ] o
  - [ ] w
  - [ ] ;
  - [ ]
  - [ ] m
  - [ ] a
  - [ ] x
  - [ ]
  - [ ] 2
  - [ ] 4
  - [ ]
  - [ ] h
  - [ ] o
  - [ ] u
  - [ ] r
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 24-hour cap is our proposal.
- **Baseline:** [ ] No focus sync exists.
- **Arabic and RTL:** None.

### COL-625 Focus history

- **Parent / sub-features:** parent COL-620, children COL-625.1 to COL-625.2
- **What it does:** States what is recorded.
- **Rules and edge cases:**
  1. Only start, end and duration are recorded, for the member.
  2. Nobody else can read the record.
  3. The record is kept 30 days (proposal).
  4. It is excluded from workspace bundles (COL-441).
  5. Deleting the account removes it (HIS-430).
  6. A test asserts the private scope.
- **Data:** focus log rows.
- **API and events:** none.
- **UI:** a short list in settings.
- **Repo placement:** `packages/core/src/focus/log.ts` (new).
- **Dependencies:** COL-620, HIS-430
- **Acceptance:**
  - [ ] P
  - [ ] r
  - [ ] i
  - [ ] v
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] 3
  - [ ] 0
  - [ ]
  - [ ] d
  - [ ] a
  - [ ] y
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ]
  - [ ] b
  - [ ] u
  - [ ] n
  - [ ] d
  - [ ] l
  - [ ] e
  - [ ] d
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; retention is our proposal.
- **Baseline:** [ ] No focus log exists.
- **Arabic and RTL:** Times use the calendar setting.
