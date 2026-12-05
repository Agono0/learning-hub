# 19.49 Task tags and filters

**Status:** reachable - `packages/core/src/tasks/tags.ts` exists and the import graph reaches it; `packages/core/tests/tasks-tags.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/tasks/tags.ts` (171 lines, fully read): `normalizeTagName` trims, collapses spaces and keeps case; `createTag` and `updateTag` are pure and immutable; virtual tags use ids -1 (Today) and -2 (No tags); `filterTasksByTags` supports OR and AND with virtual memberships. Findings: create validates length before normalizing so a blank name passes the schema and then fails the blank check; update does not run the schema; AND with No tags plus a real tag cannot match. The database unique column for names is cited by the code comment only and was not read.

### PLN-469 The task tag model

- **Parent / sub-features:** PLN-463.
- **What it does:** A tag color codes and filters tasks.
- **Rules and edge cases:**
  - 1. A tag has an id, a name of 1 to 100 characters, a color up to 40 characters or none, and a created time.
  - 2. Id 0 means a draft not saved yet.
  - 3. Create needs a name, and color is optional.
  - 4. Update takes any of name and color.
  - 5. Code is pure, takes time as an argument and does no I/O.
  - 6. A tag is a label and holds no task.
  - 7. Tags are the learner's own text.
  - 8. A test asserts a 101 character name is refused.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:1` to `:44`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:1` to `:44`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Tag names may be Arabic and are shown right to left.

### PLN-470 Name normalizing keeps case

- **Parent / sub-features:** PLN-469.
- **What it does:** Names are trimmed and spaces collapsed, and case is kept.
- **Rules and edge cases:**
  - 1. Leading and trailing spaces are removed.
  - 2. Inner runs of whitespace become one space.
  - 3. The name is cut to 100 characters.
  - 4. Case is kept, so API and api are two tags.
  - 5. Duplicates are stopped by the database unique column and not by folding case.
  - 6. A name that is blank after trimming is refused with the message that a tag needs a name.
  - 7. Finding: create validates the length before normalizing, so a name of spaces passes the schema and then fails the blank check.
  - 8. A test asserts three spaces give the blank error and API and api stay distinct.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:58` to `:93`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:58` to `:93`.
- **Baseline:** `[x]` exists, the duplicate rule is in the database and was not read.
- **Arabic and RTL:** Arabic has no case, so the case rule does not apply.

### PLN-471 Create and update

- **Parent / sub-features:** PLN-469.
- **What it does:** Tags are created and changed immutably.
- **Rules and edge cases:**
  - 1. Create returns id 0 and the normalized name.
  - 2. Color defaults to none.
  - 3. Update re-normalizes a given name and refuses a blank one.
  - 4. Update keeps the color when none is given and sets it when given, including none.
  - 5. Update does not change the id or created time.
  - 6. Finding: update does not run the schema, so only the 100 cut limits the name.
  - 7. The original tag is never changed in place.
  - 8. A test asserts update with color null clears the color.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:70` to `:93`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:70` to `:93`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Tag names may be Arabic and are shown right to left.

### PLN-472 Virtual tags

- **Parent / sub-features:** PLN-469.
- **What it does:** Two chips are not stored tags and use negative ids.
- **Rules and edge cases:**
  - 1. Today is id minus 1 and means tasks due today.
  - 2. No tags is id minus 2 and means tasks with no tag.
  - 3. Negative ids never collide with stored rows.
  - 4. Today membership comes from a list the caller passes, so this code reads no clock.
  - 5. The due only rule for Today is owned by another module and was not read here.
  - 6. Any other id has no virtual members.
  - 7. The chips look like other chips in the UI.
  - 8. A test asserts the two ids and that an unknown negative id gives an empty set.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:46` to `:56` and `:110` to `:125`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:46` to `:56` and `:110` to `:125`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Tag names may be Arabic and are shown right to left.

### PLN-473 Filtering by OR or AND

- **Parent / sub-features:** PLN-469.
- **What it does:** A tag filter combines chosen tags either way.
- **Rules and edge cases:**
  - 1. An empty selection with no no-tags passes every task.
  - 2. Or keeps tasks with at least one chosen tag.
  - 3. And keeps tasks that have every chosen tag.
  - 4. Virtual tags count as memberships, so Today and a tag give due today and tagged.
  - 5. The include no tags flag adds the no tags chip once.
  - 6. Input order is kept and the input list is not changed.
  - 7. Finding: And with no tags plus a real tag can never match, since a task cannot be both, and the screen should warn.
  - 8. A test asserts Or, And and the contradiction.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:95` to `:171`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:95` to `:171`.
- **Baseline:** `[x]` exists, the warning `[ ]`.
- **Arabic and RTL:** Tag names may be Arabic and are shown right to left.

### PLN-474 What the filter leaves to the caller

- **Parent / sub-features:** PLN-469.
- **What it does:** The filter is only about tags, and views add the rest.
- **Rules and edge cases:**
  - 1. Done or open state is the caller's job.
  - 2. The task shape needs only id, tag ids and optional done flags.
  - 3. Today ids come from the caller.
  - 4. A view composes the filter with its own rules.
  - 5. The default filter mode is Or.
  - 6. A filter holds no personal text beyond ids.
  - 7. A saved filter is stored by the caller if at all, `proposal`.
  - 8. A test asserts the filter does not drop done tasks.
- **Data:** task tags and the tag ids on each task.
- **API and events:** none.
- **UI:** a tag chip row.
- **Repo placement:** `packages/core/src/tasks/tags.ts`:`:127` to `:171`.
- **Dependencies:** PLN-469.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/tasks/tags.ts`:`:127` to `:171`.
- **Baseline:** `[x]` exists, saved filters `[ ]`.
- **Arabic and RTL:** Tag names may be Arabic and are shown right to left.
