# 08.262 Ambient focus: a timer the user sets from a message

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The timer is `packages/core/src/focus-timer.ts`, a session started from a home screen shortcut is AMB-23200, and a session on a plane is AMB-24700.

### AMB-26200 A timer the user sets from a message

- **Parent / sub-features:** child of AMB-23200, children AMB-26200.1 (the message), AMB-26200.2 (the user), AMB-26200.3 (limits)
- **What it does:** Lets a user set a session's own length from a message they received, and never reads their other messages.
- **Rules and edge cases:**
  - 1. A user sets a timer from a message that names a length, on the rule in AMB-23200.
  - 2. The app never reads a user's other messages, on the rule in AMB-26204.
  - 3. A user who sets a timer from a message sees the length it took at once, on the rule in AMB-26200.
  - 4. The app never starts a session without the user's own word, on the rule in AMB-26204.
  - 5. A timer set from a message runs like any other, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never sends a message back to the person who wrote it.
  - 7. A user who sets a timer from a message and changes the length keeps their own, on the rule in AMB-26201.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the session; states: set from a message.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own length.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Length taken.
  - [ ] Nothing else read.
  - [ ] Nothing starts alone.
  - [ ] No reply sent.
  - [ ] User's own change wins.
- **Test plan:** unit (message path), manual script (set a timer from a message).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a session's own length at commit 37105ab and no rule covers setting one from a message.
- **Arabic and RTL:** Direction independent.

### AMB-26201 A message that names a time of day

- **Parent / sub-features:** child of AMB-26200, children AMB-26201.1 (the hour), AMB-26201.2 (the user), AMB-26201.3 (limits)
- **What it does:** Reads a time of day in a message as the user's own clock has it, and never as another timezone's.
- **Rules and edge cases:**
  - 1. A message that names an hour sets a session at that hour on the user's own clock, on the rule in AMB-26200.
  - 2. The app never reads an hour in another timezone than the phone's, on the rule in AMB-26204.
  - 3. A user who sets a timer from a message with an hour sees the hour it took before it starts, on the rule in AMB-26200.
  - 4. The app never guesses a length when a message names only an hour, on the rule in AMB-26201.
  - 5. A message that names a time already past offers the next day's own time, on the rule in AMB-26202.
  - 6. The app never changes the phone's own clock through a timer, on the rule in AMB-26204.
  - 7. A user who sets a timer for later tonight finds it where they set it, on the rule in AMB-25200.
- **Data:** the session's own start and length.
- **API and events:** none.
- **UI:** the session; states: hour named.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-26200.
- **Acceptance:**
  - [ ] Hour on the user's clock.
  - [ ] Nothing guessed.
  - [ ] Hour shown first.
  - [ ] Past time offers tomorrow.
  - [ ] Clock untouched.
- **Test plan:** unit (hour path), manual script (set a timer from a message naming an hour).
- **Sources:** our design.
- **Baseline:** no rule covers a message that names a time of day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26202 A message the user sets twice

- **Parent / sub-features:** child of AMB-26200, children AMB-26202.1 (the second set), AMB-26202.2 (the user), AMB-26202.3 (limits)
- **What it does:** Keeps one session when a user sets a timer from the same message twice, and never starts two.
- **Rules and edge cases:**
  - 1. A user who sets a timer from the same message twice has one session, on the rule in AMB-26200.
  - 2. The app never starts two sessions from one message, on the rule in AMB-26204.
  - 3. A user who sets a second timer from the message sees the first one replaced, on the rule in AMB-26202.
  - 4. The app never counts the second set as a new message, on the rule in AMB-26200.
  - 5. A user who sets a timer from two messages has two sessions only if both times differ, on the rule in AMB-26202.
  - 6. The app never keeps a session the user replaced, on the rule in AMB-26200.
  - 7. A replaced session leaves the user's own record with one stretch, on the rule in AMB-15603.
- **Data:** the session's own start and length.
- **API and events:** none.
- **UI:** the session; states: set twice.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-26200.
- **Acceptance:**
  - [ ] One session.
  - [ ] Never two.
  - [ ] Second replaces the first.
  - [ ] One stretch.
  - [ ] Two different times allowed.
- **Test plan:** unit (twice path), manual script (set a timer from one message twice).
- **Sources:** our design.
- **Baseline:** no rule covers a message the user sets twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26203 A message with no time in it

- **Parent / sub-features:** child of AMB-26200, children AMB-26203.1 (the absence), AMB-26203.2 (the user), AMB-26203.3 (limits)
- **What it does:** Tells a user plainly that a message holds no time to use, and never invents one.
- **Rules and edge cases:**
  - 1. A message with no time in it sets nothing and says so, on the rule in AMB-26200.
  - 2. The app never invents a length for a message with no time, on the rule in AMB-26204.
  - 3. A user who asks anyway sees the plain line and can set a length by hand, on the rule in AMB-26203.
  - 4. The app never counts a message with no time as one it read wrongly, on the rule in AMB-26200.
  - 5. A message that holds a time in words the user would not use still sets nothing until they say so, on the rule in AMB-26203.
  - 6. The app never sends the message's own writer a reply.
  - 7. A user who sets a length by hand keeps it as their own session, on the rule in AMB-26201.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the session; states: no time.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own length.
- **Dependencies:** AMB-26200.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Nothing invented.
  - [ ] Hand set works.
  - [ ] Nothing misread.
  - [ ] No reply.
- **Test plan:** unit (no time path), manual script (set a timer from a message with no time).
- **Sources:** our design.
- **Baseline:** no rule covers a message with no time in it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26204 What a timer set from a message never changes

- **Parent / sub-features:** child of AMB-26200, children AMB-26204.1 (the limits), AMB-26204.2 (the user), AMB-26204.3 (limits)
- **What it does:** Keeps a timer set from a message the user's own session, and never a change to the message, the sender, or the user's own settings.
- **Rules and edge cases:**
  - 1. A timer set from a message never changes the message or marks it read, on the rule in AMB-26200.
  - 2. A timer set from a message never sends anything to the sender.
  - 3. A timer set from a message never changes the user's own default length, on the rule in AMB-26201.
  - 4. A timer set from a message never changes the scene the session plays, on the rule in AMB-200.
  - 5. A timer set from a message never changes the phone's own clock or alarms, on the rule in AMB-6300.
  - 6. A timer set from a message never changes another session the user has running, on the rule in AMB-26202.
  - 7. A timer set from a message never changes what a friend's own phone shows, on the rule in AMB-26001.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any message.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own length.
- **Dependencies:** AMB-26200.
- **Acceptance:**
  - [ ] Message untouched.
  - [ ] Nothing sent.
  - [ ] Default untouched.
  - [ ] Clock untouched.
  - [ ] Other sessions untouched.
- **Test plan:** unit (no stored change), manual script (set a timer from a message and read the message).
- **Sources:** our design.
- **Baseline:** no rule covers what a timer set from a message never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
