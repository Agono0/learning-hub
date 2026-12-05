# 11.113 What other people see on a person profile

A profile is read by colleagues and sometimes by outsiders. These entries say what is shown and to whom.

### PRM-1154 Fields have an audience each

- **Parent / sub-features:** children PRM-1155, PRM-1156, PRM-1157, PRM-1161
- **What it does:** Each profile field has its own audience, and the default is the narrowest that still lets colleagues find the person.
- **Rules and edge cases:**
  - 1. Fields are name, photo, role title, time zone, contact, and about text.
  - 2. The default audience is workspace members for name, photo, and role title, and the person alone for the rest.
  - 3. A person can widen or narrow each field.
  - 4. A test asserts that a field set to me alone is absent from another member's payload.
  - 5. An outside guest sees only name and photo, and only if the share shows people.
  - 6. A change applies at once.
  - 7. The limits say that a name shown anywhere is shown everywhere that person acts.
- **Data:** an audience value per field.
- **API and events:** profile field audience changed event.
- **UI:** The profile settings.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1155, PRM-1156, PRM-1157, PRM-1161
- **Acceptance:**
  - [ ] Six fields have audiences.
  - [ ] The defaults are set.
  - [ ] A person can change each.
  - [ ] The alone test exists.
  - [ ] Guests see two fields.
  - [ ] Changes are immediate.
  - [ ] The name limit is stated.
- **Test plan:** a payload test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no profile module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1155 A photo

- **Parent / sub-features:** parent PRM-1154
- **What it does:** A profile photo is shown at the audience of the field and is stripped of embedded data.
- **Rules and edge cases:**
  - 1. An uploaded photo is re encoded and its metadata is removed.
  - 2. A photo is limited to 5 MB, our number.
  - 3. A test asserts that a photo has no location data after upload.
  - 4. The photo has a fixed set of sizes.
  - 5. A removed photo is deleted from the service within 24 hours.
  - 6. The limits say that a photo already saved by a viewer is theirs.
- **Data:** the photo blob.
- **API and events:** photo changed event.
- **UI:** The photo editor.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154
- **Acceptance:**
  - [ ] Photos are re encoded.
  - [ ] The cap is 5 MB.
  - [ ] The location test exists.
  - [ ] Sizes are fixed.
  - [ ] Removal is within 24 hours.
  - [ ] The saved copy limit is stated.
- **Test plan:** a metadata test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1156 Showing a time zone and a local time

- **Parent / sub-features:** parent PRM-1154
- **What it does:** The local time of a person is shown only when the person allows it.
- **Rules and edge cases:**
  - 1. The time zone field defaults to me alone.
  - 2. When shown it displays the local time and not the zone name alone.
  - 3. A test asserts that the local time is absent when the field is private.
  - 4. A change of zone updates the display at once.
  - 5. The display never shows a place name finer than the zone.
  - 6. The limits say that a time can hint at a place.
- **Data:** the zone field.
- **API and events:** none.
- **UI:** The local time label.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154
- **Acceptance:**
  - [ ] The default is private.
  - [ ] Local time shows when allowed.
  - [ ] The privacy test exists.
  - [ ] Changes are immediate.
  - [ ] No finer place is shown.
  - [ ] The hint limit is stated.
- **Test plan:** a zone test, a place test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1157 Contact details

- **Parent / sub-features:** parent PRM-1154
- **What it does:** Contact details are shown to people the owner chooses, and a request for them goes through the owner.
- **Rules and edge cases:**
  - 1. A contact field is hidden from everyone but the owner by default.
  - 2. A person can ask to see a hidden field, and the owner answers.
  - 3. A test asserts that an ask grants nothing until answered.
  - 4. An approval lasts until withdrawn and is listed for the owner.
  - 5. A guest cannot ask.
  - 6. The limits say that an approved person may share what they saw.
- **Data:** an ask row and an approval row.
- **API and events:** contact ask event.
- **UI:** The ask button.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154, PRM-800
- **Acceptance:**
  - [ ] Contact is hidden by default.
  - [ ] An ask goes to the owner.
  - [ ] The no grant test exists.
  - [ ] Approvals are listed.
  - [ ] Guests cannot ask.
  - [ ] The share limit is stated.
- **Test plan:** an ask test, a list test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1158 Directory search

- **Parent / sub-features:** parent PRM-1154
- **What it does:** Searching for people shows the fields each person allowed to the searcher and no more.
- **Rules and edge cases:**
  - 1. A search matches only fields visible to the searcher.
  - 2. A person hidden from a directory by setting is found only by exact invite.
  - 3. A test asserts that a hidden field does not match a query.
  - 4. A result shows the same fields as the profile.
  - 5. A search by contact detail finds nothing unless the field is visible.
  - 6. The limits say that a person can be found by other signals such as shared items.
- **Data:** a search index per field audience.
- **API and events:** directory searched event.
- **UI:** The people search.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154, PRM-1155
- **Acceptance:**
  - [ ] Matches follow visibility.
  - [ ] Hidden people need an invite.
  - [ ] The hidden field test exists.
  - [ ] Results match the profile.
  - [ ] Contact search obeys visibility.
  - [ ] The signals limit is stated.
- **Test plan:** a match test, a hidden test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1159 Names that change

- **Parent / sub-features:** parent PRM-1154
- **What it does:** When a person changes their name, old items show the new name, and the audit record keeps the old one.
- **Rules and edge cases:**
  - 1. A display name is looked up at render time.
  - 2. The audit record stores the name as of the event.
  - 3. A test asserts that a renamed person shows the new name on old comments.
  - 4. A person can choose to keep a legal name private and show a chosen name.
  - 5. A workspace can require a real name field that only owners see.
  - 6. The limits say that a mention in plain text keeps the old name.
- **Data:** the name history for the audit record.
- **API and events:** name changed event.
- **UI:** The name field.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154, PRM-1130
- **Acceptance:**
  - [ ] Names are looked up.
  - [ ] Audit keeps the old name.
  - [ ] The test exists.
  - [ ] A chosen name is allowed.
  - [ ] A real name field is owner only.
  - [ ] The mention limit is stated.
- **Test plan:** a render test, a history test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1160 A profile of a removed person

- **Parent / sub-features:** parent PRM-1154
- **What it does:** After removal the profile shows a name and photo only to people who worked with the person, and the rest is hidden.
- **Rules and edge cases:**
  - 1. The removed profile shows the display name and a removed label.
  - 2. The photo is hidden after 30 days, our number.
  - 3. A test asserts that the removed profile has no contact field.
  - 4. A request to be forgotten replaces the name (PRM-1130 covers the label).
  - 5. Old items keep the label.
  - 6. The limits say that others may recall the person.
- **Data:** a removed time.
- **API and events:** profile retired event.
- **UI:** The removed label.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154, PRM-1130
- **Acceptance:**
  - [ ] A name and label remain.
  - [ ] The photo hides at 30 days.
  - [ ] The contact test exists.
  - [ ] Forgotten names are replaced.
  - [ ] Old items keep the label.
  - [ ] The recall limit is stated.
- **Test plan:** a retire test, a photo test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1161 What this cannot promise

- **Parent / sub-features:** parent PRM-1154
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A profile cannot make a name private where it is already used.
  - 2. A profile cannot recall a photo a viewer saved.
  - 3. A profile cannot hide a person from a shared item.
  - 4. A profile cannot stop a person from describing someone else.
  - 5. A profile cannot prove that a name is real.
  - 6. A profile cannot hide a time zone from a person who works with them.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/profile.ts` (new).
- **Dependencies:** PRM-1154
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
