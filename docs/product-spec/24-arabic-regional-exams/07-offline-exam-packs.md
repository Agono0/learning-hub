# 24.7 Offline exam packs and integrity (detailed entries)

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (this file takes ARE-086..099). An exam pack is a downloaded, self-contained copy of an assembled exam that runs offline and syncs results later. Anchors: `apps/web/public/sw.js` (verified to exist per lane 12), `packages/db/src/sync.ts` (verified to exist).

### ARE-086 Exam pack download

- **Parent / sub-features:** ARE-028.
- **What it does:** the learner downloads an exam pack before going offline: questions, passages, timing config and grading rules, sealed with the server end-time policy.
- **Rules and edge cases:**
  1. A pack is an assembly (ARE-020) plus everything it renders: passage text, option text, audio references for dictation.
  2. Dictation audio in a pack uses on-device TTS, so no audio files are needed (ARE-014); packs stay small.
  3. The pack records its profile version and seed; it grades against that snapshot after sync.
  4. A pack expires: it must be started within 30 days (`proposal`) of download, then refreshes.
  5. Pack size is shown before download; text-only packs should stay under 1 MB (`proposal` target).
- **Data:** Pack stored in local tables flagged device-local (SET-004): packId, assembly JSON, profile snapshot, downloadedAt.
- **API and events:** Pack download route returns the sealed assembly.
- **UI:** Download action on the profile and the pre-start screen; pack list in the exams area.
- **Repo placement:** New pack store under `packages/db` (new); download route under exam-sim handlers.
- **Dependencies:** ARE-020, ARE-028, SET-004.
- **Acceptance:**
  - [ ] A downloaded pack starts with the network fully off (manual test).
  - [ ] An expired pack offers refresh, never a dead start.
- **Test plan:** Handler; manual offline start.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Pack UI strings are catalog entries.

### ARE-087 Offline run and result sync

- **Parent / sub-features:** ARE-086.
- **What it does:** an exam run from a pack works fully offline and syncs the attempt when the network returns.
- **Rules and edge cases:**
  1. Timing runs on the device clock with the skew recorded at pack download; the server reconciles on sync (ARE-024 rule).
  2. Answers autosave locally per question (ARE-023) into the pack's attempt record.
  3. On reconnect the attempt uploads once; grading happens server-side (ARE-040), and the client shows 'grading pending' until then.
  4. A pack attempt never double-uploads: the attempt id is assigned at pack download.
- **Data:** Attempt row carries packId; outbox holds the upload.
- **API and events:** Attempt sync through the existing sync layer.
- **UI:** Offline banner during the run; sync state after.
- **Repo placement:** Sync layer (existing); exam-sim page.
- **Dependencies:** ARE-023, ARE-024, ARE-040, ARE-086.
- **Acceptance:**
  - [ ] Full offline run to graded result after reconnect (end-to-end manual test).
- **Test plan:** Manual script; handler replay test.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner strings are catalog entries.

### ARE-088 Pack storage management

- **Parent / sub-features:** ARE-086.
- **What it does:** packs clean up after themselves: submitted packs delete their question content, stale packs can be swept.
- **Rules and edge cases:**
  1. After a pack attempt syncs, the pack's question content deletes locally; the attempt and result stay.
  2. Unstarted packs older than their expiry sweep on app open with a log line, not a prompt.
  3. The storage row shows each pack's size and state with a delete action.
  4. Sweeping never touches an in-progress offline attempt.
- **Data:** Pack state field (downloaded, started, synced, expired).
- **API and events:** None new.
- **UI:** Storage section in Sync and backup settings.
- **Repo placement:** Pack store; settings UI.
- **Dependencies:** ARE-086.
- **Acceptance:**
  - [ ] A synced pack's content is gone from local tables (query check).
- **Test plan:** Unit sweep rules; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Storage strings are catalog entries.

### ARE-089 Integrity limits of offline exams

- **Parent / sub-features:** ARE-034.
- **What it does:** offline practice exams carry the same no-proctoring stance as online ones, stated plainly: offline results are self-reported practice, not verified sittings.
- **Rules and edge cases:**
  1. Offline runs record the device clock skew at download and report it with the result.
  2. Results from pack attempts show an 'offline run' marker wherever scores are listed.
  3. No lockdown, no screenshot blocking, no device attestation: the product does not do these (ARE-034).
  4. Teacher-shared profiles can disallow offline runs; the pack download then refuses with the reason.
- **Data:** Pack flag allowOffline per profile; attempt marker.
- **API and events:** Pack route enforces the flag.
- **UI:** Marker on results; refusal message.
- **Repo placement:** Pack store; profile config.
- **Dependencies:** ARE-034, ARE-086.
- **Acceptance:**
  - [ ] A disallowing profile returns the named refusal (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker string is a catalog entry.

### ARE-090 Pack conflict on profile update

- **Parent / sub-features:** ARE-086.
- **What it does:** a downloaded pack can go stale when the profile changes; the rules decide when it still runs.
- **Rules and edge cases:**
  1. A pack always runs its downloaded version; it never silently adopts a newer profile.
  2. On reconnect with a newer profile version available, the learner sees 'a newer format exists' and can discard the pack.
  3. Grading a stale pack uses its own snapshot (ARE-006); results name the version they ran under.
  4. A pack of an archived profile still runs and syncs (ARE-019).
- **Data:** Pack records profileVersionId.
- **API and events:** Version check on the pack list route.
- **UI:** Stale indicator on the pack row.
- **Repo placement:** Pack store; profile handlers.
- **Dependencies:** ARE-006, ARE-019, ARE-086.
- **Acceptance:**
  - [ ] A stale pack grades under its own version (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indicator strings are catalog entries.

### ARE-091 Low-storage and download failure states

- **Parent / sub-features:** ARE-086.
- **What it does:** pack download fails gracefully: out of storage, interrupted download, and corrupt pack each have a named state.
- **Rules and edge cases:**
  1. Storage check runs before download; insufficient storage names the needed size.
  2. An interrupted download resumes or restarts cleanly; a partial pack never starts.
  3. A corrupt pack (checksum mismatch at open) deletes itself and offers a fresh download.
  4. These states are testable without real storage pressure through an injected quota stub.
- **Data:** Pack checksum and byte size on the pack row.
- **API and events:** Download route returns the size; client verifies.
- **UI:** The three named states.
- **Repo placement:** Pack store; download route.
- **Dependencies:** ARE-086.
- **Acceptance:**
  - [ ] Each state has a test with the stub.
- **Test plan:** Unit with stubs; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-092 Background sync for exam results

- **Parent / sub-features:** ARE-087.
- **What it does:** a finished offline attempt uploads in the background when the network returns, without the learner babysitting it.
- **Rules and edge cases:**
  1. The sync outbox retries with backoff and survives app restarts.
  2. Platform background-sync APIs are used where they exist; elsewhere the upload runs on next app open, and the attempts list shows 'waiting to upload'.
  3. A failed upload after 7 days (`proposal`) surfaces as a persistent in-app item with a manual retry, never silent loss.
  4. The exam-day timeline (ARE-083) is not affected by an unsynced practice attempt.
- **Data:** Outbox rows with attempt id and attempt count.
- **API and events:** Existing sync layer.
- **UI:** Upload state on the attempts list; the persistent retry item.
- **Repo placement:** Sync layer; exam-sim page.
- **Dependencies:** ARE-087.
- **Acceptance:**
  - [ ] Kill the app after finishing offline; the attempt uploads on next open with network (manual).
- **Test plan:** Manual script; outbox unit test.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-093 Multi-device exam rules

- **Parent / sub-features:** ARE-022.
- **What it does:** an attempt belongs to one device while running; the rules prevent two devices from racing one attempt.
- **Rules and edge cases:**
  1. Starting on a second device offers resume only after the first device's attempt closes or goes stale (no save for 15 minutes, `proposal`).
  2. A stolen attempt shows on the first device as 'continued on another device' and locks there.
  3. Autosave conflicts resolve per question by latest server-acknowledged write (ARE-023).
  4. Pack attempts are device-bound and never roam mid-run.
- **Data:** Attempt row gains deviceId and lastSaveAt.
- **API and events:** Start and resume routes enforce.
- **UI:** The two named states.
- **Repo placement:** Attempt repo; handlers.
- **Dependencies:** ARE-022, ARE-023, ARE-086.
- **Acceptance:**
  - [ ] A second device cannot resume a fresh attempt (handler test).
- **Test plan:** Handler; manual two-device script.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** State strings are catalog entries.

### ARE-094 Exam data export

- **Parent / sub-features:** ARE-032.
- **What it does:** the learner exports their exam history (attempts, scores, bands, dates) as part of the app-wide export, never including question content they do not own.
- **Rules and edge cases:**
  1. Export includes attempt metadata and scores; question text exports only for the learner's own cards.
  2. Shared-attempt exports exclude other members' data (ARE-038 privacy).
  3. The export format is the app-wide one (folder 15 owns it); this entry adds the exam section.
  4. Export works offline from local data.
- **Data:** Reads attempt and result tables.
- **API and events:** App export flow (folder 15).
- **UI:** Export section in Privacy settings (ACC-012).
- **Repo placement:** Export module (folder 15); exam repos.
- **Dependencies:** ARE-032, ARE-038, ACC-012.
- **Acceptance:**
  - [ ] An export fixture contains the exam section and no foreign member data (test).
- **Test plan:** Unit fixture; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Export labels stay English; content keeps its language.

### ARE-095 Exam notifications recap

- **Parent / sub-features:** ARE-037.
- **What it does:** every notification an exam can send is exam_countdown or time-sensitive class, and no exam surface bypasses the gate.
- **Rules and edge cases:**
  1. Milestones follow NTF-046; day-of uses NTF-005 only when enabled.
  2. Grading completion of an offline attempt notifies in-app only, never OS (`proposal`).
  3. A regrade (ARE-053) notifies the in-app inbox with old and new score.
  4. All exam notifications carry deep links per NTF-010.
- **Data:** None new.
- **API and events:** Notification center (existing).
- **UI:** Channel rows (folder 13 owns the UI).
- **Repo placement:** Notification center; exam handlers emit events.
- **Dependencies:** NTF-001, NTF-005, NTF-010, NTF-046, ARE-053.
- **Acceptance:**
  - [ ] Every exam event that notifies maps to a registered channel (code check).
- **Test plan:** Code check; unit gate test.
- **Sources:** Repo code (channels verified).
- **Baseline:** [~] exam_countdown exists; the rest are new.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-096 Practice exam versus official exam wording

- **Parent / sub-features:** ARE-030.
- **What it does:** the app never lets a practice result look like an official certificate: fixed wording rules across results, cards and exports.
- **Rules and edge cases:**
  1. Every score surface carries the word 'practice' when the exam is a simulation.
  2. Shared result cards carry the 'practice exam' label (ARE-030) in both languages.
  3. No surface imitates an official body's name, logo or seal; profile names are user text but the app adds the practice label regardless.
  4. The wording rules are catalog strings so they translate (I18N-001).
- **Data:** None.
- **API and events:** None.
- **UI:** Results, cards, exports.
- **Repo placement:** Exam-sim UI; share card component.
- **Dependencies:** ARE-030, I18N-001.
- **Acceptance:**
  - [ ] A UI audit finds the practice label on every score surface (checklist test).
- **Test plan:** UI audit; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The Arabic practice label is part of the glossary (I18N-008).

### ARE-097 Exam accessibility recheck

- **Parent / sub-features:** ARE-035.
- **What it does:** offline packs keep the accessibility behaviors of online exams: extended time, zoom, announcements.
- **Rules and edge cases:**
  1. Extended time bakes into the pack at download so it works offline.
  2. The transcript fallback for dictation (ARE-035) works offline because TTS is on-device.
  3. Live-region announcements queue during offline runs and announce on state changes as usual.
- **Data:** Pack carries the extended time factor.
- **API and events:** None new.
- **UI:** Same as ARE-035.
- **Repo placement:** Pack store; exam-sim page.
- **Dependencies:** ARE-035, ARE-086.
- **Acceptance:**
  - [ ] An offline run with extended time ends at the adjusted instant (test).
- **Test plan:** Unit timing; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements follow the exam language.

### ARE-098 Pack sharing between devices

- **Parent / sub-features:** ARE-086.
- **What it does:** a learner can move a pack to another device (for example phone to tablet) through the normal sync, but an unstarted pack only.
- **Rules and edge cases:**
  1. Unstarted packs sync as device-available content; the learner picks which device downloads it.
  2. A started pack stays bound to its device (ARE-093).
  3. Pack sync carries the assembly and snapshot, re-downloaded from the server rather than device-to-device, so there is one transfer code path.
- **Data:** Pack availability flag per account.
- **API and events:** Pack route.
- **UI:** Device picker on the pack row.
- **Repo placement:** Pack store; sync layer.
- **Dependencies:** ARE-086, ARE-093.
- **Acceptance:**
  - [ ] A pack downloaded on device B after syncing from A runs identically (same seed, test).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker strings are catalog entries.

### ARE-099 Offline exam analytics boundary

- **Parent / sub-features:** ARE-057.
- **What it does:** analytics include offline attempts once synced, marked as offline runs, and never estimate a score before grading returns.
- **Rules and edge cases:**
  1. Unsynced attempts appear in history as 'on this device, not synced' (they are device-local until upload).
  2. Synced ungraded attempts show the pending state (ARE-040), not an estimated score.
  3. Trend charts include offline runs with the offline marker (ARE-089).
- **Data:** Reads attempt states.
- **API and events:** Attempts list route.
- **UI:** History rows and chart markers.
- **Repo placement:** Exam-sim page; attempt repo.
- **Dependencies:** ARE-057, ARE-087, ARE-089.
- **Acceptance:**
  - [ ] An unsynced attempt renders the device-local state (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker strings are catalog entries.
