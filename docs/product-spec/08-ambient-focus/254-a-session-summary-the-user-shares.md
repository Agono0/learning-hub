# 08.254 Ambient focus: a session summary the user shares with someone

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user shares with a household is AMB-22300, the timer is `packages/core/src/focus-timer.ts`, and the user's own record is read through `packages/db/src/repos/focus-extras.ts`.

### AMB-25400 A session summary the user shares with someone

- **Parent / sub-features:** child of AMB-22300, children AMB-25400.1 (the share), AMB-25400.2 (the user), AMB-25400.3 (limits)
- **What it does:** Lets a user show one person how long a session ran, and never sends them the user's own wider record.
- **Rules and edge cases:**
  - 1. A shared summary holds the session's own length and the scene it played, on the rule in AMB-15603.
  - 2. The app never sends the user's other sessions in a shared summary, on the rule in AMB-25404.
  - 3. A user who shares a summary picks the session it comes from, on the rule in AMB-25400.
  - 4. The app never shares a summary of a session that has not ended, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A person who opens a shared summary sees no other person's own sessions, on the rule in AMB-25401.
  - 6. The app never tells the user's own contacts that a summary was shared, on the rule in AMB-25403.
  - 7. A user who shares a summary of a silent session shares no scene with it, on the rule in AMB-25101.
- **Data:** the session's own record.
- **API and events:** none.
- **UI:** the session; states: shared.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-22300.
- **Acceptance:**
  - [ ] Length and scene only.
  - [ ] Other sessions left out.
  - [ ] Ended session only.
  - [ ] No notice to contacts.
  - [ ] Silent shares no scene.
- **Test plan:** unit (share payload), manual script (share one session's summary).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the session's own record at commit 37105ab and no rule covers a shared summary.
- **Arabic and RTL:** The summary follows the page's own direction.

### AMB-25401 A summary a person opens later

- **Parent / sub-features:** child of AMB-25400, children AMB-25401.1 (the open), AMB-25401.2 (the user), AMB-25401.3 (limits)
- **What it does:** Shows a summary as it was when it was shared and never as the user's own record stands now.
- **Rules and edge cases:**
  - 1. A person who opens a shared summary sees the length the session had when it was shared, on the rule in AMB-25400.
  - 2. The app never updates a shared summary when the user's own record changes, on the rule in AMB-25404.
  - 3. A user who shares a summary and later changes their own scene keeps the shared one as it was, on the rule in AMB-200.
  - 4. The app never shows the person the user's own notes on the session.
  - 5. A person who opens a summary a week later sees the same numbers, on the rule in AMB-25401.
  - 6. The app never counts an open of a shared summary as a session, on the rule in AMB-15603.
  - 7. A person who opens a summary of a silent session sees the length and no scene, on the rule in AMB-25400.
- **Data:** the session's own record.
- **API and events:** none.
- **UI:** the session; states: summary opened.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-25400.
- **Acceptance:**
  - [ ] Numbers as shared.
  - [ ] No update.
  - [ ] Notes hidden.
  - [ ] Same a week later.
  - [ ] Not counted.
- **Test plan:** unit (frozen summary), manual script (share a summary and open it later).
- **Sources:** our design.
- **Baseline:** no rule covers a summary a person opens later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25402 A summary of a session the user hid

- **Parent / sub-features:** child of AMB-25400, children AMB-25402.1 (the hidden), AMB-25402.2 (the user), AMB-25402.3 (limits)
- **What it does:** Keeps a session the user hid out of every summary, and never lets a share undo the hiding.
- **Rules and edge cases:**
  - 1. A session the user hid never appears in a shared summary, on the rule in AMB-25400.
  - 2. The app never shares a hidden session's own length, on the rule in AMB-25404.
  - 3. A user who shares a summary after hiding a session finds it left out, on the rule in AMB-24802.
  - 4. The app never tells the person that a session was left out.
  - 5. A user who unhides a session shares its summary the same as any other, on the rule in AMB-25400.
  - 6. The app never counts a hidden session in the user's own shared totals, on the rule in AMB-15603.
  - 7. A hidden session's own scene stays out of the summary too, on the rule in AMB-25401.
- **Data:** the session's own record.
- **API and events:** none.
- **UI:** the session; states: hidden left out.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-25400.
- **Acceptance:**
  - [ ] Left out.
  - [ ] Nothing said.
  - [ ] Unhidden works.
  - [ ] Totals clean.
  - [ ] Scene left out.
- **Test plan:** unit (hidden path), manual script (hide a session and share a summary).
- **Sources:** our design.
- **Baseline:** no rule covers a summary of a session the user hid at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25403 A summary the user stops sharing

- **Parent / sub-features:** child of AMB-25400, children AMB-25403.1 (the stop), AMB-25403.2 (the user), AMB-25403.3 (limits)
- **What it does:** Closes a shared summary at once and never leaves a person with a copy that still opens.
- **Rules and edge cases:**
  - 1. A user stops sharing and the summary stops opening at once, on the rule in AMB-25400.
  - 2. The app never keeps a shared summary open after the user stopped, on the rule in AMB-25404.
  - 3. A user who stops sharing keeps the session in their own record, on the rule in AMB-15603.
  - 4. The app never tells the person why the summary stopped opening.
  - 5. A user who shares the same session again makes a new link, on the rule in AMB-25400.
  - 6. The app never counts a stopped share as a deleted session, on the rule in AMB-25401.
  - 7. A person who saved the summary before it stopped keeps what they saved, on the rule in AMB-25401.
- **Data:** the session's own record and the share.
- **API and events:** none.
- **UI:** the session; states: sharing stopped.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-25400.
- **Acceptance:**
  - [ ] Stops at once.
  - [ ] Session kept.
  - [ ] No reason given.
  - [ ] New share new link.
  - [ ] Saved copy stays.
- **Test plan:** unit (stop path), manual script (stop sharing and open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a summary the user stops sharing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25404 What a shared summary never changes

- **Parent / sub-features:** child of AMB-25400, children AMB-25404.1 (the limits), AMB-25404.2 (the user), AMB-25404.3 (limits)
- **What it does:** Keeps a shared summary a look at one session, and never a change to the user's own record, their scenes, or anyone else's sessions.
- **Rules and edge cases:**
  - 1. A shared summary never changes the user's own record of the session, on the rule in AMB-15603.
  - 2. A shared summary never changes the scene the session played, on the rule in AMB-200.
  - 3. A shared summary never changes another person's own sessions, on the rule in AMB-25401.
  - 4. A shared summary never changes the user's own settings or default length, on the rule in AMB-25100.
  - 5. A shared summary never changes what the app shows the user at their next start, on the rule in AMB-25400.
  - 6. A shared summary never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A shared summary never changes a session the user has running now, on the rule in `packages/core/src/focus-timer.ts`.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any share.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-25400.
- **Acceptance:**
  - [ ] Record untouched.
  - [ ] Scene untouched.
  - [ ] Others untouched.
  - [ ] Settings untouched.
  - [ ] Running session untouched.
- **Test plan:** unit (no stored change), manual script (share a summary and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared summary never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
