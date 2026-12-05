# 24.94 Exam result appeal evidence packs depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-672+). Anchors: appeals ARE-468 / 74-file, attempt bundles ARE-468, privacy ARE-585, accommodations ARE-654.

### ARE-672 Evidence pack composition

- **Parent / sub-features:** ARE-468.
- **What it does:** an appeal assembles an evidence pack automatically: the attempt record, the questions appealed, the graded answers with annotations, and the exam's stated policies.
- **Rules and edge cases:**
  1. The pack assembles from records at appeal time; composition rules document per appeal type.
  2. The learner adds a statement (free text, documented length) and optional file attachments.
  3. The pack lists its contents to the learner before submission, always.
  4. The pack excludes other learners' data by construction, tested.
  5. Pack versions freeze at submission; later record changes (regrades) attach as addenda, marked.
- **Data:** Pack rows with frozen refs.
- **API and events:** Exam routes; workspace routes.
- **UI:** Pack review before submission.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-170, ARE-468, ARE-618.
- **Acceptance:**
  - [ ] Pre-submission listing (UI test).
  - [ ] Addenda marking (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Statements accept Arabic; pack chrome localizes.

### ARE-673 Attachment rules in packs

- **Parent / sub-features:** ARE-672.
- **What it does:** learner attachments on appeals follow documented type and size rules; the app scans and stores them under the accommodations-evidence rules (ARE-655).
- **Rules and edge cases:**
  1. Allowed types and size limits state in the attachment flow.
  2. Attachments store encrypted at rest; access logs per view (ARE-170).
  3. Attachments never enter analytics, exports beyond the pack, or shared surfaces, enforced.
  4. The learner can remove attachments while the appeal is open.
  5. Retention follows the appeal lifecycle with the same schedule as ARE-655.
- **Data:** Attachment rows with access log.
- **API and events:** Workspace routes.
- **UI:** Attachment flow.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-170, ARE-655, ARE-672.
- **Acceptance:**
  - [ ] Type and size enforcement (handler test).
  - [ ] Access logging (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-674 Reviewer view and conflict rules

- **Parent / sub-features:** ARE-672.
- **What it does:** the assigned reviewer sees the full pack with the appeal context; reviewers with conflicts (graded the attempt) must recuse, and the flow states this.
- **Rules and edge cases:**
  1. The review surface marks when the assigned reviewer graded the attempt, with a recuse action.
  2. Recusal reassigns per the workspace's routing (second reviewer or owner), logged.
  3. The reviewer view renders the pack sections in a documented order with the learner statement first.
  4. Reviewers add a decision rationale (free text) that becomes part of the pack.
  5. The reviewer's identity shows to the learner per workspace policy (named or role-labeled), stated.
- **Data:** Review rows with recusal log.
- **API and events:** Workspace routes.
- **UI:** Review surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-289, ARE-468, ARE-672.
- **Acceptance:**
  - [ ] Conflict marking (UI test).
  - [ ] Recusal routing (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-675 Decision communication and effects

- **Parent / sub-features:** ARE-672.
- **What it does:** appeal decisions notify the learner with the outcome, the rationale summary, and the effects (regrade, no change, escalated), in plain language.
- **Rules and edge cases:**
  1. The notice states the outcome category and what happens next, per type.
  2. Regrade outcomes route through ARE-618 with the appeal as trigger, linked.
  3. The rationale summary is reviewer-authored; the full rationale attaches to the pack.
  4. The learner's further options state factually (workspace escalation path, or none), documented.
  5. Notices follow ARE-426 rules.
- **Data:** Decision rows.
- **API and events:** Workspace routes; exam routes; notifications.
- **UI:** Decision notices.
- **Repo placement:** Notifications; results; workspaces.
- **Dependencies:** ARE-426, ARE-618, ARE-672, NCH-001.
- **Acceptance:**
  - [ ] Outcome-effect linkage (handler test).
  - [ ] Plain-language check (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-676 Appeal statistics for workspaces

- **Parent / sub-features:** ARE-672.
- **What it does:** workspaces see appeal statistics (counts, outcomes, resolution times) as aggregates under suppression rules (ARE-585), never per-learner breakdowns.
- **Rules and edge cases:**
  1. Statistics render per exam and per term (ARE-636).
  2. Small counts suppress per the workspace threshold.
  3. Resolution time renders as a range, not exact per-appeal values, in aggregate views.
  4. The statistics export as aggregates only.
  5. The display documents its aggregate nature.
- **Data:** Aggregate computations.
- **API and events:** Workspace routes.
- **UI:** Appeal statistics surfaces.
- **Repo placement:** Workspaces; stats.
- **Dependencies:** ARE-585, ARE-636, ARE-672.
- **Acceptance:**
  - [ ] Suppression enforced (handler test).
  - [ ] Aggregate-only export (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-677 Pack retention and learner access

- **Parent / sub-features:** ARE-672.
- **What it does:** the learner keeps read access to their submitted packs per retention (ARE-472); the pack's learner view states what the workspace sees.
- **Rules and edge cases:**
  1. The learner's pack view persists with their results history.
  2. The view lists which roles can access the pack (per ARE-674 routing), stated plainly.
  3. Pack deletion at retention end logs; the learner's own export (ARE-476) can include their packs.
  4. Addenda (ARE-672) render in the learner view with their dates.
  5. The learner view never shows reviewer-internal notes beyond the rationale, stated.
- **Data:** Pack rows.
- **API and events:** Workspace routes; export paths.
- **UI:** Learner pack view.
- **Repo placement:** Results.
- **Dependencies:** ARE-472, ARE-476, ARE-672, ARE-674.
- **Acceptance:**
  - [ ] Learner view scoping (handler test).
  - [ ] Retention logging (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
