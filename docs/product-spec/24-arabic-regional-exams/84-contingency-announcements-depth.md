# 24.84 Contingency announcements depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-612+). Anchors: windows ARE-226, live sessions ARE-221, notifications ARE-426, workspaces ARE-216.

### ARE-612 Contingency announcement model

- **Parent / sub-features:** ARE-226.
- **What it does:** teachers can issue contingency announcements on windows (delay, venue change, cancellation, material update) with structured types and free-text detail.
- **Rules and edge cases:**
  1. Types are: delay, reschedule, cancellation, venue change, material update, general notice; each has a fixed label and icon.
  2. The announcement carries affected window references and optional new values (new time, new venue).
  3. Announcements are workspace-scoped and versioned; edits create new versions, never silent rewrites.
  4. Every announcement records author, time and type in the audit trail (ARE-170).
  5. Learners acknowledge critical types (delay, reschedule, cancellation) before their next attempt on that window.
- **Data:** Announcement rows per window per workspace.
- **API and events:** Workspace routes; exam routes.
- **UI:** Announcement composer and surfaces.
- **Repo placement:** Workspaces; exam library; notifications.
- **Dependencies:** ARE-170, ARE-216, ARE-226, ARE-426.
- **Acceptance:**
  - [ ] Versioned edits (handler test).
  - [ ] Acknowledgment gating (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Type labels localize; free text is author content.

### ARE-613 Announcement delivery rules

- **Parent / sub-features:** ARE-612.
- **What it does:** announcements deliver through the workspace surface and notifications per the learner's settings, with critical types overriding quiet hours only where the learner allowed it.
- **Rules and edge cases:**
  1. Critical types mark as time-sensitive; delivery follows NCH rules and per-learner overrides.
  2. Delivery state per learner (seen, acknowledged) shows to the teacher.
  3. Announcements never send through channels the learner disabled.
  4. Offline learners see pending announcements on reconnect, ordered by time.
  5. The model documents that delivery is best-effort; teachers see no delivery guarantee claims.
- **Data:** Delivery state rows.
- **API and events:** Notification routes; workspace routes.
- **UI:** Delivery status surfaces.
- **Repo placement:** Workspaces; notifications.
- **Dependencies:** ARE-426, ARE-612, NCH-001.
- **Acceptance:**
  - [ ] Channel honoring (unit test).
  - [ ] Offline ordering (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-614 Delay and reschedule propagation

- **Parent / sub-features:** ARE-612.
- **What it does:** delay and reschedule announcements propagate new times into window records with learner-visible change markers.
- **Rules and edge cases:**
  1. A delay shifts the window end and shows a delta marker (plus minutes) on every surface.
  2. A reschedule creates new start and end values; the old values stay visible struck through in the change view.
  3. In-progress attempts on a delayed window extend per the stated delta, with an in-attempt banner.
  4. Reminders recompute from the new values.
  5. The attempt log records propagation events.
- **Data:** Window update rows linked to announcements.
- **API and events:** Exam routes; notifications.
- **UI:** Change markers; in-attempt banner.
- **Repo placement:** Exam library; exam player.
- **Dependencies:** ARE-570, ARE-606, ARE-612, ARE-613.
- **Acceptance:**
  - [ ] Delta rendering (UI test).
  - [ ] In-attempt extension (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-615 Cancellation handling and refunds of attempts

- **Parent / sub-features:** ARE-612.
- **What it does:** cancellations close the window, restore consumed attempts where policy allows, and state the outcome to every enrolled learner.
- **Rules and edge cases:**
  1. Attempt restoration is per window policy (restore always, restore if unstarted, never restore), stated at window creation.
  2. Restorations log in the attempt ledger with the announcement reference.
  3. Grades from a cancelled window mark as void, never deleted; review surfaces show the void state.
  4. The cancellation notice states what happens to attempts and grades in plain words.
  5. Makeup flows (78-file) link from the cancellation notice where the teacher creates one.
- **Data:** Void markers; restoration rows.
- **API and events:** Exam routes.
- **UI:** Cancellation notices.
- **Repo placement:** Exam library; results; workspaces.
- **Dependencies:** ARE-141, ARE-360, ARE-576, ARE-612.
- **Acceptance:**
  - [ ] Restoration per policy (handler tests).
  - [ ] Void not delete (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-616 Announcement templates and tone

- **Parent / sub-features:** ARE-612.
- **What it does:** the composer offers structured templates per type with tone guidance: factual, direct, no blame language.
- **Rules and edge cases:**
  1. Templates prefill the structured fields and a short example body; teachers edit freely.
  2. Tone guidance displays as authoring help, never enforced by content filtering.
  3. Templates exist in both locales with localized example bodies.
  4. The composer shows a preview as learners will see it, per locale.
  5. Templates are app content, versioned with the app, documented.
- **Data:** Template catalog entries.
- **API and events:** Workspace routes.
- **UI:** Composer templates.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-485, ARE-612, HLP-003.
- **Acceptance:**
  - [ ] Preview accuracy (UI test).
  - [ ] No content filtering (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic templates are native, not transliterations.

### ARE-617 Announcement history and export

- **Parent / sub-features:** ARE-612.
- **What it does:** workspaces keep a full announcement history per window; learners see announcements affecting their windows in their own history view.
- **Rules and edge cases:**
  1. History lists every version with author and time.
  2. Learner history filters to windows they were enrolled in.
  3. Workspace export includes announcements with delivery state aggregates (counts only).
  4. Learner export includes the announcements they received, per ARE-476 rules.
  5. Retention follows ARE-472.
- **Data:** Announcement and delivery rows.
- **API and events:** Workspace routes; export paths.
- **UI:** History surfaces.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-472, ARE-476, ARE-612, ARE-613.
- **Acceptance:**
  - [ ] Learner filtering (handler test).
  - [ ] Aggregate-only delivery in workspace export (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
