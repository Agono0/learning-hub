# 08.73 Ambient focus: the notice while a session runs

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the session record code and the notification path. Everything below is our design unless a Sources line says otherwise. The session end notice is AMB-2400 and the in app indicator is AMB-1303; this covers the system notice during a session.

### AMB-7100 The notice a running session shows

- **Parent / sub-features:** child of AMB-2400, children AMB-7100.1 (content), AMB-7100.2 (timing), AMB-7100.3 (limits)
- **What it does:** Shows one quiet system notice while a session runs, so a user who left the app can see it is still going.
- **Rules and edge cases:**
  - 1. The notice states the session is running and the minutes left, and nothing else.
  - 2. It appears once, a minute after the session starts, and never repeats during the session.
  - 3. It is a low importance notification with no sound, no vibration and no badge change.
  - 4. It is gone when the session ends, and it is replaced by the end notice (AMB-2400).
  - 5. A test asserts one notice per session.
  - 6. A test asserts the notice carries the minutes left.
  - 7. A test asserts no sound or badge change.
- **Data:** session start, minutes left.
- **API and events:** none.
- **UI:** a system notification.
- **Repo placement:** session code, notification path.
- **Dependencies:** AMB-2400.
- **Acceptance:**
  - [ ] One notice.
  - [ ] Minutes left.
  - [ ] Silent, low importance.
  - [ ] Replaced at the end.
- **Test plan:** unit (notice count), integration (session run).
- **Sources:** our design.
- **Baseline:** `[ ]` no notice while running.
- **Arabic and RTL:** The notice is translated with locale digits.

### AMB-7101 A user who turned notices off

- **Parent / sub-features:** child of AMB-7100, children AMB-7101.1 (off), AMB-7101.2 (in app), AMB-7101.3 (limits)
- **What it does:** Keeps a user who turned notifications off from hearing from the app anyway, since off means off.
- **Rules and edge cases:**
  - 1. With notifications off in the app, no notice appears at any point in a session.
  - 2. With notifications off at the system level, the app does not try to route around it, and nothing appears.
  - 3. The in app indicator still works, since it is not a notification (AMB-1303).
  - 4. The app never asks again for permission after a refusal, and the settings page shows the current state.
  - 5. A test asserts no notice with notifications off in either place.
  - 6. A test asserts no second permission prompt.
  - 7. A test asserts the in app indicator still shows.
- **Data:** notification settings.
- **API and events:** none.
- **UI:** the settings page.
- **Repo placement:** notification path, settings.
- **Dependencies:** AMB-7100.
- **Acceptance:**
  - [ ] Off means off.
  - [ ] No routing around the system.
  - [ ] In app indicator stays.
  - [ ] No repeated ask.
- **Test plan:** unit (no notice), integration (permission refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a refusal.
- **Arabic and RTL:** Not applicable.

### AMB-7102 A notice that arrives late

- **Parent / sub-features:** child of AMB-7100, children AMB-7102.1 (late), AMB-7102.2 (stale), AMB-7102.3 (limits)
- **What it does:** Handles a notice the system delivers after the session has ended, since a stale notice is a wrong statement.
- **Rules and edge cases:**
  - 1. The app cancels a running notice when the session ends, and the system dropping it late is not the app's promise.
  - 2. Where a late notice still appears, it states the session is over, since the app rewrites it before delivery when it can.
  - 3. A notice never states minutes left for a session that has ended.
  - 4. The app does not keep a queue of notices to deliver later.
  - 5. A test asserts no notice states minutes left after the end.
  - 6. A test asserts the queue does not exist.
  - 7. A test asserts the notice is cancelled at the end.
- **Data:** session end.
- **API and events:** none.
- **UI:** a system notification.
- **Repo placement:** notification path.
- **Dependencies:** AMB-7100.
- **Acceptance:**
  - [ ] Cancelled at the end.
  - [ ] Never stale minutes.
  - [ ] No delivery queue.
  - [ ] Rewritten when possible.
- **Test plan:** unit (cancel), integration (late delivery).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a late notice.
- **Arabic and RTL:** The notice is translated.

### AMB-7103 Two sessions in a row

- **Parent / sub-features:** child of AMB-7100, children AMB-7103.1 (second), AMB-7103.2 (break), AMB-7103.3 (limits)
- **What it does:** Keeps a second session's notice from stacking on the first one's, since two notices for one habit is noise.
- **Rules and edge cases:**
  - 1. A second session started after the first ends gets its own single notice, and the first notice is gone.
  - 2. Two notices never sit in the shade at once for the same session habit.
  - 3. A break between sessions does not produce a notice.
  - 4. The notice for a second session states that session's minutes, not the first's.
  - 5. A test asserts one notice at a time.
  - 6. A test asserts a break produces none.
  - 7. A test asserts the second notice carries its own minutes.
- **Data:** session count.
- **API and events:** none.
- **UI:** a system notification.
- **Repo placement:** notification path.
- **Dependencies:** AMB-7100.
- **Acceptance:**
  - [ ] One notice at a time.
  - [ ] Break is silent.
  - [ ] Own minutes.
  - [ ] First notice gone.
- **Test plan:** integration (two sessions), unit (dedupe).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a second session.
- **Arabic and RTL:** The notice is translated with locale digits.

### AMB-7104 What the running notice does not do

- **Parent / sub-features:** child of AMB-7100, children AMB-7104.1 (no nag), AMB-7104.2 (wording), AMB-7104.3 (limits)
- **What it does:** Keeps the notice from becoming a reminder to work, since the app is not a supervisor.
- **Rules and edge cases:**
  - 1. The notice never invites the user back, asks how it is going or states that the user is doing well.
  - 2. It never appears when no session is running.
  - 3. It carries no streak, no goal and no daily total.
  - 4. No copy on it uses an exclamation mark or a praise word.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no notice without a session.
  - 7. A test asserts no praise or streak field on the notice.
- **Data:** none.
- **API and events:** none.
- **UI:** the notice.
- **Repo placement:** notification path.
- **Dependencies:** AMB-7100.
- **Acceptance:**
  - [ ] No invitation or praise.
  - [ ] Only during a session.
  - [ ] No streak or goal.
  - [ ] No exclamation.
- **Test plan:** unit (notice payload), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
