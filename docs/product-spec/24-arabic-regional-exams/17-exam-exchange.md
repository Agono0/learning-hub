# 24.17 Exam exchange between learners (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-189+). Anchors: `packages/core/src/share.ts` and `packages/core/src/share-channels/` (verified to exist), `packages/db/src/share-channel-sync.ts` (verified to exist). No marketplace, no payments: exchange is user-to-user only.

### ARE-189 Export an exam as a file

- **Parent / sub-features:** BAK-001.
- **What it does:** a whole exam (profile, sections, questions, rubrics) exports as one Hub JSON file for sharing out of band.
- **Rules and edge cases:**
  1. The file carries the exam content and provenance (ARE-186); attempts, grades and learner data never export.
  2. Media embeds or references per the BAK-002 scope choice; the summary lists what is inside before writing.
  3. The file header names the exam, author alias (when the author set one) and export time.
  4. The export states that answer keys travel with the file, so the sharer chooses deliberately.
- **Data:** Export file (existing JSON schema concept).
- **API and events:** Export route.
- **UI:** Export sheet with contents summary.
- **Repo placement:** Exams area; export route.
- **Dependencies:** ARE-186, BAK-001, BAK-002.
- **Acceptance:**
  - [ ] The file round-trips through import with zero content loss (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (export format verified).
- **Baseline:** [~] deck JSON exists; [ ] exam packaging.
- **Arabic and RTL:** Arabic content exports unchanged (ARB-005).

### ARE-190 Import a shared exam file

- **Parent / sub-features:** ARE-189.
- **What it does:** receiving learners import the file as their own copy: new exam, their own attempts, no link back to the author.
- **Rules and edge cases:**
  1. The import validates the schema and shows the contents summary before writing anything.
  2. Imported exams land unpublished (ARE-127 draft state) for review before use.
  3. Provenance shows source type file import (ARE-186) with the original header.
  4. Corrupt or wrong-version files fail with a plain reason and nothing written.
- **Data:** Import batch rows; exam rows.
- **API and events:** Import route.
- **UI:** Import flow; summary.
- **Repo placement:** Exams area; import route.
- **Dependencies:** ARE-127, ARE-186, ARE-189.
- **Acceptance:**
  - [ ] A corrupt file leaves zero rows (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (parsers verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Summary strings are catalog entries.

### ARE-191 Share link for a live exam

- **Parent / sub-features:** ARE-008.
- **What it does:** a teacher generates a link that adds the exam to a member's account as a tracked copy through the existing share channels (verified modules).
- **Rules and edge cases:**
  1. Links carry an expiry chosen at creation (7 or 30 days, `proposal`) and a use limit (one per account).
  2. Opening a link shows what will be added and who shared it before accepting.
  3. Revoking the link stops new accepts; existing copies stay.
  4. Tracked copies receive updates per ARE-192; unlinking converts to a plain copy.
- **Data:** Share link rows. New migration, number assigned at implementation.
- **API and events:** Share routes (existing channels).
- **UI:** Link creation sheet; accept screen.
- **Repo placement:** Share area; `share-channels/` (existing).
- **Dependencies:** ARE-008, ARE-192.
- **Acceptance:**
  - [ ] An expired link refuses with the plain reason (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [~] share channels exist; [ ] exam links.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-192 Update propagation to shared copies

- **Parent / sub-features:** ARE-191.
- **What it does:** when the author publishes a new version of a shared exam, tracked copies get an update notice with a diff summary.
- **Rules and edge cases:**
  1. The notice summarizes changes by class (questions added, changed, removed; rubric changes), never full content diffs.
  2. Accepting the update applies it; declining keeps the current version and marks the copy stale.
  3. Attempts in progress always finish on the version they started (ARE-020 rule).
  4. The author's identity shows as the alias from ARE-189, never contact details.
- **Data:** Version rows; notice rows.
- **API and events:** Share routes; exam routes.
- **UI:** Update notice; version line.
- **Repo placement:** Share area; exams area.
- **Dependencies:** ARE-020, ARE-191.
- **Acceptance:**
  - [ ] A declined update leaves the copy functional (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.

### ARE-193 Class distribution mode

- **Parent / sub-features:** ARE-191.
- **What it does:** a teacher distributes an exam to a whole workspace at once, with per-member copies and aggregated results (ARE-038).
- **Rules and edge cases:**
  1. Distribution lists the members and their accept states; unaccepted copies can be reminded once.
  2. Members who join the workspace later see the pending distribution.
  3. The teacher retracts undistributed copies; accepted copies follow ARE-194.
  4. Distribution never auto-starts exams; members start from their own exam row.
- **Data:** Distribution rows. New migration, number assigned at implementation.
- **API and events:** Share routes; workspace routes.
- **UI:** Distribution sheet; member states.
- **Repo placement:** Share area; workspaces.
- **Dependencies:** ARE-008, ARE-038, ARE-191, ARE-194.
- **Acceptance:**
  - [ ] A late joiner sees the pending distribution (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-194 Retracting a shared exam

- **Parent / sub-features:** ARE-191.
- **What it does:** the author retracts a shared exam: tracked copies freeze, show the retraction, and the member chooses to keep a plain copy or delete.
- **Rules and edge cases:**
  1. Retraction freezes updates and grading backflow immediately.
  2. The member's choice screen explains both options; keeping converts to an untracked copy with provenance intact.
  3. Completed attempts and their audit trails (ARE-170) survive either choice.
  4. The author sees counts of kept versus deleted copies, never which member did what.
- **Data:** Retraction rows; copy state.
- **API and events:** Share routes.
- **UI:** Retraction notice; choice screen.
- **Repo placement:** Share area; exams area.
- **Dependencies:** ARE-170, ARE-186, ARE-191.
- **Acceptance:**
  - [ ] Kept copies retain full history (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-195 Author credit and attribution line

- **Parent / sub-features:** ARE-189.
- **What it does:** shared exams carry an optional credit line set by the author, shown on the exam and in exports.
- **Rules and edge cases:**
  1. The credit line is free text (name, school, alias); the author changes or removes it anytime, updates propagate with ARE-192.
  2. Removing credit is allowed; the exam then shows no attribution.
  3. The credit line never includes contact details or links in tracked copies.
  4. Exports (ARE-149, ARE-189) include the credit line when present.
- **Data:** Credit field on the exam.
- **API and events:** Exam routes; share routes.
- **UI:** Credit field; display line.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-149, ARE-189, ARE-192.
- **Acceptance:**
  - [ ] A credit change reaches tracked copies on their next update (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Credit text renders bidi-safe (ARB-003).
