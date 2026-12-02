# 24.105 Workspace exam announcements digest depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-738+). Anchors: announcements ARE-612, notifications ARE-426, windows ARE-226, terms ARE-636.

### ARE-738 Digest model for exam announcements

- **Parent / sub-features:** ARE-612.
- **What it does:** learners can receive a digest of exam announcements (daily or weekly per workspace activity) instead of per-announcement notifications, per workspace.
- **Rules and edge cases:**
  1. The digest choice is per workspace per learner: immediate, daily digest, weekly digest, or off for non-critical types.
  2. Critical types (delay, reschedule, cancellation) never digest; they deliver immediately per ARE-613, stated.
  3. The digest renders grouped by type with window references and dates.
  4. Digest timing follows the learner's quiet hours (NTF rules).
  5. The choice states its tradeoff: digests can arrive after a window opens, documented.
- **Data:** Per-learner per-workspace digest prefs.
- **API and events:** Notification routes; workspace routes.
- **UI:** Digest chooser.
- **Repo placement:** Settings -> Notifications; workspaces.
- **Dependencies:** ARE-612, ARE-613, NCH-001, NTF-004.
- **Acceptance:**
  - [ ] Critical bypass (unit test).
  - [ ] Grouping rendering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest renders in the learner's locale.

### ARE-739 Digest content rules

- **Parent / sub-features:** ARE-738.
- **What it does:** the digest lists announcements with title, type, window and a one-line summary; full text opens in the workspace surface.
- **Rules and edge cases:**
  1. Summaries derive from the announcement's own title and type; no auto-generated content, stated.
  2. Each item links to the announcement in the workspace.
  3. Already-acknowledged items mark as read in the digest.
  4. The digest states its coverage window (since last digest) with DTM formatting.
  5. Empty digests never send, documented.
- **Data:** Digest rows.
- **API and events:** Notification routes.
- **UI:** Digest rendering.
- **Repo placement:** Notifications; workspaces.
- **Dependencies:** ARE-612, ARE-738, DTM-001.
- **Acceptance:**
  - [ ] No auto-summary (code review check).
  - [ ] Empty suppression (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-740 Upcoming windows summary in digests

- **Parent / sub-features:** ARE-738.
- **What it does:** the weekly digest can include an upcoming-windows section: the learner's next two weeks of exam windows, per their enrollments.
- **Rules and edge cases:**
  1. The section toggles separately from announcements, per workspace.
  2. Windows render with the ARE-606 dual-zone contract.
  3. The section lists only enrolled windows, never workspace-wide discovery, stated.
  4. The ordering is by start time with check-in states where applicable (ARE-588).
  5. The section states it is informational; the exam library is the source of truth.
- **Data:** None beyond window rows.
- **API and events:** Exam routes; notification routes.
- **UI:** Digest section.
- **Repo placement:** Notifications.
- **Dependencies:** ARE-226, ARE-588, ARE-606, ARE-738.
- **Acceptance:**
  - [ ] Enrollment scoping (handler test).
  - [ ] Dual-zone rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-741 Digest delivery channels

- **Parent / sub-features:** ARE-738.
- **What it does:** digests deliver through the channels the learner enabled (in-app, email where connected); the channel choice is per digest, not per announcement.
- **Rules and edge cases:**
  1. Channel choices follow the notification settings (NCH block) with digest-specific defaults, documented.
  2. The in-app digest lives in the notification center with a digest marker.
  3. Email digests render in the learner's locale with plain structure, no tracking pixels, stated.
  4. Channel failures fall back to in-app with a note, never silent loss.
  5. The docs state digests are summaries; critical items still arrive separately (ARE-738 rule).
- **Data:** Delivery state rows.
- **API and events:** Notification routes.
- **UI:** Channel chooser.
- **Repo placement:** Settings -> Notifications.
- **Dependencies:** ARE-738, NCH-002.
- **Acceptance:**
  - [ ] Fallback behavior (handler test).
  - [ ] No tracking (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Email digests localize.

### ARE-742 Teacher digest for workspace activity

- **Parent / sub-features:** ARE-738.
- **What it does:** teachers get their own digest option: grading queue state, upcoming windows needing setup, unresolved appeals; per workspace.
- **Rules and edge cases:**
  1. The teacher digest covers workflow items only, never learner analytics, stated.
  2. Sections toggle individually: grading queue, window setup gaps, appeals (ARE-672), check-in anomalies.
  3. Counts link to the relevant workspace surfaces.
  4. The digest follows the teacher's own notification settings.
  5. The model documents that the teacher digest is a task summary, not surveillance of learners.
- **Data:** Per-teacher digest prefs.
- **API and events:** Workspace routes; notification routes.
- **UI:** Teacher digest settings.
- **Repo placement:** Workspaces; Settings -> Notifications.
- **Dependencies:** ARE-672, ARE-738, ARE-585.
- **Acceptance:**
  - [ ] Workflow-only content (code review check).
  - [ ] Section toggling (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-743 Digest audit and history

- **Parent / sub-features:** ARE-738.
- **What it does:** past digests list in the notification center with their coverage windows; the learner sees what each digest contained.
- **Rules and edge cases:**
  1. Digest history keeps per ARE-472 retention.
  2. Each digest's items link through to their announcements where still available; expired items mark.
  3. The history shows delivery state per digest (delivered, failed with fallback).
  4. The learner can resend a digest to themselves from history, documented.
  5. Digest content never edits after send; corrections come as new announcements (ARE-612 versioning).
- **Data:** Digest history rows.
- **API and events:** Notification routes.
- **UI:** Digest history surface.
- **Repo placement:** Notifications.
- **Dependencies:** ARE-472, ARE-612, ARE-738.
- **Acceptance:**
  - [ ] Immutable content (code review check).
  - [ ] Resend behavior (handler test).
- **Test plan:** Code review; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
