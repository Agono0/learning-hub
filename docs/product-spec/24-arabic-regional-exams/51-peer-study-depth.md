# 24.51 Peer study depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-413+). Anchors: peer practice ARE-255 block, share modules (verified `share.ts`), privacy scope ARE-289.

### ARE-413 Peer practice room setup

- **Parent / sub-features:** ARE-255.
- **What it does:** learners open a practice room: a shared practice session where members answer the same questions independently, then compare.
- **Rules and edge cases:**
  1. Rooms are invite-only through share links (SHS-002 rules), never discoverable.
  2. The host picks questions from their own decks or shared exams (ARE-340 permissions apply).
  3. Room size caps at 8 (`proposal`) with the cap stated.
  4. The join screen states what room members see: answers and timing, not notes or other data (ARE-289 pattern).
  5. Rooms work offline for pre-downloaded content; comparison syncs when connected.
- **Data:** Room rows via share modules.
- **API and events:** Share routes; practice routes.
- **UI:** Room setup; join screen.
- **Repo placement:** Exams area; practice.
- **Dependencies:** ARE-255, ARE-289, ARE-340, SHS-002.
- **Acceptance:**
  - [ ] Join disclosure shown (UI test).
  - [ ] Cap enforced (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (share verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-414 Comparison view fairness

- **Parent / sub-features:** ARE-413.
- **What it does:** the post-session comparison shows everyone's answers per question without ranking members.
- **Rules and edge cases:**
  1. The view groups by question, never by member leaderboard.
  2. Names show per the members' alias choices (PFL-001).
  3. A member who has not finished shows as in-progress, not as zero.
  4. The view states that practice results are unofficial.
  5. Members leave with their own data intact; leaving hides their row for future sessions only.
- **Data:** Computed from room rows.
- **API and events:** Practice routes.
- **UI:** Comparison view.
- **Repo placement:** Practice.
- **Dependencies:** ARE-413, PFL-001.
- **Acceptance:**
  - [ ] No leaderboard ordering (UI test).
  - [ ] In-progress state correct (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-415 Peer explanation threads

- **Parent / sub-features:** ARE-413.
- **What it does:** after comparison, members attach short explanations to questions, visible to room members only.
- **Rules and edge cases:**
  1. Explanations are plain text, sanitized (verified validateCardContent).
  2. The author edits or deletes their own explanations; deletion is complete.
  3. Threads close when the room closes; content deletes with the room.
  4. No notifications push for new explanations; a badge marks unread in-room (BDG-003 rules).
  5. Moderation is the host's removal action, logged in-room.
- **Data:** Explanation rows per room.
- **API and events:** Share routes.
- **UI:** Explanation threads.
- **Repo placement:** Practice.
- **Dependencies:** ARE-413, ARE-414, BDG-003.
- **Acceptance:**
  - [ ] Deletion complete (handler test).
  - [ ] Room close deletes threads (handler test).
- **Test plan:** Handler.
- **Sources:** Repo code (cards validation verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Threads render bidi-safe.

### ARE-416 Room scheduling and reminders

- **Parent / sub-features:** ARE-413.
- **What it does:** rooms schedule for a future time with member reminders through the notification channels (NCH block).
- **Rules and edge cases:**
  1. The schedule shows in each member's timezone (TWF block).
  2. Reminders are per-member optional; the default is one reminder 30 minutes before (`proposal`).
  3. The host reschedules with member notification; old times never linger.
  4. Rooms auto-close 24 hours after their scheduled time (`proposal`) with results preserved per ARE-415 rules.
  5. Calendar export follows the FED block.
- **Data:** Room schedule rows.
- **API and events:** Share routes; notification routes.
- **UI:** Scheduling; reminders.
- **Repo placement:** Practice; notifications.
- **Dependencies:** ARE-413, FED-001, NCH-001, TWF-001.
- **Acceptance:**
  - [ ] Timezones render per member (unit test).
  - [ ] Reschedule notifies (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Times localize.

### ARE-417 Peer study privacy defaults

- **Parent / sub-features:** ARE-413.
- **What it does:** peer features default to minimum disclosure: aliases on, timing hidden, history not shared.
- **Rules and edge cases:**
  1. Each default changes per room at setup, with the privacy statement shown.
  2. The privacy dashboard (ARE-293) lists peer activity with its disclosure level.
  3. A member's global peer-privacy setting applies to every new room.
  4. Hosts cannot see more than members disclosed, enforced server-side where synced.
  5. Leaving peer features entirely is one toggle (ARE-255 rules).
- **Data:** Privacy flags per member.
- **API and events:** Share routes.
- **UI:** Privacy settings.
- **Repo placement:** Practice; settings; privacy.
- **Dependencies:** ARE-255, ARE-289, ARE-293, ARE-413.
- **Acceptance:**
  - [ ] Defaults enforced on join (handler test).
  - [ ] Global toggle disables rooms (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-418 Room accessibility parity

- **Parent / sub-features:** ARE-413.
- **What it does:** rooms meet the same accessibility bar as solo practice: screen reader flow, keyboard completion, contrast (ARE-320 block).
- **Rules and edge cases:**
  1. The comparison view (ARE-414) is fully navigable by keyboard and screen reader.
  2. Real-time-ish updates announce politely without interrupting (ARE-321 rules).
  3. All room states have text, never color-only (ARE-323).
  4. The room timer follows ARE-320 accommodations per member.
  5. Parity checks run in the same CI suite as exam accessibility.
- **Data:** None extra.
- **API and events:** Local rendering.
- **UI:** Room screens.
- **Repo placement:** Practice.
- **Dependencies:** ARE-320, ARE-321, ARE-323, ARE-413.
- **Acceptance:**
  - [ ] CI accessibility run covers rooms (CI test).
  - [ ] Accommodations apply per member (unit test).
- **Test plan:** CI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.
