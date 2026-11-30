# 24.38 Results and certificates (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-327+). Anchors: results ARE-217 block, anonymized exports ARE-291, exam-sim page (verified interfaces).

### ARE-327 Result page structure

- **Parent / sub-features:** ARE-217.
- **What it does:** a published attempt renders as a stable result page: score, section breakdown, time used, accommodation note (ARE-320), and per-question review.
- **Rules and edge cases:**
  1. The page has a stable URL within the app so learners can bookmark and return.
  2. Every number states its denominator (38 of 40, not 38).
  3. The accommodation note appears only when a multiplier was applied, worded neutrally.
  4. Per-question review shows the learner's answer, the correct answer and the explanation (ARE-318) where one exists.
  5. The page renders fully offline from synced data.
- **Data:** Computed from the attempt row.
- **API and events:** Attempt routes.
- **UI:** Result page.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-217, ARE-318, ARE-320.
- **Acceptance:**
  - [ ] All denominators present on fixture render (UI test).
  - [ ] Page renders offline (manual check).
- **Test plan:** UI; unit.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Page mirrors RTL with numbers per digit settings.

### ARE-328 Result sharing card

- **Parent / sub-features:** ARE-327.
- **What it does:** the learner shares a result as an image card: score, exam name, date, optional alias; no teacher or workspace data included.
- **Rules and edge cases:**
  1. The card never includes member lists, workspace names or teacher names.
  2. The alias appears only when the learner set one (PFL-001) and confirms per share.
  3. The card states it is self-reported, in small print, always.
  4. Image generation is local; no server render, no watermark service.
  5. The share sheet is the platform sheet; nothing posts directly.
- **Data:** Local image render.
- **API and events:** Platform share sheet.
- **UI:** Share card preview.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-291, ARE-327, PFL-001.
- **Acceptance:**
  - [ ] Card contains no workspace identifiers (unit test).
  - [ ] Self-reported note present (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card renders in the learner's locale with bidi-safe text.

### ARE-329 Completion certificates for teacher courses

- **Parent / sub-features:** ARE-222.
- **What it does:** teachers can issue a completion certificate when a member finishes all exams in a course, generated locally as PDF.
- **Rules and edge cases:**
  1. The certificate carries the member's chosen name (PFL-001 rules), course name, date and the teacher's workspace name with their consent.
  2. The teacher reviews the member list before issuing; nothing auto-issues.
  3. The certificate states it is not an official document, always.
  4. Members revoke display of their name by leaving (ARE-194) and previously issued PDFs remain as files, stated in the flow.
  5. The PDF uses the app's fonts so Arabic renders correctly everywhere.
- **Data:** Issue rows per member-course.
- **API and events:** Local PDF render; workspace routes.
- **UI:** Issue flow; certificate view.
- **Repo placement:** Workspaces; exams area.
- **Dependencies:** ARE-194, ARE-222, PFL-001.
- **Acceptance:**
  - [ ] Disclaimer present in PDF text (unit test).
  - [ ] Arabic names extract correctly from the PDF (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Certificate is bidi-correct and uses embedded fonts.

### ARE-330 Score appeals window

- **Parent / sub-features:** ARE-276.
- **What it does:** after results publish, a learner appeals within a window (7 days default, teacher-set per exam) before results lock.
- **Rules and edge cases:**
  1. The window state shows on the result page with its end date in the learner's locale.
  2. Appeals attach to specific questions, not the whole exam, with a required reason line.
  3. A locked result states it is final and keeps its dispute history (ARE-276) readable.
  4. Teachers extend the window per exam; extensions notify affected members (NCH-005 rules).
  5. Appeal outcomes write to the audit trail (ARE-170).
- **Data:** Appeal rows with window state.
- **API and events:** Attempt routes.
- **UI:** Appeal flow; window display.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-170, ARE-217, ARE-276, NCH-005.
- **Acceptance:**
  - [ ] Appeals after the window are refused (handler test).
  - [ ] Outcome writes to the trail (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-331 Result comparison across attempts

- **Parent / sub-features:** ARE-327.
- **What it does:** when an exam allows retakes (ARE-175 rules), the result page compares attempts: latest, best, first, with deltas per section.
- **Rules and edge cases:**
  1. The comparison states which attempt counts for the official record (ARE-175 scoring policy).
  2. Deltas show direction and magnitude, never percentile claims on small samples.
  3. The learner picks which attempts to compare, defaulting to latest versus best.
  4. Comparison hides when only one published attempt exists.
  5. Practice replays (ARE-315) never appear in this comparison.
- **Data:** Computed from attempt rows.
- **API and events:** Attempt routes; stats.
- **UI:** Comparison view.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-175, ARE-315, ARE-327.
- **Acceptance:**
  - [ ] Official attempt marked per policy (unit test).
  - [ ] Practice rows excluded (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Delta arrows and signs are locale-correct in RTL.

### ARE-332 Result notification content

- **Parent / sub-features:** ARE-327.
- **What it does:** the result-published notification carries score only when the learner opted into score-in-notification; otherwise it is generic.
- **Rules and edge cases:**
  1. The default is generic, per the NCH-003 privacy levels.
  2. Score-in-notification is a per-workspace and per-self-exam setting.
  3. The notification deep-links to the result page, never to a summary sheet.
  4. Quiet hours and channel settings (NCH block) apply normally.
  5. The notification exists in both locales from day one.
- **Data:** Notification preference flags.
- **API and events:** Notification routes.
- **UI:** Notification; preference toggles.
- **Repo placement:** Notifications; exams area.
- **Dependencies:** ARE-327, NCH-003.
- **Acceptance:**
  - [ ] Generic default carries no score (unit test).
  - [ ] Deep link opens the result page (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research (gap6 notifications); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship together.
