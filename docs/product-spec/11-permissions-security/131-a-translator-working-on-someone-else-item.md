# 11.131 A translator working on someone else item

A translator needs to read and write text without owning the item. These entries say how access is given.

### PRM-1298 A translation task grants a narrow right

- **Parent / sub-features:** children PRM-1299, PRM-1300, PRM-1301, PRM-1305
- **What it does:** A translator gets read on the source text and write on the translated copy only.
- **Rules and edge cases:**
  - 1. The task names the item and the target language.
  - 2. The translator can read the source text and cannot edit it.
  - 3. A test asserts that a translator cannot edit the source.
  - 4. The translated copy is a separate item owned by the item owner.
  - 5. Comments on the source are not visible to the translator unless shared.
  - 6. The grant ends when the task is closed.
  - 7. The limits say that the translator reads the whole source.
- **Data:** a task row and a grant.
- **API and events:** translation assigned event.
- **UI:** The task view.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1299, PRM-1300, PRM-1301, PRM-1305
- **Acceptance:**
  - [ ] The task names the item.
  - [ ] The source is read only.
  - [ ] The source test exists.
  - [ ] The copy is separate.
  - [ ] Comments stay hidden.
  - [ ] The grant ends at close.
  - [ ] The read limit is stated.
- **Test plan:** a task test, a comment test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no translation module exists.
- **Arabic and RTL:** The translator view supports right to left targets.

### PRM-1299 Partial sources

- **Parent / sub-features:** parent PRM-1298
- **What it does:** The owner can give a translator only some sections, and the rest is hidden.
- **Rules and edge cases:**
  - 1. A section list is chosen when the task is made.
  - 2. A hidden section is not sent to the translator.
  - 3. A test asserts that a hidden section is absent from the payload.
  - 4. The translated copy has gaps marked for hidden sections.
  - 5. A reorder of sections keeps the choice by id.
  - 6. The limits say that a gap shows that a section exists.
- **Data:** a section list.
- **API and events:** sections chosen event.
- **UI:** The picker.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298
- **Acceptance:**
  - [ ] Sections are chosen.
  - [ ] Hidden ones are not sent.
  - [ ] The test exists.
  - [ ] Gaps are marked.
  - [ ] Choice follows ids.
  - [ ] The gap limit is stated.
- **Test plan:** a section test, a reorder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1300 Machine help

- **Parent / sub-features:** parent PRM-1298
- **What it does:** A machine translation tool is used only if the owner allows, and the screen names the service.
- **Rules and edge cases:**
  - 1. The default is off.
  - 2. A service sees the source text sent to it.
  - 3. A test asserts that no text is sent when the setting is off.
  - 4. A vault item is never sent (ENC-1020 covers the assistant rule).
  - 5. The task page says where text goes.
  - 6. The limits say that a service may keep text.
- **Data:** a setting.
- **API and events:** machine used event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298, ENC-1020
- **Acceptance:**
  - [ ] The default is off.
  - [ ] The service is named.
  - [ ] The test exists.
  - [ ] Vault items are excluded.
  - [ ] The page says where text goes.
  - [ ] The keep limit is stated.
- **Test plan:** a setting test, a vault test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1301 Review of a translation

- **Parent / sub-features:** parent PRM-1298
- **What it does:** A reviewer can read both the source and the copy and comment, and cannot publish.
- **Rules and edge cases:**
  - 1. A reviewer role is read and comment on the pair.
  - 2. Publishing needs the owner.
  - 3. A test asserts that a reviewer cannot publish.
  - 4. A reviewer sees the translator's name.
  - 5. A comment is visible to the owner and the translator.
  - 6. The limits say that comments can mention the source's meaning.
- **Data:** a reviewer grant.
- **API and events:** review added event.
- **UI:** The review view.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298
- **Acceptance:**
  - [ ] A reviewer reads both.
  - [ ] Publishing needs the owner.
  - [ ] The test exists.
  - [ ] The translator's name shows.
  - [ ] Comments have two readers.
  - [ ] The meaning limit is stated.
- **Test plan:** a role test, a comment test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1302 Credit and rights

- **Parent / sub-features:** parent PRM-1298
- **What it does:** A translation records its translator, and a workspace sets who may reuse it.
- **Rules and edge cases:**
  - 1. The copy shows a translator line if the translator agrees.
  - 2. A reuse setting is one of workspace, group, or owner only.
  - 3. A test asserts that the default is owner only.
  - 4. A translator can ask to be removed from the credit.
  - 5. The record keeps the name as of the task.
  - 6. The limits say that law decides authorship.
- **Data:** a credit line.
- **API and events:** credit set event.
- **UI:** The credit field.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298, PRM-1130
- **Acceptance:**
  - [ ] A credit line is optional.
  - [ ] Reuse has three values.
  - [ ] The default test exists.
  - [ ] Removal can be asked.
  - [ ] The record keeps the name.
  - [ ] The law limit is stated.
- **Test plan:** a credit test, a reuse test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1303 An outside translator

- **Parent / sub-features:** parent PRM-1298
- **What it does:** An outside translator is a guest with a task grant and a time limit.
- **Rules and edge cases:**
  - 1. The guest follows guest rules (PRM-800).
  - 2. The grant ends at the due date plus 7 days, our number.
  - 3. A test asserts that the grant ends at that time.
  - 4. The guest sees no other item.
  - 5. The guest cannot invite others.
  - 6. The limits say that a guest can keep notes outside.
- **Data:** a guest grant.
- **API and events:** guest translator event.
- **UI:** The invite.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298, PRM-800
- **Acceptance:**
  - [ ] Guest rules apply.
  - [ ] The end is 7 days after due.
  - [ ] The test exists.
  - [ ] Only the task shows.
  - [ ] Guests cannot invite.
  - [ ] The notes limit is stated.
- **Test plan:** a guest test, a time test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1304 Keeping both versions in sync

- **Parent / sub-features:** parent PRM-1298
- **What it does:** A change to the source marks the copy as out of date and does not rewrite it.
- **Rules and edge cases:**
  - 1. A source change adds a marker on the changed section.
  - 2. The translator is told by the task.
  - 3. A test asserts that the copy text is unchanged by a source edit.
  - 4. A marker can be cleared by the translator.
  - 5. A source change in a hidden section is not shown to the translator.
  - 6. The limits say that a marker may be missed.
- **Data:** a stale marker.
- **API and events:** copy stale event.
- **UI:** The marker.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298, PRM-1299
- **Acceptance:**
  - [ ] Source edits mark the copy.
  - [ ] The translator is told.
  - [ ] The test exists.
  - [ ] Markers can be cleared.
  - [ ] Hidden changes are not shown.
  - [ ] The missed limit is stated.
- **Test plan:** a stale test, a hidden test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1305 What this cannot promise

- **Parent / sub-features:** parent PRM-1298
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A translator cannot unread a source.
  - 2. A translator cannot stop a service keeping text.
  - 3. A translator cannot prove authorship under law.
  - 4. A translator cannot hide that a section exists.
  - 5. A translator cannot stop notes taken outside.
  - 6. A translator cannot force a marker to be seen.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/translation.ts` (new).
- **Dependencies:** PRM-1298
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
