# 24.25 Exam data portability (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-242+). Anchors: export format (verified `anki-export.ts`), import parsers (verified `anki.ts`, `parseHubDeckJson`), schema tables (verified `examDates`, `courseExamAttempts`).

### ARE-242 Full exam data export

- **Parent / sub-features:** BAK-002.
- **What it does:** the learner exports all their exam data (profiles, exams, attempts, statistics) in one structured archive.
- **Rules and edge cases:**
  1. The archive contains Hub JSON files per exam plus a manifest listing contents and versions (ARE-210).
  2. Attempts export with their answers and audit trails (ARE-170); the export states this contains personal performance data.
  3. Teacher-side data (other members) never exports; only the learner's own.
  4. The archive opens with the BAK-003 import flow on any install.
- **Data:** Archive file format (documented in this spec).
- **API and events:** Export route.
- **UI:** Full export action.
- **Repo placement:** Exams area; export route.
- **Dependencies:** ARE-170, ARE-210, BAK-002, BAK-003.
- **Acceptance:**
  - [ ] An archive re-imports to an equivalent exam set (round-trip test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (formats verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content exports unchanged (ARB-005).

### ARE-243 Interop export for question banks

- **Parent / sub-features:** ARE-189.
- **What it does:** exams export in a plain documented question format (question, options, key, explanation per line-based text) for use outside the app.
- **Rules and edge cases:**
  1. The format is documented in-repo; no claims of conformance to external standards (`[unverified]` territory avoided deliberately).
  2. Rich formats (occlusion, oral) export their text parts with a note on what was dropped.
  3. The export names the app version that wrote it (ABT-001).
  4. Arabic text exports UTF-8 with BOM for spreadsheet compatibility (I18N-001 convention).
- **Data:** Interop file format (documented).
- **API and events:** Export route.
- **UI:** Interop export action.
- **Repo placement:** Exams area; export route.
- **Dependencies:** ABT-001, ARE-189, I18N-001.
- **Acceptance:**
  - [ ] A fixture exam round-trips through the documented format (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (export conventions).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** BOM and encoding rules are the Arabic-specific part.

### ARE-244 Moving exams between accounts

- **Parent / sub-features:** ARE-242.
- **What it does:** a learner moving to a new account carries exams via the full export; the import flow links it to the new account as fresh copies.
- **Rules and edge cases:**
  1. Imported exams get new ids; provenance (ARE-186) notes the move.
  2. Attempts import as history; scheduling-relevant state (card state) follows the card import rules (BAK-003).
  3. Shared exams the learner received stay tied to the old account; the flow says to re-request them.
  4. The old account's data follows PFL-006 deletion rules when closed.
- **Data:** Import batch rows with move metadata.
- **API and events:** Import route; account routes.
- **UI:** Move guidance in the import flow.
- **Repo placement:** Exams area; account settings.
- **Dependencies:** ARE-186, ARE-242, BAK-003, PFL-006.
- **Acceptance:**
  - [ ] A moved exam imports with new ids and intact history (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-245 Schema version negotiation on import

- **Parent / sub-features:** ARE-213.
- **What it does:** imports check the file's schema version and handle older files through the migration path (ARE-213); newer-than-app files refuse plainly.
- **Rules and edge cases:**
  1. Older files migrate with the same rules as app upgrades; the import reports what migrated.
  2. Newer files refuse with the required app version named and the update link (ABT-002).
  3. Version checks use the verified `compareVersions`.
  4. A refused import writes nothing.
- **Data:** File version fields; migration reports.
- **API and events:** Import route.
- **UI:** Import states.
- **Repo placement:** Import route; migrations (existing pattern).
- **Dependencies:** ABT-002, ARE-213, ARE-242.
- **Acceptance:**
  - [ ] A newer-version fixture refuses with zero writes (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (verified comparator).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-246 Printable exam paper export

- **Parent / sub-features:** ARE-155.
- **What it does:** an exam exports as a printable paper (questions only) plus a separate key sheet, for physical mock sessions.
- **Rules and edge cases:**
  1. Layout follows ARE-155 print rules; question numbering follows the assembly order with shuffle off (ARE-197).
  2. The key sheet prints separately by explicit choice, never in the same file by default.
  3. Fill-in and essay sections print with writing space sized by their mark weight (`proposal`).
  4. Arabic papers print RTL with correct shaping (ARB-005).
- **Data:** Print rendering (existing path).
- **API and events:** Export route.
- **UI:** Paper export sheet.
- **Repo placement:** Exams area; print path.
- **Dependencies:** ARE-155, ARE-197, ARB-005.
- **Acceptance:**
  - [ ] The key sheet is a separate file (unit test).
- **Test plan:** Unit; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL print correctness is the Arabic-specific requirement.

### ARE-247 Result slip export

- **Parent / sub-features:** ARE-246.
- **What it does:** a single-attempt result exports as a one-page slip: exam, date, score, section breakdown, audit reference.
- **Rules and edge cases:**
  1. The slip follows ARE-155 layout with the estimate disclaimer where model numbers appear (ARE-137).
  2. The audit reference is the attempt's trail id (ARE-170), printable and typeable.
  3. The slip never includes other learners' data or class aggregates.
  4. Slips render in the UI locale with RTL support (LAN-002).
- **Data:** Attempt rows; trail reference.
- **API and events:** Export route.
- **UI:** Slip action on the statistics page.
- **Repo placement:** Stats page; print path.
- **Dependencies:** ARE-137, ARE-149, ARE-155, ARE-170, LAN-002.
- **Acceptance:**
  - [ ] The slip contains only the learner's own attempt data (snapshot test).
- **Test plan:** Unit; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL slip layout is the Arabic-specific requirement.
