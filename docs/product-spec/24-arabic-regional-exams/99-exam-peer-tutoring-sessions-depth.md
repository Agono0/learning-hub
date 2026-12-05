# 24.99 Exam peer tutoring sessions depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-702+). Anchors: study groups ARE-630, practice sessions ARE-632, conduct ARE-634, privacy ARE-585.

### ARE-702 Peer tutoring session model

- **Parent / sub-features:** ARE-630.
- **What it does:** group members can run tutoring sessions: one member leads a walkthrough of practice material, others follow; sessions are group events.
- **Rules and edge cases:**
  1. Sessions attach to a group and optionally to a practice exam; they never touch real exam attempts, stated.
  2. Any member can lead where the workspace allows; the role rotates by group choice, not app rule.
  3. Sessions schedule on the group surface with the ARE-606 time contract.
  4. Session content (what was covered) logs as a free-text summary by the lead.
  5. Sessions never grant access to content a member cannot already see, enforced.
- **Data:** Session rows per group.
- **API and events:** Workspace routes.
- **UI:** Session surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-497, ARE-606, ARE-630.
- **Acceptance:**
  - [ ] Permission invariance (handler test).
  - [ ] No attempt linkage (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-703 Tutoring materials scope

- **Parent / sub-features:** ARE-702.
- **What it does:** the lead picks session materials from group-shared resources (ARE-633); materials render to participants under their own permissions.
- **Rules and edge cases:**
  1. Materials reference shared items; items not shared with the group cannot be picked, enforced.
  2. Participants open materials in their own library context; annotations they make stay theirs, stated.
  3. The session summary lists materials used with links.
  4. Materials with revoked access (ARE-633) mark unavailable in session history, never silently vanish.
  5. The scope rules state on the session surface.
- **Data:** Material refs per session.
- **API and events:** Workspace routes; library routes.
- **UI:** Material picker.
- **Repo placement:** Workspaces; library.
- **Dependencies:** ARE-633, ARE-702.
- **Acceptance:**
  - [ ] Share-gated picking (handler test).
  - [ ] Revocation marking (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-704 Tutoring session notes

- **Parent / sub-features:** ARE-702.
- **What it does:** the lead or a designated member keeps session notes; notes share into the group as a group resource.
- **Rules and edge cases:**
  1. Notes author in the notes editor (NTE block) and share per ARE-633 rules.
  2. Notes attribute to their author per SGN rules; group editing follows the workspace's co-edit policy, stated.
  3. Notes never include participant performance observations by design; the template steers to content coverage, documented.
  4. Notes list in the group's resources with the session link.
  5. Notes follow the group's retention (ARE-635).
- **Data:** Note refs per session.
- **API and events:** Workspace routes; library routes.
- **UI:** Session notes.
- **Repo placement:** Workspaces; library.
- **Dependencies:** ARE-633, ARE-635, ARE-702, NTE-001.
- **Acceptance:**
  - [ ] Template steering (copy check).
  - [ ] Retention alignment (unit test).
- **Test plan:** Copy check; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes accept Arabic per NTE rules.

### ARE-705 Participation records, minimal by design

- **Parent / sub-features:** ARE-702.
- **What it does:** the app records only that a session happened and who joined; it never scores participation or tracks attention.
- **Rules and edge cases:**
  1. Join records list member and join time; nothing else records.
  2. The docs state plainly that no engagement scoring exists for tutoring.
  3. Join records show to the group members; workspace owners see session counts only (ARE-585).
  4. Records retain per ARE-472.
  5. Learners can remove their own join record from their history view; group history keeps an anonymized count, documented.
- **Data:** Join rows.
- **API and events:** Workspace routes.
- **UI:** Session history.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-472, ARE-585, ARE-702.
- **Acceptance:**
  - [ ] Minimal record (code review check).
  - [ ] Self-removal with anonymized count (handler test).
- **Test plan:** Code review; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-706 Tutoring and academic integrity boundaries

- **Parent / sub-features:** ARE-702.
- **What it does:** tutoring sessions exclude live exam content: questions from open windows cannot be shared into sessions, and the app states why.
- **Rules and edge cases:**
  1. Sharing controls block content from windows currently open (ARE-226 state) with an explanatory message.
  2. Past-exam content shares per the workspace's content policy (ARE-544).
  3. The boundary states in the session surface and in group conduct (ARE-634).
  4. Violations route through the workspace's reporting flow, not app enforcement, stated.
  5. The docs note the boundary protects learners as much as exam integrity.
- **Data:** None beyond share rules.
- **API and events:** Workspace routes; share routes.
- **UI:** Boundary messages.
- **Repo placement:** Workspaces; share surfaces.
- **Dependencies:** ARE-226, ARE-544, ARE-634, ARE-702.
- **Acceptance:**
  - [ ] Open-window block (handler test).
  - [ ] Message accuracy (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-707 Tutoring session discovery in workspace

- **Parent / sub-features:** ARE-702.
- **What it does:** upcoming tutoring sessions list on the workspace calendar surface per the learner's groups; discovery is group-scoped.
- **Rules and edge cases:**
  1. The workspace calendar shows sessions for the learner's groups only, not all groups (ARE-630 privacy).
  2. Teachers see session existence as counts in workspace analytics (ARE-585), never content.
  3. Session reminders follow ARE-426 and learner settings.
  4. The calendar renders per CAL rules with the learner's week start.
  5. Past sessions list in group history per ARE-635.
- **Data:** Session rows.
- **API and events:** Workspace routes; notification routes.
- **UI:** Workspace calendar.
- **Repo placement:** Workspaces; notifications.
- **Dependencies:** ARE-426, ARE-585, ARE-630, ARE-702, CAL-002.
- **Acceptance:**
  - [ ] Group scoping (handler test).
  - [ ] Count-only teacher view (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Calendar chrome localizes per CAL rules.
