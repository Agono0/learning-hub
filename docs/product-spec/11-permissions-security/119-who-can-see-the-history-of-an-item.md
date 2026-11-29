# 11.119 Who can see the history of an item

History shows what was said before. These entries say who may read it and what it can reveal.

### PRM-1202 History is its own right

- **Parent / sub-features:** children PRM-1203, PRM-1204, PRM-1205, PRM-1209
- **What it does:** Reading an item does not give the right to read its history, and a workspace can set who may.
- **Rules and edge cases:**
  - 1. The history right is separate and defaults to editors and owners.
  - 2. A viewer sees the current text only.
  - 3. A test asserts that a viewer cannot list versions.
  - 4. History shows an author and a time for each version.
  - 5. A deleted section stays in history for those who may read it.
  - 6. The right can be set per item.
  - 7. The limits say that a reader of history sees what was removed.
- **Data:** a history audience.
- **API and events:** history opened event.
- **UI:** The history panel.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1203, PRM-1204, PRM-1205, PRM-1209
- **Acceptance:**
  - [ ] History is a separate right.
  - [ ] The default is editors and owners.
  - [ ] The viewer test exists.
  - [ ] Each version has an author and time.
  - [ ] Deleted sections stay.
  - [ ] Items can set it.
  - [ ] The removed limit is stated.
- **Test plan:** a right test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no history right exists in PERMISSION_IDS at the time of this spec.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1203 A person added after the fact

- **Parent / sub-features:** parent PRM-1202
- **What it does:** A person who gains access later sees history only from the date the owner allows.
- **Rules and edge cases:**
  - 1. The setting is from the start, from the share date, or none.
  - 2. The default is from the share date.
  - 3. A test asserts that a person added today does not see last week's versions.
  - 4. Changing to from the start applies at once.
  - 5. A guest sees history from the share date only.
  - 6. The limits say that old text can be quoted in a later version.
- **Data:** a history start rule.
- **API and events:** history start changed event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202, PRM-800
- **Acceptance:**
  - [ ] Three choices exist.
  - [ ] The default is the share date.
  - [ ] The test exists.
  - [ ] Changes apply at once.
  - [ ] Guests start at the share date.
  - [ ] The quote limit is stated.
- **Test plan:** a date test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1204 Removing something from history

- **Parent / sub-features:** parent PRM-1202
- **What it does:** An owner can remove a version that holds a mistake, and the removal is recorded.
- **Rules and edge cases:**
  - 1. A removal replaces the version with a stated removed marker.
  - 2. The removed text is destroyed in storage.
  - 3. A test asserts that no copy of the text remains in the version store.
  - 4. A removal needs a reason line and a second approval for items under a hold (PRM-1030).
  - 5. Others see the marker and the reason.
  - 6. The limits say that a person who saw the text knows it.
- **Data:** a removed marker.
- **API and events:** version removed event.
- **UI:** The remove dialog.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202, PRM-1030
- **Acceptance:**
  - [ ] A marker replaces the text.
  - [ ] The text is destroyed.
  - [ ] The test exists.
  - [ ] Holds need approval.
  - [ ] Others see the reason.
  - [ ] The seen limit is stated.
- **Test plan:** a removal test, a hold test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1205 Naming a version

- **Parent / sub-features:** parent PRM-1202
- **What it does:** A person can name a version, and the name is shown to history readers only.
- **Rules and edge cases:**
  - 1. A name is limited to 80 characters, our number.
  - 2. A name holds plain text.
  - 3. A test asserts that a name does not appear in the viewer payload.
  - 4. A name is part of the history and not of the item.
  - 5. A name can be edited by its author and by owners.
  - 6. The limits say that a name can describe secret work.
- **Data:** a name per version.
- **API and events:** version named event.
- **UI:** The name field.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202
- **Acceptance:**
  - [ ] Names are limited to 80.
  - [ ] Names are plain text.
  - [ ] The viewer test exists.
  - [ ] Names belong to history.
  - [ ] Authors and owners edit.
  - [ ] The describe limit is stated.
- **Test plan:** a name test, a payload test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The name field follows text direction.

### PRM-1206 Restoring from history

- **Parent / sub-features:** parent PRM-1202
- **What it does:** A person who can edit and read history can restore, and the restore shows as a new version.
- **Rules and edge cases:**
  - 1. Restore needs both rights.
  - 2. A restore is a new version by the restorer.
  - 3. A test asserts that a person with edit and no history right cannot restore.
  - 4. Restore of a section a person may not read is refused for that section.
  - 5. A restore notifies editors with a fixed line.
  - 6. The limits say that restore changes what viewers see now.
- **Data:** none new.
- **API and events:** version restored event.
- **UI:** The restore button.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202, PRM-1203
- **Acceptance:**
  - [ ] Restore needs two rights.
  - [ ] It is a new version.
  - [ ] The test exists.
  - [ ] Hidden sections are refused.
  - [ ] Editors are told.
  - [ ] The change limit is stated.
- **Test plan:** a right test, a section test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1207 History of a moved item

- **Parent / sub-features:** parent PRM-1202
- **What it does:** History moves with the item and shows the old places only to those who may read them.
- **Rules and edge cases:**
  - 1. A move is one entry.
  - 2. The old place's name is shown only if the reader may read the old place.
  - 3. A test asserts that an old place name is hidden for others.
  - 4. History keeps the audience at each version for the audit record.
  - 5. A copy starts a new history with a note of the source if the reader may read it.
  - 6. The limits say that a place name can be sensitive.
- **Data:** none new.
- **API and events:** none.
- **UI:** The move entry.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202
- **Acceptance:**
  - [ ] A move is one entry.
  - [ ] Old names are hidden.
  - [ ] The test exists.
  - [ ] Audiences are kept.
  - [ ] Copies note sources.
  - [ ] The name limit is stated.
- **Test plan:** a move test, a copy test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1208 Searching history

- **Parent / sub-features:** parent PRM-1202
- **What it does:** Search inside history is off by default and obeys the same right.
- **Rules and edge cases:**
  - 1. The default is off.
  - 2. A search covers only versions the person may read.
  - 3. A test asserts that a search never matches a removed version.
  - 4. A result shows the version time and author.
  - 5. A hold keeps results out of the exports.
  - 6. The limits say that search results show past text.
- **Data:** none.
- **API and events:** history searched event.
- **UI:** The history search.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202, PRM-1203
- **Acceptance:**
  - [ ] The default is off.
  - [ ] Search obeys the right.
  - [ ] The test exists.
  - [ ] Results show time and author.
  - [ ] Holds are noted.
  - [ ] The past limit is stated.
- **Test plan:** a search test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1209 What this cannot promise

- **Parent / sub-features:** parent PRM-1202
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. History cannot hide what a person already read.
  - 2. History cannot be both full and short.
  - 3. History cannot remove a copy someone made.
  - 4. History cannot hide a name from a reader of history.
  - 5. History cannot recall a quoted text.
  - 6. History cannot protect an item that was shared wrongly.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/versions.ts` (new).
- **Dependencies:** PRM-1202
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
