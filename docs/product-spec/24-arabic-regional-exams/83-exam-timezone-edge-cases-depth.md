# 24.83 Exam timezone edge cases depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-606+). Anchors: scheduling windows ARE-226/66-file, attempts ARE-141, calendar CAL block in lane 13.

### ARE-606 Window timezone display contract

- **Parent / sub-features:** ARE-226.
- **What it does:** every exam window renders its times in the learner's own timezone with the exam's home timezone shown alongside, always labeled.
- **Rules and edge cases:**
  1. Both times render with explicit timezone labels (city or UTC offset), never bare clock times.
  2. The learner's timezone comes from their device with a settings override (CAL block), never from IP.
  3. The home timezone is the teacher's declared zone for the window, recorded at creation.
  4. Midnight-crossing windows render both dates explicitly.
  5. The contract applies to every surface that shows the window: list, detail, reminder, export.
- **Data:** Window rows carry home zone; learner zone is a display input.
- **API and events:** Exam routes.
- **UI:** Window time displays.
- **Repo placement:** Exam library; workspaces; notifications.
- **Dependencies:** ARE-226, CAL-001, ARE-141.
- **Acceptance:**
  - [ ] Dual-zone rendering (UI test).
  - [ ] Device zone with settings override (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Zone labels localize; Arabic surfaces keep numerals per SET-013.

### ARE-607 Daylight-saving transitions in windows

- **Parent / sub-features:** ARE-606.
- **What it does:** windows spanning a daylight-saving change in either zone compute boundaries from the home zone and state the rule to learners.
- **Rules and edge cases:**
  1. Window start and end are anchored in the home zone's wall clock, converted for display; the rule states on the window.
  2. A window during a spring-forward gap or fall-back overlap resolves per documented policy (gap: next valid time; overlap: first occurrence), stated in help.
  3. Reminders recompute when the device zone changes DST state.
  4. The policy page lives in help and links from window surfaces.
  5. Historical windows keep the times as they occurred, never retro-shifted.
- **Data:** None beyond window rows.
- **API and events:** Exam routes; notifications.
- **UI:** Window surfaces; help.
- **Repo placement:** Exam library; help.
- **Dependencies:** ARE-606, NCH-001, HLP-003.
- **Acceptance:**
  - [ ] Gap/overlap resolution (unit tests with zone fixtures).
  - [ ] Historical immutability (unit test).
- **Test plan:** Unit.
- **Sources:** IANA timezone behavior knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-608 Learner timezone change mid-window

- **Parent / sub-features:** ARE-606.
- **What it does:** when a learner's device timezone changes while a window is open, the attempt's deadline stays anchored to the home zone and the display updates.
- **Rules and edge cases:**
  1. Deadline computation never uses the device zone; a zone change cannot extend or shrink an attempt.
  2. The in-attempt timer re-renders immediately on zone change with a subtle notice of the change.
  3. The attempt log (ARE-570) records zone changes with timestamps for dispute context.
  4. Travel scenarios are documented in help with an example.
  5. No notification is sent to teachers about zone changes alone; it is display and log data only.
- **Data:** Zone-change log rows.
- **API and events:** Exam routes.
- **UI:** In-attempt timer; help.
- **Repo placement:** Exam player; help.
- **Dependencies:** ARE-570, ARE-606, ARE-607.
- **Acceptance:**
  - [ ] Deadline invariance (unit test).
  - [ ] Log entries (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-609 Multi-region classroom windows

- **Parent / sub-features:** ARE-606.
- **What it does:** workspaces with learners across regions schedule windows per cohort; each cohort's window carries its own home zone.
- **Rules and edge cases:**
  1. Cohorts are workspace groups (ARE-289); windows target cohorts, not individuals, documented.
  2. The teacher sees all cohort windows on one timeline with per-cohort zones labeled.
  3. Learners see only their cohort's windows plus workspace-wide ones.
  4. Benchmark comparisons across cohorts state timezone context in their notes (ARE-582 rules).
  5. The model avoids per-learner windows; exceptions go through accommodations (ARE-452).
- **Data:** Cohort window rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Cohort scheduling surfaces.
- **Repo placement:** Workspaces; exam library.
- **Dependencies:** ARE-289, ARE-452, ARE-582, ARE-606.
- **Acceptance:**
  - [ ] Cohort scoping (handler test).
  - [ ] Timeline labeling (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-610 Exam-date observance conflicts

- **Parent / sub-features:** ARE-606.
- **What it does:** scheduling surfaces flag windows that land on dates the workspace marked as observed holidays or blackout dates; flags inform, never block.
- **Rules and edge cases:**
  1. Blackout dates are workspace-configured lists; the app ships no built-in holiday calendars, stated plainly.
  2. Flags render on the scheduling surface with the workspace's own label for the date.
  3. Learners see the flag on their window view where the workspace chooses to show it.
  4. Regional preset lists a workspace imports are `[unverified]` community data with a review step, never applied silently.
  5. Flags never auto-reschedule; the teacher decides.
- **Data:** Workspace blackout lists.
- **API and events:** Workspace routes; exam routes.
- **UI:** Scheduling flags.
- **Repo placement:** Workspaces; exam scheduling.
- **Dependencies:** ARE-289, ARE-609, CAL-003.
- **Acceptance:**
  - [ ] Flag not block (unit test).
  - [ ] Preset review step (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; no external holiday data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels are workspace-authored, any language.

### ARE-611 Timezone audit in attempt review

- **Parent / sub-features:** ARE-606.
- **What it does:** attempt review surfaces show the timezone context of every timestamp: taken-at times render with the zone active at that moment.
- **Rules and edge cases:**
  1. Each timestamp in review carries its original zone, not the viewer's current zone.
  2. A toggle re-renders all times in the viewer's current zone, clearly labeled as a view mode.
  3. Exports include both original and viewer-zone columns.
  4. Dispute and appeal flows (ARE-468, 74-file) reference original-zone timestamps.
  5. The contract applies to logs, check-ins and submissions equally.
- **Data:** Timestamps carry zone metadata.
- **API and events:** Exam routes; export paths.
- **UI:** Review surfaces.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-468, ARE-570, ARE-606, ARE-608.
- **Acceptance:**
  - [ ] Original-zone fidelity (unit test).
  - [ ] View-mode labeling (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Zone labels localize.
