# 24.87 Peer study groups around exams depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-630+). Anchors: workspaces ARE-216, members ARE-289, sharing ARE-497, guest attempts ARE-73-file.

### ARE-630 Study group model within workspaces

- **Parent / sub-features:** ARE-216.
- **What it does:** workspace members can form study groups around an exam: named sub-groups with their own member list and shared study surfaces.
- **Rules and edge cases:**
  1. Groups are created by members where the workspace allows member-created groups (a workspace setting, default on).
  2. A group links to one or more exams; the link is a study-context marker, not an enrollment.
  3. Group membership is visible to all group members; the workspace owner sees group existence, not content, stated.
  4. Groups never see each other's attempt data or grades (ARE-585).
  5. Leaving a group is silent; no notice goes to other members, documented.
- **Data:** Group rows per workspace.
- **API and events:** Workspace routes.
- **UI:** Group surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-216, ARE-289, ARE-585.
- **Acceptance:**
  - [ ] Owner sees existence not content (handler test).
  - [ ] Silent leave (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Group names are member-authored, any language.

### ARE-631 Shared study plans in groups

- **Parent / sub-features:** ARE-630.
- **What it does:** a group can maintain a shared study plan: a checklist of decks, notes and practice exams with target dates, edited by any member.
- **Rules and edge cases:**
  1. The plan is group content; edits log per member with timestamps.
  2. Items reference library records; removing a library record marks the plan item broken, never deletes it silently.
  3. Target dates render per member timezone (ARE-606 rules).
  4. Plans are opt-in per group; a group can run with chat and resources only.
  5. Plan completion states are per member, private to that member, stated.
- **Data:** Plan rows per group.
- **API and events:** Workspace routes.
- **UI:** Plan surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-497, ARE-606, ARE-630.
- **Acceptance:**
  - [ ] Broken-item marking (unit test).
  - [ ] Per-member completion privacy (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-632 Group practice sessions

- **Parent / sub-features:** ARE-630.
- **What it does:** groups can run synchronized practice sessions: the same practice exam, same window, individual answers, with an after-session comparison of distributions only.
- **Rules and edge cases:**
  1. Sessions are practice-only; they never count as exam attempts, stated on the session screen.
  2. The after-session view shows answer distributions per question (counts, suppressed per ARE-585), never per-person answers.
  3. A member's own answers show to them with the key after the session ends.
  4. Sessions need no teacher; any member can start one where workspace settings allow.
  5. Session records keep per ARE-472 retention.
- **Data:** Practice session rows.
- **API and events:** Workspace routes; exam routes.
- **UI:** Practice session surfaces.
- **Repo placement:** Workspaces; exam player.
- **Dependencies:** ARE-472, ARE-585, ARE-630, ARE-631.
- **Acceptance:**
  - [ ] Distribution-only comparison (handler test).
  - [ ] Not-an-attempt guarantee (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-633 Group resource sharing

- **Parent / sub-features:** ARE-630.
- **What it does:** members share decks and notes into the group as references; shared items keep their original ownership and revoke cleanly.
- **Rules and edge cases:**
  1. Sharing into a group is a share action (ARE-497 rules) scoped to the group.
  2. Revoking removes access for the group going forward; copies members made stay with them, stated at share time.
  3. The group's resource list shows who shared each item.
  4. Items shared into a group never become workspace content automatically.
  5. External sharing from a group item follows the original owner's settings, not the group's.
- **Data:** Share rows scoped to groups.
- **API and events:** Share routes; workspace routes.
- **UI:** Group resource lists.
- **Repo placement:** Workspaces; library.
- **Dependencies:** ARE-497, ARE-630.
- **Acceptance:**
  - [ ] Revocation semantics (handler test).
  - [ ] Owner-settings precedence (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-634 Group conduct and reporting

- **Parent / sub-features:** ARE-630.
- **What it does:** groups operate under the workspace's conduct rules; members can report content to the workspace owner with a documented flow.
- **Rules and edge cases:**
  1. The conduct rules link from every group surface; workspaces without explicit rules use the app default text (factual, short).
  2. Reports go to the workspace owner with the reported content reference and the reporter's note.
  3. The reporter's identity shows to the owner; the docs state reports are not anonymous.
  4. Report handling is the owner's responsibility; the app provides no moderation automation, stated.
  5. Members can leave a group at any time (ARE-630), and blocking between members follows the workspace's block model where it exists.
- **Data:** Report rows.
- **API and events:** Workspace routes.
- **UI:** Report flow; conduct links.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-216, ARE-630, LGL-004.
- **Acceptance:**
  - [ ] Owner-only delivery (handler test).
  - [ ] No-automation statement present (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Default conduct text ships in both locales.

### ARE-635 Group lifecycle and archival

- **Parent / sub-features:** ARE-630.
- **What it does:** groups archive when their linked exam window passes or by member action; archived groups read-only and expire per retention.
- **Rules and edge cases:**
  1. Auto-archival on window close is a group option, default on for exam-linked groups.
  2. Archived groups keep content readable to members; no new posts, shares or plan edits.
  3. The workspace owner can dissolve a group; dissolution deletes group content after a 7-day grace period, stated to members.
  4. Members can export their own contributions before dissolution (ARE-476 rules).
  5. Retention of archived groups follows ARE-472.
- **Data:** Group state rows.
- **API and events:** Workspace routes.
- **UI:** Archive and lifecycle surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-472, ARE-476, ARE-630.
- **Acceptance:**
  - [ ] Read-only enforcement (handler test).
  - [ ] Grace period before deletion (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
