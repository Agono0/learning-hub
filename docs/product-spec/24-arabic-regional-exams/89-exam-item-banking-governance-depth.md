# 24.89 Exam item banking governance depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-642+). Anchors: question pools ARE-70-file, editor ARE-419, exam packages ARE-522, audit ARE-170.

### ARE-642 Item bank structure

- **Parent / sub-features:** ARE-522.
- **What it does:** a workspace item bank holds reusable questions with metadata (topics, difficulty, history); banks organize by workspace-defined collections.
- **Rules and edge cases:**
  1. Items carry topic tags, difficulty labels and usage counts; all metadata is workspace-authored.
  2. Collections are named subsets; an item can belong to many collections.
  3. Difficulty labels are workspace-relative markers, never calibrated claims, stated.
  4. The bank tracks which exams used each item and when (usage history).
  5. Banks are workspace-scoped; sharing happens through exam packages (ARE-522) as copies.
- **Data:** Item rows with metadata; collection refs.
- **API and events:** Workspace routes; exam routes.
- **UI:** Bank surfaces.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-170, ARE-289, ARE-522.
- **Acceptance:**
  - [ ] Usage history recording (handler test).
  - [ ] Copy-on-share (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Item content is author content, any language; metadata labels localize.

### ARE-643 Item exposure tracking

- **Parent / sub-features:** ARE-642.
- **What it does:** the bank tracks item exposure (how often an item appeared, to how many learners) so teachers can rotate overexposed items.
- **Rules and edge cases:**
  1. Exposure counts aggregate; per-learner exposure lists are visible to the teacher only as counts, not named rows, per ARE-585.
  2. The bank flags items over a workspace-set exposure threshold with a rotate suggestion.
  3. Exposure data includes practice sessions (ARE-632) as a separate count, labeled.
  4. The model documents that exposure is a heuristic, not a leak detection.
  5. Exposure counts export with the bank as aggregates.
- **Data:** Exposure counters per item.
- **API and events:** Workspace routes.
- **UI:** Exposure flags.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-585, ARE-632, ARE-642.
- **Acceptance:**
  - [ ] Aggregate-only exposure (handler test).
  - [ ] Threshold flag (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-644 Item review workflow

- **Parent / sub-features:** ARE-642.
- **What it does:** items can pass through a review workflow (draft, in review, approved, retired) with reviewer notes; states are workspace-visible.
- **Rules and edge cases:**
  1. States are fixed (draft, in review, approved, retired); transitions log with actor and time (ARE-170).
  2. Reviewer notes attach per transition; notes are workspace content.
  3. Only approved items can enter published exams; draft items work in practice sessions, marked.
  4. Retired items stay in historical exams untouched (ARE-378 immutability).
  5. The workflow is optional per workspace; small workspaces can run all-approved, stated.
- **Data:** Item state rows with transition log.
- **API and events:** Workspace routes.
- **UI:** Review workflow surfaces.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-170, ARE-378, ARE-642.
- **Acceptance:**
  - [ ] Transition logging (handler test).
  - [ ] Published-exam gating (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State labels localize.

### ARE-645 Item statistics quality gates

- **Parent / sub-features:** ARE-642.
- **What it does:** the bank computes item statistics (difficulty index, discrimination hint) from attempt data, labeled as descriptive heuristics with minimum sample sizes.
- **Rules and edge cases:**
  1. Statistics render only past the workspace's minimum sample threshold (default 30 attempts `proposal`), labeled with the sample size.
  2. Labels state these are descriptive heuristics, not psychometric validation, in plain words.
  3. Statistics never expose per-learner data (ARE-585).
  4. Suppressed statistics (small samples) show as suppressed, never interpolated.
  5. The computation method documents in help with its limits.
- **Data:** Aggregate statistics per item.
- **API and events:** Workspace routes.
- **UI:** Item statistics surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-462, ARE-585, ARE-642, ARE-643.
- **Acceptance:**
  - [ ] Threshold enforcement (unit test).
  - [ ] Suppression rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; no external psychometric sources used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-646 Bank import and deduplication

- **Parent / sub-features:** ARE-642.
- **What it does:** importing items (from packages or files) runs a deduplication pass by content fingerprint; duplicates list for the teacher's decision.
- **Rules and edge cases:**
  1. Fingerprints compute from normalized content (whitespace and case normalized); the normalization rules document.
  2. Detected duplicates list side by side; the teacher chooses keep-both, replace or skip per item.
  3. Import never auto-merges, stated.
  4. The import report lists added, replaced, skipped counts.
  5. Imported items enter as drafts (ARE-644) where the workflow is enabled.
- **Data:** Import run rows.
- **API and events:** Workspace routes.
- **UI:** Import review surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-522, ARE-642, ARE-644.
- **Acceptance:**
  - [ ] No auto-merge (handler test).
  - [ ] Report counts accurate (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Normalization handles Arabic content per ARE-018 pattern.

### ARE-647 Bank roles and authorship

- **Parent / sub-features:** ARE-642.
- **What it does:** item authorship records per item; workspace roles govern who can author, review and publish items.
- **Rules and edge cases:**
  1. Authorship displays on the item with the author's workspace name.
  2. Role rules map to workspace roles (ARE-289); the mapping is workspace-configurable within documented bounds.
  3. Author names never show to learners on exam surfaces, stated.
  4. Author attribution exports with the bank for the workspace's own records.
  5. Removing a member keeps their authored items with an archived-author marker.
- **Data:** Authorship rows.
- **API and events:** Workspace routes.
- **UI:** Authorship displays.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-289, ARE-642, ARE-644.
- **Acceptance:**
  - [ ] Learner-side hiding (handler test).
  - [ ] Archived-author marker (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Author names render per workspace locale.
