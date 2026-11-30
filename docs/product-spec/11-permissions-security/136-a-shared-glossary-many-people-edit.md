# 11.136 A shared glossary many people edit

A glossary is edited by many hands and read by more. These entries say who may change a term and how changes are checked.

### PRM-1338 Editing is open, publishing is not

- **Parent / sub-features:** children PRM-1339, PRM-1340, PRM-1341, PRM-1345
- **What it does:** Members with the edit right propose changes to terms, and a steward publishes them.
- **Rules and edge cases:**
  - 1. A proposal is a draft linked to the term.
  - 2. The steward role is a grant on the glossary.
  - 3. A test asserts that a proposal does not change the published term.
  - 4. A proposal shows the author and a reason line.
  - 5. A steward cannot approve their own proposal.
  - 6. Rejected proposals are kept for 30 days, our number.
  - 7. The limits say that a published term is read by everyone with access.
- **Data:** a proposal row.
- **API and events:** term proposed event.
- **UI:** The proposal view.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1339, PRM-1340, PRM-1341, PRM-1345
- **Acceptance:**
  - [ ] Proposals are drafts.
  - [ ] Stewards are a grant.
  - [ ] The unchanged test exists.
  - [ ] Authors show.
  - [ ] Self approval is refused.
  - [ ] Rejected ones are kept 30 days.
  - [ ] The read limit is stated.
- **Test plan:** a proposal test, a self test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no glossary module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1339 A term has an audience

- **Parent / sub-features:** parent PRM-1338
- **What it does:** A term can be visible to the whole workspace or to one group, and a page shows it only to those who may read it.
- **Rules and edge cases:**
  - 1. The default is the glossary's audience.
  - 2. A term can narrow it.
  - 3. A test asserts that a narrowed term shows no text to others.
  - 4. A page that uses the term shows a plain word for others.
  - 5. A hover card follows the term's audience.
  - 6. The limits say that a plain word can still show the topic.
- **Data:** an audience per term.
- **API and events:** term audience changed event.
- **UI:** The term editor.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338, PRM-1106
- **Acceptance:**
  - [ ] The default is the glossary's.
  - [ ] A term can narrow.
  - [ ] The test exists.
  - [ ] Others see a plain word.
  - [ ] Hover follows the audience.
  - [ ] The topic limit is stated.
- **Test plan:** an audience test, a hover test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1340 History of a term

- **Parent / sub-features:** parent PRM-1338
- **What it does:** Each term keeps a short history of changes with authors, readable by stewards.
- **Rules and edge cases:**
  - 1. A change records who and when.
  - 2. History holds the previous text.
  - 3. A test asserts that history is readable by stewards only.
  - 4. A steward can restore a version.
  - 5. A removal replaces text with a marker.
  - 6. The limits say that the history shows what was said before (PRM-1202 covers the rule).
- **Data:** a version list.
- **API and events:** term restored event.
- **UI:** The history panel.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338, PRM-1202
- **Acceptance:**
  - [ ] Changes record who.
  - [ ] History holds text.
  - [ ] The test exists.
  - [ ] Restore exists.
  - [ ] Removal leaves a marker.
  - [ ] The history limit is stated.
- **Test plan:** a history test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1341 Translations of a term

- **Parent / sub-features:** parent PRM-1338
- **What it does:** Each language version of a term has its own proposals and is published by a steward of that language.
- **Rules and edge cases:**
  - 1. A steward is per language.
  - 2. A term can exist in one language only.
  - 3. A test asserts that a steward of one language cannot publish another.
  - 4. A missing language shows the main one.
  - 5. A translation follows the term's audience.
  - 6. The limits say that translations can drift.
- **Data:** a language per version.
- **API and events:** term translated event.
- **UI:** The language tab.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338, PRM-1339
- **Acceptance:**
  - [ ] Stewards are per language.
  - [ ] A term can be single language.
  - [ ] The test exists.
  - [ ] Missing languages fall back.
  - [ ] The audience is shared.
  - [ ] The drift limit is stated.
- **Test plan:** a language test, a fallback test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Arabic terms show with their own direction.

### PRM-1342 Linking pages to terms

- **Parent / sub-features:** parent PRM-1338
- **What it does:** A page that links a term follows the term live, and a locked term shows a plain word.
- **Rules and edge cases:**
  - 1. A link holds the term id.
  - 2. A renamed term updates the link.
  - 3. A test asserts that a link does not reveal a locked term's name.
  - 4. A removed term shows a marker.
  - 5. A page owner is told when a linked term is removed.
  - 6. The limits say that a plain word still tells the reader something exists.
- **Data:** a link by id.
- **API and events:** term linked event.
- **UI:** The term chip.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338, PRM-1339
- **Acceptance:**
  - [ ] Links hold ids.
  - [ ] Renames update links.
  - [ ] The test exists.
  - [ ] Removals show a marker.
  - [ ] Owners are told.
  - [ ] The exists limit is stated.
- **Test plan:** a link test, a marker test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1343 Imports

- **Parent / sub-features:** parent PRM-1338
- **What it does:** Importing a term list creates proposals and not published terms.
- **Rules and edge cases:**
  - 1. Each row becomes a proposal.
  - 2. A file over 5,000 rows is refused, our number.
  - 3. A test asserts that an import publishes nothing.
  - 4. A row with a bad field is listed and skipped.
  - 5. A steward can approve all with a confirm.
  - 6. The limits say that a large import can flood stewards.
- **Data:** none.
- **API and events:** glossary imported event.
- **UI:** The import preview.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338
- **Acceptance:**
  - [ ] Rows become proposals.
  - [ ] The cap is 5,000.
  - [ ] The test exists.
  - [ ] Bad rows are listed.
  - [ ] Approve all needs a confirm.
  - [ ] The flood limit is stated.
- **Test plan:** an import test, a bad row test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1344 Reports on use

- **Parent / sub-features:** parent PRM-1338
- **What it does:** A report shows which terms are used and how often, with no page titles.
- **Rules and edge cases:**
  - 1. A report shows counts by term.
  - 2. A report shows no title or text of pages.
  - 3. A test asserts that no page title appears.
  - 4. A small count under three shows a few.
  - 5. The report is read by stewards.
  - 6. The limits say that a count can show interest in a topic.
- **Data:** a counts table.
- **API and events:** report viewed event.
- **UI:** The report.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338
- **Acceptance:**
  - [ ] Reports show counts.
  - [ ] No titles appear.
  - [ ] The test exists.
  - [ ] Small counts show a few.
  - [ ] Stewards read it.
  - [ ] The interest limit is stated.
- **Test plan:** a count test, a title test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1345 What this cannot promise

- **Parent / sub-features:** parent PRM-1338
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A glossary cannot hide a topic from a plain word.
  - 2. A glossary cannot stop drift in translations.
  - 3. A glossary cannot hide a history from stewards.
  - 4. A glossary cannot prevent a flood of proposals.
  - 5. A glossary cannot recall a published term read.
  - 6. A glossary cannot hide interest shown by counts.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/glossary.ts` (new).
- **Dependencies:** PRM-1338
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
