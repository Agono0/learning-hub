# 14.84 Hidden fields from the link

**Status:** reachable - `packages/core/src/forms/hidden-fields.ts` exists and the import graph reaches it; `packages/core/tests/forms-hidden-fields.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns tracking context that arrives with the link: named URL parameters that land in the response without the respondent seeing a field. Prefill of visible fields is FFM-004's family; the response record is FRS-001's family; analytics is 09's family.

Read in the tree before writing:

- FFM-004 prefills visible answers from the link, with the respondent seeing and able to change them. A hidden field is different: the respondent never sees it, so the rules about what may ride invisibly are the whole file.

### HDF-001 The owner declares hidden fields by name, and matching URL parameters land in the response as data, never as answers

- **Parent / sub-features:** root of 14.84, beside FFM-004. Children HDF-002 (the honesty rules), HDF-003 (display and export).
- **What it does:** The owner lists named hidden fields on the form; a link carrying `?source=newsletter` stores `source: newsletter` on the response under a separate hidden-fields section, never in the answers.
- **Rules and edge cases:**
  - 1. Only declared names are captured: undeclared parameters are dropped, because harvesting every parameter a marketing tool appends (click ids, session tokens, personal trackers) is a data-collection accident with a UI.
  - 2. Hidden values store in their own section of the response payload, never in the answers map, because a "question" the respondent never saw must never read as one in the inbox, the summary or the export.
  - 3. Values are plain text with a stated length cap, and anything longer is truncated and marked, because a URL parameter is unbounded attacker-controlled input until proven short.
  - 4. Hidden fields never feed prefill, logic, or required checks, per the no-invisible-steering rule, because a form that behaves differently based on invisible data is a form gaslighting its respondent.
  - 5. Automation conditions may read hidden fields as data with the fact stated in the condition, because routing newsletter responses to a list is the legitimate point, and the automation family's transparency rule covers the how.
  - 6. A test submits with declared, undeclared and oversized parameters and asserts capture, drop and truncation.
- **Data:** the response payload gains a hidden-fields map; declared names live on the form schema; no new table.
- **API and events:** the public submit path; the form settings write path.
- **UI:** the hidden-fields editor in form settings.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-001, FFM-004, FRS-005.
- **Acceptance:**
  - [x] Declared names only. (Core module `packages/core/src/forms/hidden-fields.ts`, tests in `packages/core/tests/forms-hidden-fields.test.ts`; not yet wired into the public submit path.)
  - [x] Separate from answers. (`splitResponsePayload` keeps captured values in their own `hidden` map; the answers object is copied, never extended.)
  - [~] Capped, no steering. Capped: length cap and truncation are tested. No steering: not tested and not enforced yet; the wiring that would let hidden values reach prefill, logic or required checks does not exist, so this stays open until a test covers it.
- **Test plan:** a capture-drop-truncate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden fields existed before HDF-001; FFM-004 covers visible prefill only.
- **Arabic and RTL:** The settings copy is translated; values pass through as given.

### HDF-002 The respondent is told that context rides with the link, and the owner is told what the form collects

- **Parent / sub-features:** HDF-001. Children HDF-002.1 (the respondent's notice), HDF-002.2 (the owner's notice).
- **What it does:** A form with declared hidden fields shows one plain line on its footer ("this form records how you arrived"); the editor states what is captured and why it is declared.
- **Rules and edge cases:**
  - 1. The footer line is automatic whenever hidden fields are declared, not an owner option, because invisible collection with no notice is the pattern privacy law exists to punish, and we are not shipping it as a convenience.
  - 2. The line names the fact, not the values: "this form records how you arrived", because listing values is a privacy leak in the opposite direction and naming nothing is no notice at all.
  - 3. The editor's own line states that only declared names are captured and that values are never shown as answers, because the owner configuring invisible fields deserves the same plainness we demand toward respondents.
  - 4. The privacy text of the hosted form page (the legal family's) mentions hidden fields when declared, generated from the declaration, because a privacy note that must be hand-synced to the settings is a note that lies within a month.
  - 5. A test declares fields and asserts the footer line and the generated privacy mention.
- **Data:** no new storage; the notices derive from the declaration.
- **API and events:** none.
- **UI:** the footer line, the editor line, the privacy text.
- **Repo placement:** the form renderer and the privacy page, tests (`new`).
- **Dependencies:** HDF-001, FRS-006, LGL-001.
- **Acceptance:**
  - [ ] Automatic respondent notice.
  - [ ] Owner notice in the editor.
  - [ ] Privacy text generated from the declaration.
- **Test plan:** a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden-field notices exist.
- **Arabic and RTL:** The notices are translated.

### HDF-003 Hidden values show in the inbox in their own section and export as their own columns, always labeled as link data

- **Parent / sub-features:** HDF-001. Children HDF-003.1 (the inbox), HDF-003.2 (the export).
- **What it does:** The response view shows hidden fields under a "from the link" heading below the answers; export writes one column per declared field with a stated header prefix.
- **Rules and edge cases:**
  - 1. The section is visually separate from answers and labeled, per HDF-001 rule 2, because the inbox is where the owner learns to trust what a response says.
  - 2. Export headers carry the stated prefix (the field name prefixed as link data), stable across locales per the export family's header rule (FRS-007), because a bare `source` column invites a join collision with an answer named the same.
  - 3. Undeclared or truncated values never appear anywhere, per HDF-001 rules 1 and 3, because the capture rules are meaningless if the display routes around them.
  - 4. The summary view excludes hidden fields from per-question charts and offers a plain count-by-value for each declared field, because knowing "which link brought responses" is the feature, and a chart type parade is not.
  - 5. A test exports a form with an answer and a hidden field sharing a name and asserts the prefixed disambiguation.
- **Data:** no new storage.
- **API and events:** the read, summary and export paths.
- **UI:** the inbox section, the summary counts, the export columns.
- **Repo placement:** the response views and export shaping beside FRS-007, tests (`new`).
- **Dependencies:** HDF-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] Separate labeled section.
  - [ ] Prefixed stable export headers.
  - [ ] Summary counts per declared field.
- **Test plan:** a name-collision export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden-field display or export exists.
- **Arabic and RTL:** The section heading is translated; headers stay stable.
