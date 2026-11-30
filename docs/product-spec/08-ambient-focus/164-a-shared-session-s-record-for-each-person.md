# 08.164 Ambient focus: a shared session's record for each person

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A focus partner is AMB-3600 and scene sharing with study rooms is AMB-7000. Sessions are recorded through `packages/db/src/repos/focus-extras.ts`.

### AMB-16400 A shared session's record for each person

- **Parent / sub-features:** child of AMB-3600, children AMB-16400.1 (each record), AMB-16400.2 (the shared time), AMB-16400.3 (limits)
- **What it does:** Gives each person in a shared session their own record of the time they worked.
- **Rules and edge cases:**
  - 1. Each person's record covers the time that person worked and the app never copies one person's minutes into another's.
  - 2. The app keeps each record private and the app never shows one person's record to another, on the rule in AMB-4200.
  - 3. The app never counts the shared time twice in one person's week's total, on the rule in AMB-13700.
  - 4. A person who leaves the shared session keeps the time they worked and the app never drops it.
  - 5. The app never shows a line to one person about another person's time.
  - 6. The app never writes a record for a person who did not start a session.
  - 7. The app keeps each person's scene and length as they chose them, on the rule in AMB-14600.
- **Data:** one session row per person with a shared session id.
- **API and events:** POST `/api/focus/sessions` per person; emits `focus.session.started` per person.
- **UI:** the session screen and the record; states: alone, shared.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, core focus partner module (path unknown at 37105ab).
- **Dependencies:** AMB-3600, AMB-4200, AMB-13700.
- **Acceptance:**
  - [ ] Own record only.
  - [ ] No minutes copied.
  - [ ] No double count.
  - [ ] Leaving keeps the time.
  - [ ] Own scene and length kept.
- **Test plan:** unit (two people in one session), manual script (run a shared session and read both records).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers a shared session's records.
- **Arabic and RTL:** Direction independent.

### AMB-16401 A shared session when one person's device drops

- **Parent / sub-features:** child of AMB-16400, children AMB-16401.1 (the drop), AMB-16401.2 (the others), AMB-16401.3 (limits)
- **What it does:** Keeps the others' session running and records the person who dropped out honestly.
- **Rules and edge cases:**
  - 1. One person's device dropping out leaves the others' session running and the app never ends it for them.
  - 2. The app records the dropped person's time up to the drop and the app never counts the rest.
  - 3. The app never shows the others a line about who dropped out.
  - 4. The app keeps the others' scenes and lengths and the app never changes them for a drop.
  - 5. A person who comes back joins the same shared session and the app never starts a new one for them, on the rule in AMB-11100.
  - 6. The app never counts a drop as a break.
  - 7. The app never tells the dropped person's partner that they stopped working.
- **Data:** each session row ends at its own device's drop.
- **API and events:** the shared session reports a member leaving.
- **UI:** the session screen; states: all present, one dropped.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16400, AMB-11100, AMB-13700.
- **Acceptance:**
  - [ ] Others keep running.
  - [ ] Dropped time recorded to the drop.
  - [ ] No line shown.
  - [ ] Returning joins the same session.
  - [ ] No break counted.
- **Test plan:** unit (member drop), manual script (close one device during a shared session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a member dropping out at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16402 A shared session's notes

- **Parent / sub-features:** child of AMB-16400, children AMB-16402.1 (the notes), AMB-16402.2 (the others), AMB-16402.3 (limits)
- **What it does:** Keeps each person's note on a shared session private.
- **Rules and edge cases:**
  - 1. A note on a shared session belongs to the person who wrote it and the app never shows it to the others, on the rule in AMB-9600.
  - 2. The app never shares a note when the session is shared.
  - 3. The app keeps each person's note in their own record and the app never merges two notes.
  - 4. The app never counts a note as part of the shared session.
  - 5. The app never tells the others that a note was written.
  - 6. The app keeps a note when its author leaves the shared session.
  - 7. The app never shows a line about notes in a shared session.
- **Data:** notes keyed by their author.
- **API and events:** the note write uses the signed-in person.
- **UI:** the session screen; states: note written, shared session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16400, AMB-9600, AMB-7800.
- **Acceptance:**
  - [ ] Note private.
  - [ ] Not shared.
  - [ ] Notes kept apart.
  - [ ] Kept after leaving.
  - [ ] No line shown.
- **Test plan:** unit (notes per person), manual script (write a note in a shared session and read the partner's record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a note in a shared session at commit 37105ab.
- **Arabic and RTL:** A note keeps its own direction and the app never shows it flipped to the reader's.

### AMB-16403 A shared session with someone who has no account

- **Parent / sub-features:** child of AMB-16400, children AMB-16403.1 (the guest), AMB-16403.2 (the records), AMB-16403.3 (limits)
- **What it does:** Keeps a shared session working when one person joins without an account of their own.
- **Rules and edge cases:**
  - 1. A person who joins a shared session without an account works alongside and the app never asks them to make one.
  - 2. The app records only the account holder's time and the app never writes a record for the guest.
  - 3. The app never shows the guest's name in the record.
  - 4. The app keeps the guest's scene choice for the session and the app never stores it.
  - 5. The app never counts the guest in the shared session's numbers.
  - 6. The app never shows a line about a guest.
  - 7. The app keeps the account holder's record whole when the guest leaves.
- **Data:** the account holder's session row only.
- **API and events:** the shared session accepts a guest.
- **UI:** the session screen; states: guest present, alone.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16400, AMB-7000.
- **Acceptance:**
  - [ ] Guest joins without an account.
  - [ ] No record for the guest.
  - [ ] Name not stored.
  - [ ] Record kept when they leave.
  - [ ] No line shown.
- **Test plan:** unit (guest in a shared session), manual script (join a shared session without signing in).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest in a shared session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16404 What a shared session never does

- **Parent / sub-features:** child of AMB-16400, children AMB-16404.1 (no share), AMB-16404.2 (no report), AMB-16404.3 (limits)
- **What it does:** Keeps a shared session from sharing records, notes or reports between the people in it.
- **Rules and edge cases:**
  - 1. A shared session never shares one person's record, notes or habit days with another, on the rule in AMB-16402.
  - 2. The app never shows one person's total to the others.
  - 3. The app never reports who worked with whom and never counts partners.
  - 4. The app never tells one person when another starts a session.
  - 5. The app never keeps a person in a shared session after they leave.
  - 6. The app never plays one person's scene on another's device, on the rule in AMB-7000.
  - 7. The help states in one sentence that each person in a shared session keeps their own record.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16400, AMB-16402, AMB-7000.
- **Acceptance:**
  - [ ] Nothing shared.
  - [ ] No totals shown.
  - [ ] Nothing reported.
  - [ ] No start notice.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a shared session and read both records).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a shared session may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
