# 08.140 Ambient focus: how a session's length is written

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session's length is set on the rule in AMB-9200 and its record is AMB-9100. The clock runs through `apps/web/src/lib/use-global-timer.tsx`.

### AMB-14000 A length written as minutes

- **Parent / sub-features:** child of AMB-9200, children AMB-14000.1 (the words), AMB-14000.2 (the screen), AMB-14000.3 (limits)
- **What it does:** Writes a session's length in one plain way on the screen, so a user reads the same thing in the menu and in the record.
- **Rules and edge cases:**
  - 1. A length under an hour is written as a number of minutes and the app never writes it as a fraction of an hour.
  - 2. The word for minutes follows the page's language and the app never shows an English word in another language.
  - 3. The number uses the numerals the page's language uses and the app never mixes two sets of digits on one screen.
  - 4. The app never writes a length as a decimal and never rounds one for display.
  - 5. The same length reads the same way in the menu, the session screen and the record.
  - 6. The app never shows a length in two forms side by side.
  - 7. The app never shows a line explaining the form.
- **Data:** none; the length is a number of minutes in sessions.minutes.
- **API and events:** none.
- **UI:** the session menu and the session screen; states: short length, length at an hour.
- **Repo placement:** core focus module (new), strings, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-9200, AMB-9100.
- **Acceptance:**
  - [ ] Minutes below an hour.
  - [ ] Word follows the language.
  - [ ] One set of digits.
  - [ ] Same form everywhere.
  - [ ] No explanation line.
- **Test plan:** unit (length formatting in both languages), copy review, manual script (set 25 minutes, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the clock at commit 37105ab and carries no rule for writing a length.
- **Arabic and RTL:** Arabic numerals follow the numbers research file and the length phrase keeps the language's own word order.

### AMB-14001 A length of an hour or more

- **Parent / sub-features:** child of AMB-14000, children AMB-14001.1 (the hours), AMB-14001.2 (the rest), AMB-14001.3 (limits)
- **What it does:** Writes a long length as hours and minutes so a ninety minute session does not read as ninety.
- **Rules and edge cases:**
  - 1. A length of an hour or more is written as hours and the minutes left over, and the app never writes it as minutes alone.
  - 2. A length of exactly one hour is written as one hour and the app never adds a zero for minutes.
  - 3. The words for hours and minutes follow the language's own plural forms and the app never uses one form for every number.
  - 4. The app never writes a length of ninety minutes as one and a half hours.
  - 5. The app keeps the same order of hours and minutes in every place it writes a length.
  - 6. The app never shortens an hour to a letter or a symbol.
  - 7. The app never shows a line about the form of a long length.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen and the record; states: one hour, more than one hour.
- **Repo placement:** core focus module, strings.
- **Dependencies:** AMB-14000.
- **Acceptance:**
  - [ ] Hours and minutes.
  - [ ] No zero minutes.
  - [ ] Plural forms right.
  - [ ] No fraction of an hour.
  - [ ] No letters or symbols.
- **Test plan:** unit (formatting at 60 and 90 minutes in both languages), copy review, manual script (run a 90 minute session).
- **Sources:** our design.
- **Baseline:** `[ ]` no length formatting rule exists at commit 37105ab.
- **Arabic and RTL:** The dual and plural forms of the hour word follow the language's own grammar, and the digits follow the numbers research file.

### AMB-14002 A length in the record's own list

- **Parent / sub-features:** child of AMB-14000, children AMB-14002.1 (the row), AMB-14002.2 (the order), AMB-14002.3 (limits)
- **What it does:** Writes each session's length the same way in the record, so two rows can be compared by eye.
- **Rules and edge cases:**
  - 1. Every row of a record writes its length in the form set in AMB-14000 and the app never mixes forms in one list.
  - 2. The app lines the lengths up on the same side of the row and the app never lets a long length push a short one.
  - 3. A session shorter than a minute is written as less than a minute and the app never writes a zero.
  - 4. The app never writes a length as a time of day, such as a clock reading.
  - 5. The app never shows a total beside a row's own length.
  - 6. The app never changes a row's length when the row is opened.
  - 7. The app never shows a line about the lengths in a list.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: short session, long session, mixed list.
- **Repo placement:** core focus module, strings, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14000, AMB-14001.
- **Acceptance:**
  - [ ] One form in a list.
  - [ ] Lengths lined up.
  - [ ] Under a minute written plainly.
  - [ ] Never a clock reading.
  - [ ] No total beside a row.
- **Test plan:** unit (row formatting), visual check of a record with mixed lengths, manual script (a session under a minute).
- **Sources:** our design.
- **Baseline:** `[ ]` no record list formatting rule exists at commit 37105ab.
- **Arabic and RTL:** Lengths line up on the row's own side in each direction and the digits follow the numbers research file.

### AMB-14003 A length the user sets by a control

- **Parent / sub-features:** child of AMB-14000, children AMB-14003.1 (the control), AMB-14003.2 (the steps), AMB-14003.3 (limits)
- **What it does:** Lets the user set a length with steps the app names plainly, without typing a number in an unfamiliar form.
- **Rules and edge cases:**
  - 1. A length control moves in steps of five minutes and the app never moves in steps of one.
  - 2. The control shows the length it will set in the form set in AMB-14000 and the app never shows only the steps.
  - 3. The app never lets a length go below five minutes or above the app's own top of four hours, proposal.
  - 4. The app never wraps from the top of the range to the bottom.
  - 5. A user who holds the control moves one step and the app never runs through the steps on a held press.
  - 6. The app never changes a length the user set when a session ends.
  - 7. The app never shows a line after a length is set.
- **Data:** sessions.planned_minutes set from the control, migration 040.
- **API and events:** none.
- **UI:** the session menu; states: at the bottom, at the top, set.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14000, AMB-9200.
- **Acceptance:**
  - [ ] Five minute steps.
  - [ ] Length shown as it will be.
  - [ ] Range respected.
  - [ ] No wrap around.
  - [ ] Held press moves once.
- **Test plan:** unit (step maths and range), UI (hold the control), manual script (set the shortest and longest lengths).
- **Sources:** our design.
- **Baseline:** `[ ]` no length control rule exists at commit 37105ab.
- **Arabic and RTL:** The control's steps follow the page's direction and its numbers follow the numbers research file.

### AMB-14004 What a written length never does

- **Parent / sub-features:** child of AMB-14000, children AMB-14004.1 (no estimate), AMB-14004.2 (no report), AMB-14004.3 (limits)
- **What it does:** Keeps a written length a statement of minutes and never a claim about what the user will get from them.
- **Rules and edge cases:**
  - 1. The app never turns a length into a promise, such as the work a session will finish.
  - 2. The app never writes a length as a target and never marks one as reached.
  - 3. The app never writes a length in a message to another person.
  - 4. The app never reports a length to a service, including the model features.
  - 5. The app never changes a written length to match a rounded number in a summary.
  - 6. The app never writes a length with an approximate sign or the word about.
  - 7. The help states in one sentence that a length is written as minutes, and as hours and minutes past an hour.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14000, AMB-14001.
- **Acceptance:**
  - [ ] No promise.
  - [ ] No target.
  - [ ] Nothing reported.
  - [ ] No approximate form.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a length, manual script (read every place a length appears).
- **Sources:** our design.
- **Baseline:** `[ ]` no written length rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
