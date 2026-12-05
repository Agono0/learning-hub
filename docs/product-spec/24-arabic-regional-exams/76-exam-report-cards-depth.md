# 24.76 Exam report cards depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-564+). Anchors: results ARE-327, analytics ARE-308, retention ARE-476, normalization ARE-510.

### ARE-564 Term report composition

- **Parent / sub-features:** ARE-327.
- **What it does:** a term report card composes a learner's exam results per workspace term: subjects, scores, and the stated aggregation rules.
- **Rules and edge cases:**
  1. The card lists each exam with its raw score and any normalized figure labeled (ARE-510).
  2. The card header names the term, workspace and generation date.
  3. Missing exams list as not-taken, never as zero, stated.
  4. The card generates offline from local data.
  5. The composition rules document per workspace; the card states which rule set produced it.
- **Data:** Report card rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Report card view.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-327, ARE-457, ARE-510.
- **Acceptance:**
  - [ ] Composition correct (unit test).
  - [ ] Not-taken rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cards render in both locales.

### ARE-565 Teacher comments on report cards

- **Parent / sub-features:** ARE-564.
- **What it does:** teachers attach per-subject and overall comments; comments show their author and date.
- **Rules and edge cases:**
  1. Comments render as written; no editing after the card finalizes without a visible revision note.
  2. Comment length limits state in the editor.
  3. Comments exist in either locale; no translation is offered, stated.
  4. Learners see comments only on finalized cards.
  5. Comments include in the card's export.
- **Data:** Comment rows per card.
- **API and events:** Workspace routes.
- **UI:** Comment editor.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-564.
- **Acceptance:**
  - [ ] Revision marking (unit test).
  - [ ] Finalize gating (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Comments render bidi-safe.

### ARE-566 Card finalization and versioning

- **Parent / sub-features:** ARE-564.
- **What it does:** report cards finalize as snapshots; post-finalization changes create new versions with change lists.
- **Rules and edge cases:**
  1. Finalizing lists the card's contents for review before commit.
  2. Versions show their generation dates and the changes from the previous version.
  3. Learners see the latest version with version history available.
  4. The audit trail (ARE-170) logs finalization and revisions.
  5. Exports always carry the version stamp.
- **Data:** Card version rows.
- **API and events:** Workspace routes.
- **UI:** Finalization flow.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-170, ARE-564, ARE-565.
- **Acceptance:**
  - [ ] Snapshot immutability (unit test).
  - [ ] Change list accurate (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-567 Learner and guardian access

- **Parent / sub-features:** ARE-564.
- **What it does:** learners access their cards in results; guardian access where a workspace models it is a separate explicit grant, stated.
- **Rules and edge cases:**
  1. The card view states who can see it (learner, workspace teachers, granted guardians).
  2. Guardian grants record with scope (cards only) and revocation.
  3. No guardian sees anything beyond cards; the grant screen says so.
  4. The access list shows on the card itself.
  5. Revoking access takes effect on next sync, stated.
- **Data:** Access grant rows.
- **API and events:** Workspace routes.
- **UI:** Access display.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-289, ARE-564, LGL-002.
- **Acceptance:**
  - [ ] Scope enforcement (handler test).
  - [ ] Access list accurate (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-568 Report card export and print

- **Parent / sub-features:** ARE-564.
- **What it does:** cards export in the standard set plus a print layout; exports state their version and verification route where certificates link.
- **Rules and edge cases:**
  1. The print layout paginates per workspace templates with page numbering.
  2. Exports include the access list and version stamp.
  3. Linked certificates (ARE-486) print their verification ids.
  4. The export screen lists contents before generating.
  5. RTL print layout is test-covered.
- **Data:** Export files.
- **API and events:** Export paths.
- **UI:** Export flow.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-370, ARE-486, ARE-564, ARE-566.
- **Acceptance:**
  - [ ] Version stamp present (unit test).
  - [ ] RTL layout (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic cards print correctly.

### ARE-569 Report card retention

- **Parent / sub-features:** ARE-564.
- **What it does:** cards keep per workspace retention (ARE-479); learners' own copies persist in their archive independent of the workspace.
- **Rules and edge cases:**
  1. The retention window shows on the card.
  2. Learner copies survive leaving the workspace (ARE-478 rules).
  3. Workspace deletion of old cards never touches learner archives, stated.
  4. The card states what it is: an app-generated summary, not an official transcript.
  5. Expiry events log per ARE-472 rules.
- **Data:** Retention state per card.
- **API and events:** Workspace routes.
- **UI:** Retention display.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-472, ARE-478, ARE-479, ARE-564.
- **Acceptance:**
  - [ ] Learner copy persistence (handler test).
  - [ ] Honesty statement present (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
