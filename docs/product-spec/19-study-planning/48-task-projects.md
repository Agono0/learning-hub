# 19.48 Task projects

**Status:** reachable - `packages/core/src/tasks/projects.ts` exists and the import graph reaches it; `packages/core/tests/tasks-projects.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/tasks/projects.ts` (189 lines, fully read): a pure model for task projects with id, title (200), notes (10000), backlog flag, color (40), archive time and created and updated times; `createProject`, `updateProject`, `archiveProject`, `restoreProject` (both idempotent), `duplicateProject` (refuses archived projects, adds a copy suffix), `activeProjects` (backlog last, then oldest first), `archivedProjects` (newest archived first) and `validateProject` (blank title is an error, two advisory warnings). The code copies no tasks and says nothing about the tasks of an archived project.

### PLN-463 The task project model

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A task project groups tasks, apart from the course projects table.
- **Rules and edge cases:**
  - 1. A project has an id, title, notes, backlog flag, color, archive time, created time and updated time.
  - 2. Id 0 means a draft that is not saved yet.
  - 3. Title is up to 200 characters, notes up to 10000 and color up to 40.
  - 4. A stored row with an empty title still parses so the domain check can report it.
  - 5. Inputs reject an empty title at the boundary with the message that a project needs a title.
  - 6. The code is pure, takes the time as an argument and does no I/O.
  - 7. Projects are separate from the course projects table.
  - 8. A test asserts an empty title is refused on create but parses on a hand built row.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:1` to `:62`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:1` to `:62`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes are free text and may be Arabic, shown right to left.

### PLN-464 Create and update

- **Parent / sub-features:** PLN-463.
- **What it does:** Projects are created from validated input and updated by patch.
- **Rules and edge cases:**
  - 1. Only the title is required to create.
  - 2. A new project is active, not in backlog, with no color and no notes unless given.
  - 3. The title is trimmed.
  - 4. An update changes only the fields given, with the same limits.
  - 5. Every update sets the updated time.
  - 6. Nothing is changed in place, a new object is returned.
  - 7. A bad patch is refused with the field named.
  - 8. A test asserts an update with only a color keeps the title and moves the updated time.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:64` to `:96`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:64` to `:96`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes are free text and may be Arabic, shown right to left.

### PLN-465 Archive and restore

- **Parent / sub-features:** PLN-463.
- **What it does:** Finished or shelved projects leave the active list and can come back.
- **Rules and edge cases:**
  - 1. Archive sets the archive time and the updated time.
  - 2. Archiving an archived project changes nothing.
  - 3. Restore clears the archive time and sets the updated time.
  - 4. Restoring an active project changes nothing.
  - 5. Tasks in the project are not touched by this code, so their handling is a gap to decide, `proposal`.
  - 6. The archive list shows the newest archived first.
  - 7. Archiving asks nothing and is easy to undo.
  - 8. A test archives twice and asserts the first time stays.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:94` to `:110` and `:155` to `:160`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:94` to `:110` and `:155` to `:160`.
- **Baseline:** `[x]` the project side, the task handling `[ ]`.
- **Arabic and RTL:** Titles and notes are free text and may be Arabic, shown right to left.

### PLN-466 Duplicate a project

- **Parent / sub-features:** PLN-463.
- **What it does:** A copy starts fresh from a project.
- **Rules and edge cases:**
  - 1. The copy is titled with a copy suffix unless a new title is given, cut to 200 characters.
  - 2. The copy has id 0, is active and has new created and updated times.
  - 3. Notes, color and backlog flag are copied.
  - 4. An archived project cannot be copied and the error says to restore it first.
  - 5. Overrides are validated like an update.
  - 6. The copy holds no tasks, `[unverified]` since this code does not copy them.
  - 7. The suffix is English, so an Arabic suffix is a gap.
  - 8. A test asserts the suffix, id 0 and the archived error.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:112` to `:139`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:112` to `:139`.
- **Baseline:** `[x]` exists, the Arabic suffix `[ ]`.
- **Arabic and RTL:** The suffix needs an Arabic form.

### PLN-467 Active list order and backlog

- **Parent / sub-features:** PLN-463.
- **What it does:** Active projects come first, backlog last, each in creation order.
- **Rules and edge cases:**
  - 1. Active means not archived.
  - 2. Backlog projects are ideas or parked work and sort after the others.
  - 3. Within a group the order is created time, oldest first.
  - 4. Backlog projects are left out of active counts until promoted, as the model comment says.
  - 5. Promoting a project clears the backlog flag by an update.
  - 6. The list is computed and not stored.
  - 7. The sort is stable on equal times.
  - 8. A test with two active and one backlog project asserts the order.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:20` to `:30` and `:141` to `:152`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:20` to `:30` and `:141` to `:152`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles and notes are free text and may be Arabic, shown right to left.

### PLN-468 Validation and advice

- **Parent / sub-features:** PLN-463.
- **What it does:** A check returns errors and advice and never blocks the learner on advice.
- **Rules and edge cases:**
  - 1. An empty or blank title is an error.
  - 2. A backlog project with no note gets advice to say why it is parked.
  - 3. An archived project that is also in the backlog gets advice to clear one.
  - 4. Advice never makes the check fail.
  - 5. The result holds ok, errors and warnings.
  - 6. The advice text is English in code, so Arabic text is a gap.
  - 7. Advice shows once per project, not on every screen.
  - 8. A test asserts a backlog project without a note is ok with one warning.
- **Data:** task projects.
- **API and events:** none.
- **UI:** a project list.
- **Repo placement:** `packages/core/src/tasks/projects.ts`:`:162` to `:189`.
- **Dependencies:** PLN-463.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/projects.ts`:`:162` to `:189`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The advice text needs Arabic.
