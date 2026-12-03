# 24.112 Exam workspace weekly agenda digest depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-780+). Anchors: workspace ARE-540, scheduling windows ARE-379, notifications ARE-300, announcements ARE-738.

### ARE-780 Weekly agenda digest scope

- **Parent / sub-features:** ARE-540.
- **What it does:** a weekly digest summarizes the workspace's upcoming exam windows, closing attempts and recent announcements for workspace members.
- **Rules and edge cases:**
  1. The digest covers the next seven days from generation: scheduled exam windows (ARE-379), attempt deadlines and published announcements (ARE-738).
  2. Sections order: this week's windows, deadlines, announcements, then a quiet line when a section is empty.
  3. The digest generates per workspace; members see only workspaces they belong to.
  4. The digest is informational: it never creates calendar events or commitments, stated.
  5. Generation time follows the workspace's timezone setting, documented.
- **Data:** Computed from scheduling and announcement rows.
- **API and events:** Exam routes.
- **UI:** Digest view.
- **Repo placement:** Workspace home; notifications.
- **Dependencies:** ARE-300, ARE-379, ARE-540, ARE-738.
- **Acceptance:**
  - [ ] Seven-day window (unit test).
  - [ ] Membership filtering (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest sections localize; weekday names follow locale (CAL rules).

### ARE-781 Digest delivery choices

- **Parent / sub-features:** Parent: ARE-780.
- **What it does:** members choose how the digest reaches them: in-app only, or with a notification; the workspace admin sets the workspace default.
- **Rules and edge cases:**
  1. Choices per member: in-app digest only, or digest plus a notification when it posts; default follows the workspace default.
  2. The workspace default is an admin choice, stated in workspace settings.
  3. Notification content is a single line with the count of items; details stay in the app (ARE-300 rules).
  4. Quiet hours and focus settings delay the notification, never the in-app digest (NTF rules).
  5. The digest never sends by email or outside channels, documented.
- **Data:** Per-member delivery prefs.
- **API and events:** Exam routes.
- **UI:** Digest settings.
- **Repo placement:** Workspace settings; notification prefs.
- **Dependencies:** ARE-300, ARE-780, NTF-001.
- **Acceptance:**
  - [ ] Default cascade (unit test).
  - [ ] Notification content (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notification line localizes with plural rules.

### ARE-782 Digest content honesty

- **Parent / sub-features:** Parent: ARE-780.
- **What it does:** the digest lists facts from the workspace's own rows and adds no urgency language, predictions or invented context.
- **Rules and edge cases:**
  1. Every digest line traces to a scheduling or announcement row; no generated summaries, enforced.
  2. The digest uses neutral wording: dates, times and counts without pressure language, reviewed in copy review.
  3. Times render in the member's locale and timezone with the timezone labeled (ARE-448 rules).
  4. Cancelled or rescheduled windows show their latest state only, never stale rows, tested.
  5. The digest footer states it reflects workspace data as of generation time.
- **Data:** Computed rows.
- **API and events:** Exam routes.
- **UI:** Digest view.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-379, ARE-448, ARE-780.
- **Acceptance:**
  - [ ] No-stale-rows (unit test).
  - [ ] Copy review (release process check).
- **Test plan:** Unit; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Footer and labels localize; date formats per FMT rules.

### ARE-783 Digest history and retention

- **Parent / sub-features:** Parent: ARE-780.
- **What it does:** past digests stay viewable for a bounded period; they are snapshots and label themselves as such.
- **Rules and edge cases:**
  1. The workspace keeps the last eight weekly digests viewable; older ones drop, documented.
  2. Each past digest shows its generation date and a snapshot label.
  3. Digest snapshots never update after generation, even if the underlying rows change, enforced.
  4. Digest history clears with workspace data-clearing rules, documented.
  5. Storage use is negligible and excluded from storage displays, stated.
- **Data:** Digest snapshot rows (eight per workspace).
- **API and events:** Exam routes.
- **UI:** Digest history list.
- **Repo placement:** Workspace home.
- **Dependencies:** ARE-780, RCL-002.
- **Acceptance:**
  - [ ] Retention bound (unit test).
  - [ ] Snapshot immutability (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** History labels localize.

### ARE-784 Teacher agenda view

- **Parent / sub-features:** Parent: ARE-780.
- **What it does:** teachers get an extended digest adding grading queues and dispute counts; learner digests never include teacher lines.
- **Rules and edge cases:**
  1. The teacher digest adds: attempts awaiting grading, open disputes (ARE-334) and regrade queue counts (ARE-466).
  2. Teacher lines are counts and links, never learner names in the digest itself, enforced.
  3. The learner digest contains no teacher lines, tested.
  4. Teacher lines link to the relevant queues; the digest itself stays informational.
  5. The teacher extension follows the same delivery choices (ARE-781).
- **Data:** Computed from queue rows.
- **API and events:** Exam routes.
- **UI:** Teacher digest view.
- **Repo placement:** Workspace home; teacher board.
- **Dependencies:** ARE-334, ARE-466, ARE-780, ARE-781.
- **Acceptance:**
  - [ ] Role-based content (unit tests).
  - [ ] No learner names (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Teacher labels localize with plural rules.

### ARE-785 Digest and regional weeks

- **Parent / sub-features:** Parent: ARE-780.
- **What it does:** the digest week follows the workspace's configured week start; regional weekend conventions display per the calendar catalog and are marked proposal where unverified.
- **Rules and edge cases:**
  1. Week start is a workspace setting with a locale-suggested default (CAL rules); the digest labels its covered range explicitly.
  2. The covered range line always shows exact dates, so week-start choices never confuse, tested.
  3. Regional weekend notes in help are marked proposal/[unverified] unless sourced from the calendar catalog.
  4. Religious or regional holidays never auto-adjust the digest; holidays display per the regional-calendar feature (ARE-078) with its opt-in rules.
  5. The workspace timezone governs the range computation (ARE-448).
- **Data:** Workspace week settings.
- **API and events:** Exam routes.
- **UI:** Digest header.
- **Repo placement:** Workspace settings; workspace home.
- **Dependencies:** ARE-078, ARE-448, ARE-780, CAL-001.
- **Acceptance:**
  - [ ] Explicit range line (UI test).
  - [ ] Range computation (unit tests).
- **Test plan:** UI; unit.
- **Sources:** Our design; regional facts marked proposal/[unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Weekday and month names follow the Arabic locale catalog.
