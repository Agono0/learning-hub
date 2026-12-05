# 07.383 Design marketplace: a teacher who sets up a listing for a class

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader sets up for a family member is MKT-27600, a listing a team buys only when enough join is MKT-37300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-38300 A teacher who sets up a listing for a class

- **Parent / sub-features:** child of MKT-27600, children MKT-38300.1 (the class), MKT-38300.2 (the teacher), MKT-38300.3 (limits)
- **What it does:** Lets a teacher install one listing for a list of students in one step, and never asks a student to buy it.
- **Rules and edge cases:**
  - 1. A teacher who owns a listing installs it for a list of students, on the rule in MKT-27600.
  - 2. The app never asks a student to buy it, on the rule in MKT-38304.
  - 3. A teacher who sets one up sees each student named, on the rule in MKT-38300.
  - 4. The app never copies the teacher's own edits to the students, on the rule in MKT-38300.
  - 5. A student who opens the item finds it ready, on the rule in MKT-38302.
  - 6. The app never shows the teacher a student's own work, on the rule in MKT-38304.
  - 7. A teacher who removes a student takes the item from that student only, on the rule in MKT-38301.
- **Data:** the class's own student list.
- **API and events:** none.
- **UI:** the listing page for owners; states: class list.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27600.
- **Acceptance:**
  - [ ] Installed for all.
  - [ ] No purchase asked.
  - [ ] Students named.
  - [ ] Edits kept apart.
  - [ ] Removal is per student.
- **Test plan:** unit (class path), manual script (install a listing for three students).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a class install.
- **Arabic and RTL:** Names follow their own script.

### MKT-38301 A student who joins after the setup

- **Parent / sub-features:** child of MKT-38300, children MKT-38301.1 (the late student), MKT-38301.2 (the teacher), MKT-38301.3 (limits)
- **What it does:** Adds a student who joins later with one touch, and never reruns the install for the others.
- **Rules and edge cases:**
  - 1. A teacher adds a late student with one touch, on the rule in MKT-27600.
  - 2. The app never reruns the install for the others, on the rule in MKT-38304.
  - 3. A teacher who adds one sees the date added, on the rule in MKT-38301.
  - 4. The app never gives the late student an older copy, on the rule in MKT-38301.
  - 5. A student who joins sees the current version, on the rule in MKT-38302.
  - 6. The app never counts the late student as a new sale, on the rule in MKT-38304.
  - 7. A teacher who adds the same student twice makes one entry, on the rule in MKT-38300.
- **Data:** the class's own student list.
- **API and events:** none.
- **UI:** the listing page for owners; states: student added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38300.
- **Acceptance:**
  - [ ] One touch.
  - [ ] Others untouched.
  - [ ] Date shown.
  - [ ] Current version.
  - [ ] No duplicate.
- **Test plan:** unit (late path), manual script (add a student after setup).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a late student.
- **Arabic and RTL:** Direction independent.

### MKT-38302 An update the publisher sends mid-term

- **Parent / sub-features:** child of MKT-38300, children MKT-38302.1 (the update), MKT-38302.2 (the teacher), MKT-38302.3 (limits)
- **What it does:** Lets the teacher hold an update until a chosen date, and never changes a student's item in the middle of a lesson.
- **Rules and edge cases:**
  - 1. A teacher holds an update until a chosen date, on the rule in MKT-27600.
  - 2. The app never changes a student's item mid-lesson, on the rule in MKT-38304.
  - 3. A teacher who holds one sees the hold date named, on the rule in MKT-38302.
  - 4. The app never holds an update past 90 days, on the rule in MKT-38302.
  - 5. A student who opens the item sees the held version, on the rule in MKT-38303.
  - 6. The app never hides that a newer version exists from the teacher, on the rule in MKT-38304.
  - 7. A teacher who releases it early moves every student at once, on the rule in MKT-38301.
- **Data:** the class's own hold date.
- **API and events:** none.
- **UI:** the listing page for owners; states: update held.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38300.
- **Acceptance:**
  - [ ] Hold works.
  - [ ] No mid-lesson change.
  - [ ] Date named.
  - [ ] Ninety days at most.
  - [ ] Early release works.
- **Test plan:** unit (hold path), manual script (hold an update and release it early).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers holding an update for a class.
- **Arabic and RTL:** Direction independent.

### MKT-38303 A class that ends

- **Parent / sub-features:** child of MKT-38300, children MKT-38303.1 (the end), MKT-38303.2 (the teacher), MKT-38303.3 (limits)
- **What it does:** Lets the teacher end a class and tells each student what they keep, and never deletes a student's own changes.
- **Rules and edge cases:**
  - 1. A teacher ends a class in one step, on the rule in MKT-27600.
  - 2. The app never deletes a student's own changes, on the rule in MKT-38304.
  - 3. A student who is ended sees what they keep, on the rule in MKT-38303.
  - 4. The app never takes a student's copy without saying so, on the rule in MKT-38303.
  - 5. A teacher who ends one sees the student count named, on the rule in MKT-38302.
  - 6. The app never reuses the list for a new class, on the rule in MKT-38304.
  - 7. A teacher who starts a new class begins with an empty list, on the rule in MKT-38300.
- **Data:** the class's own state.
- **API and events:** none.
- **UI:** the listing page for owners; states: class ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38300.
- **Acceptance:**
  - [ ] Ends in one step.
  - [ ] Changes kept.
  - [ ] Students told.
  - [ ] Count named.
  - [ ] New list empty.
- **Test plan:** unit (end path), manual script (end a class with edits).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers ending a class.
- **Arabic and RTL:** Direction independent.

### MKT-38304 Limits of a class install

- **Parent / sub-features:** child of MKT-38300, children MKT-38304.1 (the limits), MKT-38304.2 (the teacher), MKT-38304.3 (checks)
- **What it does:** Holds the limits for class installs, and never lets one case widen what a teacher can see.
- **Rules and edge cases:**
  - 1. A class install follows the limits here, on the rule in MKT-27600.
  - 2. The app never lets a teacher see more than the student list, on the rule in MKT-38304.
  - 3. A teacher who reads the limits finds them in plain words, on the rule in MKT-38304.
  - 4. The app never changes a limit for one class, on the rule in MKT-38300.
  - 5. A teacher who hits a limit sees which one, on the rule in MKT-38301.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38303.
  - 7. A teacher who reports a limit finds it logged, on the rule in MKT-38302.
- **Data:** the class's own limits.
- **API and events:** none.
- **UI:** the listing page for owners; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38300.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] List only.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (add the hundred and first student).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers class install limits.
- **Arabic and RTL:** Direction independent.
