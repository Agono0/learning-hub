# 24.27 Peer practice around exams (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-255+). Folder 21 owns the social graph and groups; this file covers exam-scoped peer practice only. Anchors: share modules (verified), exam-sim (verified).

### ARE-255 Friendly head-to-head practice

- **Parent / sub-features:** ARE-230.
- **What it does:** two learners run the same short quiz simultaneously and compare results afterwards, through the workspace's existing membership.
- **Rules and edge cases:**
  1. Both sides opt in per session; invitations expire in 15 minutes (`proposal`).
  2. The quiz draws from a shared exam pool or a neutral pool both have.
  3. Results compare after both finish; neither side sees the other answering live.
  4. Scores show side by side with per-question agreement, never a persistent win record unless both opt into one.
- **Data:** Head-to-head session rows. New migration, number assigned at implementation.
- **API and events:** Session routes; workspace membership (existing).
- **UI:** Invite, session, compare screens.
- **Repo placement:** Practice area; workspaces.
- **Dependencies:** ARE-008, ARE-230.
- **Acceptance:**
  - [ ] Results unlock only when both finish (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-256 Group quiz night mode

- **Parent / sub-features:** ARE-255.
- **What it does:** a host runs one quiz for a small group: everyone answers the same questions on their own device, scores compare at the end.
- **Rules and edge cases:**
  1. Group size caps at 12 (`proposal`); the host is any member, not necessarily a teacher.
  2. The host picks the exam and timing; members get the invite in-app (ARE-205 links).
  3. Late joiners wait for the next round; the host sees join states.
  4. Results show as a simple table everyone sees, with an option to hide one's own name from others before start.
- **Data:** Group session rows.
- **API and events:** Session routes; notification-center.
- **UI:** Host flow; member flow; results table.
- **Repo placement:** Practice area; workspaces.
- **Dependencies:** ARE-008, ARE-205, ARE-255.
- **Acceptance:**
  - [ ] A hidden-name member appears as an anonymous code to others (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Anonymous codes per FMT-001 digit rules.

### ARE-257 Shared error-log comparison

- **Parent / sub-features:** ARE-231.
- **What it does:** two learners who both missed a question can see that they share it, without exposing either one's full error log.
- **Rules and edge cases:**
  1. Comparison is per question, opt-in per pair; the shared view lists only questions both missed.
  2. The view shows each side's chosen answer on shared questions, nothing else.
  3. Either side revokes the comparison anytime; revocation deletes the shared view.
  4. Counts of shared misses can feed a joint drill (ARE-229) both opt into.
- **Data:** Comparison grant rows.
- **API and events:** Session routes.
- **UI:** Compare view; grants.
- **Repo placement:** Practice area; grading area.
- **Dependencies:** ARE-008, ARE-229, ARE-231.
- **Acceptance:**
  - [ ] Revoked comparisons return no data (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-258 Peer explanation threads

- **Parent / sub-features:** ARE-166.
- **What it does:** on a shared exam, members leave short explanations on questions and vote them useful; the teacher sees all, members see after answering.
- **Rules and edge cases:**
  1. Explanations unlock per member only after their attempt on that question submits.
  2. Voting is one per member per explanation; scores show as counts.
  3. The teacher pins one explanation per question; pins show first.
  4. Flagging routes to the teacher (ARE-166 mechanism) with the reason.
- **Data:** Explanation rows. New migration, number assigned at implementation.
- **API and events:** Exam routes.
- **UI:** Explanation panel per question.
- **Repo placement:** Exam area; workspaces.
- **Dependencies:** ARE-008, ARE-048, ARE-166.
- **Acceptance:**
  - [ ] Unanswered members get no explanations in responses (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Explanation text renders bidi-safe.

### ARE-259 Study room with shared timer

- **Parent / sub-features:** FCS-001.
- **What it does:** members open a study room: a shared focus timer (FCS block) with presence states, for parallel exam prep.
- **Rules and edge cases:**
  1. Presence shows name, timer state and a self-set status; no content is visible.
  2. The room syncs break times so the group breaks together; individuals can opt out per break.
  3. Rooms close on inactivity after 2 hours (`proposal`) with states saved.
  4. Chat in rooms is out of scope here; folder 21 owns messaging.
- **Data:** Room rows; presence states.
- **API and events:** Session routes.
- **UI:** Room screen.
- **Repo placement:** Practice area; focus area.
- **Dependencies:** ARE-008, FCS-001, FCS-002.
- **Acceptance:**
  - [ ] Break sync fires for joined members (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Status strings are catalog entries.

### ARE-260 Peer practice etiquette defaults

- **Parent / sub-features:** ARE-255.
- **What it does:** peer features ship with quiet defaults: no read receipts on practice, no online-status pressure, invites always declinable silently.
- **Rules and edge cases:**
  1. Declining an invite notifies the inviter only as a plain declined state, no reason required.
  2. Online presence shows only inside an active room (ARE-259).
  3. Repeated invites from one member throttle to one per day (NTF-056 tone).
  4. Blocking a member removes all peer surfaces between the two (ARE-008 area).
- **Data:** Preference rows; block list.
- **API and events:** Session routes; member routes.
- **UI:** Peer settings.
- **Repo placement:** Practice area; workspaces.
- **Dependencies:** ARE-008, ARE-255, ARE-259, NTF-056.
- **Acceptance:**
  - [ ] A blocked member cannot invite (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-261 Peer practice and teacher visibility

- **Parent / sub-features:** ARE-218.
- **What it does:** peer practice inside a teacher's workspace stays invisible to the teacher except as aggregate participation counts.
- **Rules and edge cases:**
  1. The teacher sees that peer sessions happened (counts, dates) only when the members are in their workspace and the share scope named it (ARE-008).
  2. Content of peer sessions (questions answered, scores between peers) never shows to the teacher.
  3. Members see the same scope statement before their first peer session in a workspace.
  4. Leaving the workspace ends this visibility going forward.
- **Data:** Aggregate participation rows.
- **API and events:** Analytics routes.
- **UI:** Scope notice; teacher aggregate.
- **Repo placement:** Practice area; workspaces.
- **Dependencies:** ARE-008, ARE-218, ARE-255.
- **Acceptance:**
  - [ ] Teacher responses contain no peer session content fields (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.
