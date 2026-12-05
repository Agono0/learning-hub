# 24.33 Teacher onboarding (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-294+). Anchors: starter catalog (verified `starter-catalog.ts`), teacher board ARE-216 block, share modules (verified).

### ARE-294 Teacher quick-start path

- **Parent / sub-features:** FRO-007.
- **What it does:** a teacher's first run offers a teaching path: create workspace, build or import an exam, invite members, in that order with skippable steps.
- **Rules and edge cases:**
  1. Each step shows its estimated time honestly (minutes, no fake precision).
  2. Skipping any step leaves a persistent entry point on the teacher board (ARE-216).
  3. The path ends at a working exam ready to distribute (ARE-193), not at a marketing page.
  4. The path appears once; replay lives in help (HLP-001).
- **Data:** Path progress rows per device.
- **API and events:** Workspace routes; exam routes.
- **UI:** Quick-start flow.
- **Repo placement:** Workspaces; first-run.
- **Dependencies:** ARE-193, ARE-216, FRO-007, HLP-001.
- **Acceptance:**
  - [ ] Every skipped step has a reachable entry point (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flow strings are catalog entries.

### ARE-295 Sample class with demo data

- **Parent / sub-features:** ARE-294.
- **What it does:** teachers explore with a sample workspace: 5 demo members (`proposal`), a demo exam, demo attempts, all clearly marked and removable in one action.
- **Rules and edge cases:**
  1. Demo data is marked everywhere it appears, including exports (ARE-252).
  2. The cleanup action (FRO-006 mechanism) removes every demo row and reports counts.
  3. Demo members never notify, sync out, or appear to real users.
  4. Installing the sample is one tap from the quick-start path.
- **Data:** Demo rows with provenance flags.
- **API and events:** Seed route (existing catalog pattern).
- **UI:** Sample install; cleanup.
- **Repo placement:** Workspaces; starter catalog.
- **Dependencies:** ARE-252, ARE-294, FRO-006.
- **Acceptance:**
  - [ ] Cleanup removes all flagged rows (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (catalog verified).
- **Baseline:** [~] seed infra exists; [ ] demo class.
- **Arabic and RTL:** Demo names render bidi-safe and are obviously fictional.

### ARE-296 Member invite flows

- **Parent / sub-features:** ARE-193.
- **What it does:** teachers invite members by link (ARE-191) or by account handle; both flows show the scope statement (ARE-289) the member will see.
- **Rules and edge cases:**
  1. The invite previews exactly what the member sees before accepting.
  2. Link invites show expiry and use count (WSH-002 rules).
  3. Handle invites validate the account exists before sending, with a plain not-found state.
  4. Invite states list on the distribution screen (ARE-193).
- **Data:** Invite rows.
- **API and events:** Share routes (existing).
- **UI:** Invite flows; state list.
- **Repo placement:** Workspaces; share area.
- **Dependencies:** ARE-191, ARE-193, ARE-289, WSH-002.
- **Acceptance:**
  - [ ] An invalid handle returns the plain state (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-297 Grading walkthrough

- **Parent / sub-features:** ARE-217.
- **What it does:** the first time a teacher opens the grading queue, an interactive walkthrough grades one demo answer end to end.
- **Rules and edge cases:**
  1. The walkthrough uses the demo class (ARE-295) or a built-in fixture when no demo exists.
  2. It covers rubric grading (ARE-177), comments (ARE-274) and publish.
  3. It is replayable from help (HLP-004 area).
  4. Nothing graded in the walkthrough persists as real data.
- **Data:** Walkthrough state per device.
- **API and events:** Grading routes (fixture mode).
- **UI:** Walkthrough overlay.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-177, ARE-217, ARE-274, ARE-295.
- **Acceptance:**
  - [ ] The walkthrough leaves no real grade rows (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Walkthrough strings are catalog entries.

### ARE-298 Teacher terminology presets

- **Parent / sub-features:** ARE-150.
- **What it does:** the teacher picks the vocabulary the workspace uses: marks versus grades, class versus group, per region choice.
- **Rules and edge cases:**
  1. The preset changes display strings in the teacher's surfaces; members' surfaces follow their own locale.
  2. Presets are proposals (`[unverified]`) and editable per term.
  3. Custom terms stay within the workspace.
  4. The choice never affects grading models or data.
- **Data:** Term rows per workspace.
- **API and events:** Workspace routes.
- **UI:** Terminology picker.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-150, ARE-216.
- **Acceptance:**
  - [ ] A renamed term renders in the board fixture (UI test).
- **Test plan:** UI; unit.
- **Sources:** No fetched sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic term variants are part of the preset.

### ARE-299 Teacher checklist on the board

- **Parent / sub-features:** ARE-216.
- **What it does:** new teachers see a checklist on the board: exam built, members invited, first submissions graded; it dismisses per item or entirely.
- **Rules and edge cases:**
  1. Items complete from real state, not clicks; a checked item links its screen.
  2. Dismissing the checklist is permanent for the workspace.
  3. The checklist never blocks any board action.
  4. Items render in the teacher's locale.
- **Data:** Checklist state rows.
- **API and events:** Board route.
- **UI:** Checklist card.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-216, ARE-217, ARE-296.
- **Acceptance:**
  - [ ] Items check from fixture state changes (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Checklist strings are catalog entries.

### ARE-300 Teacher help collection

- **Parent / sub-features:** HLP-001.
- **What it does:** the help center carries a teacher collection: distribution, grading, disputes, offline classrooms, linked from the board.
- **Rules and edge cases:**
  1. Articles mirror the flows exactly and version with the app (HLP-001 rules).
  2. The collection link sits on the board header (ARE-216).
  3. Articles list their related entries (ARE-193, ARE-217, ARE-276 block) for depth.
  4. The collection renders offline.
- **Data:** Help catalog entries.
- **API and events:** Local content.
- **UI:** Teacher collection.
- **Repo placement:** Help center; teacher board.
- **Dependencies:** ARE-193, ARE-216, ARE-217, ARE-276, HLP-001.
- **Acceptance:**
  - [ ] The collection renders fully offline (manual check).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic articles are part of TWF.
