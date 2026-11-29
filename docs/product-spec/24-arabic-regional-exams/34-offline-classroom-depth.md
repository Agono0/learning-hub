# 24.34 Offline classroom depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-301+). Anchors: offline exam sessions ARE-276 block, crypto sync (verified `crypto-sync.ts`), backup module (verified `backup.ts`, DEVICE_LOCAL_TABLES).

### ARE-301 Offline exam packet format

- **Parent / sub-features:** ARE-276.
- **What it does:** an offline exam is a single encrypted packet file containing the exam, media, rubric and roster scope, checksummed and versioned.
- **Rules and edge cases:**
  1. The packet carries an envelope version (pattern of ENVELOPE_VERSION in `ai/transport.ts`, verified) and refuses newer versions with a plain update message.
  2. The checksum verifies before any content renders; a failed checksum shows a corrupt-file state with a re-export action.
  3. Packets open only on devices the teacher exported them for (device binding, `proposal`).
  4. Packet contents never include other members' attempts.
- **Data:** Packet schema, new migration, number assigned at implementation.
- **API and events:** Local file handling.
- **UI:** Export packet action; open packet flow.
- **Repo placement:** Teacher exams; exam-sim.
- **Dependencies:** ARE-193, ARE-276.
- **Acceptance:**
  - [ ] A tampered packet fails checksum and never renders (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (envelope pattern verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Packet UI strings are catalog entries.

### ARE-302 Offline attempt capture and later merge

- **Parent / sub-features:** ARE-276.
- **What it does:** attempts taken fully offline store locally with the same autosave and recovery rules as online attempts, then merge when a connection returns.
- **Rules and edge cases:**
  1. Offline attempts use the same autosave cadence (ARE-279) and recovery dialog (ARE-280).
  2. Merging follows sync conflict rules: attempts are per-member records, so merges append rather than overwrite.
  3. The merge reports per-attempt outcomes: uploaded, duplicate skipped, failed with reason.
  4. Time spent offline counts in timing exactly as online time (ARE-155 rules).
- **Data:** Attempt rows with origin flags.
- **API and events:** Sync engine; attempt routes.
- **UI:** Merge report.
- **Repo placement:** Exam-sim; sync.
- **Dependencies:** ARE-155, ARE-276, ARE-279, ARE-280, SYN-001.
- **Acceptance:**
  - [ ] A duplicate attempt never double-counts (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Merge report strings are catalog entries.

### ARE-303 Offline grading queue

- **Parent / sub-features:** ARE-217.
- **What it does:** the teacher grades offline attempts without a connection; grades queue and publish on reconnect.
- **Rules and edge cases:**
  1. The queue shows exactly which grades are unpublished.
  2. Publishing follows the same member notification rules (ARE-158 block) once online.
  3. Rubric editing stays disabled for in-flight offline grades to avoid conflicts (ARE-177 rules).
  4. A failed publish keeps the grade queued with a visible retry state.
- **Data:** Grade queue rows.
- **API and events:** Grading routes; sync engine.
- **UI:** Queue states; publish action.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-158, ARE-177, ARE-217, ARE-302.
- **Acceptance:**
  - [ ] Queued grades survive app restart (storage test).
- **Test plan:** Storage; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-304 Classroom device constraints

- **Parent / sub-features:** ARE-276.
- **What it does:** offline classroom flows state their device constraints honestly: one packet per device, no real-time monitoring, no live proctoring.
- **Rules and edge cases:**
  1. The export flow lists what works offline and what does not, in plain copy.
  2. Live monitoring entries (ARE-275 block) disable with an offline reason shown, not silently.
  3. Reconnected devices reconcile within the normal sync window; no special fast path is promised.
  4. The constraints copy is shared across export, packet open and merge screens.
- **Data:** None beyond packet rows.
- **API and events:** Local.
- **UI:** Constraints copy blocks.
- **Repo placement:** Teacher exams; exam-sim.
- **Dependencies:** ARE-275, ARE-276, ARE-301, ARE-302.
- **Acceptance:**
  - [ ] Each offline-disabled control shows its reason (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Copy translates through TWF.

### ARE-305 Offline packet expiry

- **Parent / sub-features:** ARE-301.
- **What it does:** packets carry an expiry date set by the teacher; expired packets refuse to start new attempts.
- **Rules and edge cases:**
  1. Attempts started before expiry finish and merge normally (ARE-302).
  2. Expiry defaults to the exam date plus 7 days (`proposal`), editable at export.
  3. The refusal screen explains the expiry and points to the teacher for a new packet.
  4. Expiry uses device time at packet open and flags clock skew over 24 hours (`proposal`).
- **Data:** Expiry in packet header.
- **API and events:** Local.
- **UI:** Expiry notice.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-301, ARE-302.
- **Acceptance:**
  - [ ] An expired packet blocks start with the notice (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.

### ARE-306 Offline classroom privacy

- **Parent / sub-features:** ARE-288.
- **What it does:** offline packets and attempts follow the same privacy scope as online exams; nothing extra is collected because a classroom is offline.
- **Rules and edge cases:**
  1. Packets contain no analytics beacons and make no network calls while offline.
  2. Device binding data (ARE-301) stays in the packet and never uploads.
  3. The privacy dashboard's exam section (ARE-293) lists offline shares identically to online ones.
  4. Packet deletion from a teacher device removes all local attempt copies after merge confirmation.
- **Data:** As packet rows.
- **API and events:** Local; share routes.
- **UI:** Privacy dashboard section.
- **Repo placement:** Settings; exams area.
- **Dependencies:** ARE-288, ARE-293, ARE-301, ARE-302.
- **Acceptance:**
  - [ ] No outbound request fires during an offline attempt (manual network check).
- **Test plan:** Manual; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
