# 12.70 History version verify

Repo facts checked at commit 37105ab against packages/core/src/share-channels/engine.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The engine stores a checksum per version; verify uses it.

### HIS-760 Version checksum check

- **Parent / sub-features:** parent HIS-001, children HIS-760.1 to HIS-760.2
- **What it does:** Verifies a stored version against its checksum.
- **Rules and edge cases:**
  1. Each version has a checksum, as in packages/core/src/share-channels/engine.ts.
  2. Verify recomputes the checksum and compares.
  3. A mismatch marks the version suspect.
  4. Suspect versions are never deleted by verify.
  5. Verify is read only.
  6. A test asserts that mismatch marks suspect.
- **Data:** suspect flag; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/history/versions/:id/verify`.
- **UI:** a verify action.
- **Repo placement:** `packages/core/src/history/verify.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Match passes.
  - [ ] Mismatch flagged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The engine stores a per-version checksum; no verify action exists.
- **Arabic and RTL:** None.

### HIS-761 Scheduled verify

- **Parent / sub-features:** parent HIS-760, children HIS-761.1 to HIS-761.2
- **What it does:** Checks versions in the background.
- **Rules and edge cases:**
  1. A background pass checks up to 200 versions per run, MAX_VERSIONS_PER_MANIFEST in the engine.
  2. A pass runs at most once per day (proposal).
  3. It pauses while the device is on battery saver.
  4. Progress is kept so a pass resumes.
  5. Results are listed in settings.
  6. A test asserts the 200 version cap.
- **Data:** progress row; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a results list.
- **Repo placement:** `packages/core/src/history/verify-schedule.ts` (new)
- **Dependencies:** HIS-760
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Resume works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] MAX_VERSIONS_PER_MANIFEST exists; no schedule.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-762 Suspect version handling

- **Parent / sub-features:** parent HIS-760, children HIS-762.1 to HIS-762.2
- **What it does:** States what the app does with a suspect version.
- **Rules and edge cases:**
  1. A suspect version cannot be restored without a warning.
  2. The app tries to fetch a good copy from the server.
  3. A good copy replaces the local one and clears the flag.
  4. With no good copy the version stays suspect.
  5. The member can delete a suspect version after confirm.
  6. A test asserts that restore warns.
- **Data:** none.
- **API and events:** none.
- **UI:** a warning dialog.
- **Repo placement:** `packages/core/src/history/suspect.ts` (new)
- **Dependencies:** HIS-760
- **Acceptance:**
  - [ ] Warn shown.
  - [ ] Good copy replaces.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No suspect handling exists.
- **Arabic and RTL:** Dialog text is translated.

### HIS-763 Checksum algorithm and change

- **Parent / sub-features:** parent HIS-760, children HIS-763.1 to HIS-763.2
- **What it does:** Pins the algorithm and how it changes.
- **Rules and edge cases:**
  1. The checksum algorithm is named in each version row.
  2. A new algorithm applies to new versions only.
  3. Old versions verify with their own algorithm.
  4. An unknown algorithm gives an unverifiable status, not suspect.
  5. Unverifiable versions are listed apart.
  6. A test asserts that unknown is not suspect.
- **Data:** algorithm column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a status label.
- **Repo placement:** `packages/core/src/history/checksum-algo.ts` (new)
- **Dependencies:** HIS-760
- **Acceptance:**
  - [ ] Own algorithm used.
  - [ ] Unknown separate.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No algorithm field exists.
- **Arabic and RTL:** None.

### HIS-764 Verify and large versions

- **Parent / sub-features:** parent HIS-760, children HIS-764.1 to HIS-764.2
- **What it does:** Keeps verify cheap.
- **Rules and edge cases:**
  1. A version with more than 100,000 nodes, MAX_CONTENT_NODES in the engine, is checked in chunks.
  2. Chunks are 10,000 nodes (proposal).
  3. Verify yields between chunks so the UI stays responsive.
  4. A cancel stops verify within one chunk.
  5. Partial results are not recorded as pass.
  6. A test asserts that partial results are not a pass.
- **Data:** none.
- **API and events:** none.
- **UI:** a cancel action.
- **Repo placement:** `packages/core/src/history/verify-chunks.ts` (new)
- **Dependencies:** HIS-760
- **Acceptance:**
  - [ ] Chunked.
  - [ ] Cancel works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] MAX_CONTENT_NODES exists; no chunked verify.
- **Arabic and RTL:** Counts use locale digits.

### HIS-765 Verify report

- **Parent / sub-features:** parent HIS-760, children HIS-765.1 to HIS-765.2
- **What it does:** Gives the owner a summary.
- **Rules and edge cases:**
  1. The report shows checked, passed, suspect and unverifiable counts.
  2. It lists the 50 oldest suspect versions.
  3. The report can be exported as a file.
  4. It holds no page content, only ids and times.
  5. Reports are kept 90 days (proposal).
  6. A test asserts that no content is in the report.
- **Data:** report rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/history/verify-reports`.
- **UI:** a report view.
- **Repo placement:** `packages/core/src/history/verify-report.ts` (new)
- **Dependencies:** HIS-760
- **Acceptance:**
  - [ ] Counts right.
  - [ ] No content.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No report exists.
- **Arabic and RTL:** The table order flips in RTL.
