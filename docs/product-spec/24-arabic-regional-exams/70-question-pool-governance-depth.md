# 24.70 Question pool governance depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-528+). Anchors: bank ARE-375, library ARE-440, feedback loops ARE-499, versioning ARE-378.

### ARE-528 Pool curation cycles

- **Parent / sub-features:** ARE-375.
- **What it does:** workspaces run curation cycles: periodic review passes over the bank with per-question keep/revise/retire decisions.
- **Rules and edge cases:**
  1. A cycle defines its scope (topics, age, issue counts) and its reviewer set.
  2. Decisions record per question with reasons.
  3. Retire archives the question (ARE-474 rules); live exams keep their pinned versions, stated.
  4. Cycle progress shows counts reviewed versus scoped.
  5. Cycles run offline from the synced bank snapshot.
- **Data:** Cycle rows; decision rows.
- **API and events:** Workspace routes.
- **UI:** Curation flow.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-375, ARE-474, ARE-499.
- **Acceptance:**
  - [ ] Decision recording (handler test).
  - [ ] Pinned versions unaffected (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-529 Duplicate detection aid

- **Parent / sub-features:** ARE-528.
- **What it does:** the bank lists likely duplicate questions by text similarity with a merge flow.
- **Rules and edge cases:**
  1. Similarity is an aid; every merge is a human decision, stated.
  2. The merge flow shows both questions side by side with usage counts.
  3. Merging keeps one canonical question and re-points references; the log records the merge.
  4. The aid states its method (text similarity) and its limits (it misses reworded duplicates).
  5. Merged-away questions stay in history (ARE-378).
- **Data:** Duplicate candidate rows; merge log.
- **API and events:** Workspace routes.
- **UI:** Duplicate review.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-375, ARE-378, ARE-528.
- **Acceptance:**
  - [ ] Re-pointing correct (integration test).
  - [ ] Merge logged (handler test).
- **Test plan:** Integration; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Similarity runs on normalized text (SRH-002).

### ARE-530 Pool health dashboard

- **Parent / sub-features:** ARE-528.
- **What it does:** a dashboard shows bank health: topic coverage versus active blueprints, question age distribution, open issue counts.
- **Rules and edge cases:**
  1. Coverage uses blueprint needs (ARE-465) and states the blueprints considered.
  2. Age distribution buckets questions by last review date.
  3. Open issues link the feedback inbox (ARE-499).
  4. The dashboard states what it does not measure (question quality beyond signals).
  5. All figures compute from bank and report rows; no separate tracking.
- **Data:** Computed dashboard values.
- **API and events:** Workspace routes; analytics.
- **UI:** Pool dashboard.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-375, ARE-465, ARE-499, ARE-528.
- **Acceptance:**
  - [ ] Coverage math (unit test).
  - [ ] Limits stated (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-531 Authorship and attribution in the pool

- **Parent / sub-features:** ARE-528.
- **What it does:** bank questions carry author attribution and a change log; imports attribute their source where known.
- **Rules and edge cases:**
  1. Attribution shows in the question's detail view.
  2. Imported questions (ARE-373) carry source labels from the import.
  3. Bulk edits log the editor per change set.
  4. Attribution never displays to learners taking exams.
  5. Shared pools (ARE-340) carry attribution through shares.
- **Data:** Attribution fields on question rows.
- **API and events:** Workspace routes.
- **UI:** Attribution display.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-340, ARE-373, ARE-375.
- **Acceptance:**
  - [ ] Attribution survives share (integration test).
  - [ ] Learner-facing absence (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names render as entered.

### ARE-532 Retirement and archive policy

- **Parent / sub-features:** ARE-528.
- **What it does:** retired questions move to a pool archive, restorable, excluded from new assemblies but visible in history.
- **Rules and edge cases:**
  1. Assemblies (ARE-463) never draw retired questions; the constraint is test-covered.
  2. The archive lists with retirement reasons and dates.
  3. Restore returns the question to active status, logged.
  4. Exams that used the question keep it with a retired-in-bank marker.
  5. The policy states retired content deletes only through workspace data management (ARE-479).
- **Data:** Archive state on question rows.
- **API and events:** Workspace routes.
- **UI:** Pool archive.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-463, ARE-474, ARE-479, ARE-528.
- **Acceptance:**
  - [ ] Assembly exclusion (unit test).
  - [ ] Restore logged (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-533 Pool export governance

- **Parent / sub-features:** ARE-528.
- **What it does:** pool exports state their audience rules: workspace-internal exports versus channel publication, with per-export records.
- **Rules and edge cases:**
  1. Exports list their scope (topics, counts) before generating.
  2. Channel publication follows ARE-341 checks; internal exports skip them, stated.
  3. Export records keep what was exported when, for audit (ARE-170).
  4. Exports never include attempt or issue data, question content only, stated.
  5. Attribution (ARE-531) carries into exports.
- **Data:** Export record rows.
- **API and events:** Workspace routes; share routes.
- **UI:** Pool export flow.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-340, ARE-341, ARE-531.
- **Acceptance:**
  - [ ] No attempt data in export (unit test).
  - [ ] Record written (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
