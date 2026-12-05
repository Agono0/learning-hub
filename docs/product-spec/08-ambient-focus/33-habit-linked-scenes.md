# 08.33 Ambient focus: scenes linked to habits and routines

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-habit-review.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/habits.ts`, `apps/web/app/habits/page.tsx` and `apps/web/app/focus/page.tsx`. Everything below is our design unless a Sources line says otherwise. This file fills the AMB-400 id block, which was left open.

### AMB-400 A scene attached to a habit

- **Parent / sub-features:** child of AMB-300, children AMB-400.1 (link), AMB-400.2 (scope), AMB-400.3 (limits)
- **What it does:** Lets a user attach a scene and soundscape to a habit they already track, so starting that habit starts the session in the right setting.
- **Rules and edge cases:**
  - 1. A habit can carry one scene and one soundscape, chosen by the user, or none.
  - 2. Starting a session from a habit uses those settings, and the start screen states them (AMB-2700).
  - 3. The attachment is a display setting only: it never marks the habit done and never changes the habit's schedule.
  - 4. Removing the attachment leaves both the habit and the scene unchanged.
  - 5. A scene that no longer exists on the device falls back to the default scene with a note, and the habit keeps the reference so it can resolve later.
  - 6. The attachment is local to the device, because scene and sound availability is local.
  - 7. A habit with no attachment starts with the mode's last used settings.
- **Data:** habit scene and soundscape reference.
- **API and events:** none.
- **UI:** scene and sound fields on the habit's own settings.
- **Repo placement:** `packages/core/src/habits.ts`, focus start view.
- **Dependencies:** AMB-300, AMB-2700.
- **Acceptance:**
  - [ ] One scene and one soundscape per habit.
  - [ ] Never marks a habit done.
  - [ ] Missing scene falls back with a note.
  - [ ] Local only.
- **Test plan:** integration (attach, start from the habit), unit (missing scene fallback).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/attachment.ts` holds one scene and one soundscape or none, the attachment that marks nothing and changes no schedule, removal that leaves both sides alone, the default scene fallback that keeps the reference, the attachment staying local to the device and the mode last used settings for a habit with none; the picker is not built.
- **Arabic and RTL:** Habit names keep their direction; the scene fields are translated.

### AMB-401 Starting a session from a habit

- **Parent / sub-features:** child of AMB-400, children AMB-401.1 (start), AMB-401.2 (length), AMB-401.3 (limits)
- **What it does:** Turns a habit check in into an offer to run a session with it, without ever running one automatically.
- **Rules and edge cases:**
  - 1. Ticking a habit that has a scene offers a session start in one line, and the offer can be dismissed and stays dismissed for that check in.
  - 2. The offered length is the habit's own target duration if it has one, otherwise the mode default.
  - 3. No session starts without a confirmation, and no offer appears on a habit without a scene.
  - 4. Ticking a habit while a session is running offers nothing, to avoid interrupting.
  - 5. The session started from a habit records the habit as its subject, in the user's own habit name.
  - 6. Unticking a habit does not end a session that was started from it.
  - 7. The offer never appears in a shared or public view of habits.
- **Data:** habit to session link on the session record.
- **API and events:** none.
- **UI:** a one line offer after a habit check in.
- **Repo placement:** habits page, focus start view.
- **Dependencies:** AMB-400.
- **Acceptance:**
  - [ ] Offer only, never automatic.
  - [ ] Length from the habit target or the mode default.
  - [ ] No offer during a running session.
  - [ ] Never in a shared view.
- **Test plan:** integration (tick a habit and start), unit (no offer cases).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/habit-start.ts` holds the one line offer after a tick, the length from the habit target or the mode default, no offer without a scene, during a session, after a dismissal or in a shared view, the confirmation before any start, the habit name as the session subject and the session that survives an untick; the offer line is not built.
- **Arabic and RTL:** The offer line is translated; the habit name keeps its direction.

### AMB-402 A routine that chains a few sessions

- **Parent / sub-features:** child of AMB-400, children AMB-402.1 (chain), AMB-402.2 (control), AMB-402.3 (limits)
- **What it does:** Lets a user define a short routine of two or three sessions with gaps, and run it as a sequence they stay in control of.
- **Rules and edge cases:**
  - 1. A routine has at most three steps, each with a length, a scene and a soundscape.
  - 2. Steps run in order, and each step's start needs the user's action; nothing chains automatically.
  - 3. Between steps the app shows the next step and a start action, with no countdown pressure and no auto start.
  - 4. A step can be skipped, and skipping records nothing about why.
  - 5. Ending the routine early keeps the sessions already completed as their own records.
  - 6. A routine never runs across days; a routine left mid way after 6 hours is closed and its remaining steps are dropped.
  - 7. Routine progress is not a score, and there is no completion percentage.
- **Data:** routine definition, per run progress.
- **API and events:** none.
- **UI:** a routine runner with next step and start.
- **Repo placement:** focus start view, habits.
- **Dependencies:** AMB-401, AMB-2700.
- **Acceptance:**
  - [ ] Three steps maximum.
  - [ ] Every step needs a start action.
  - [ ] Skip is silent.
  - [ ] 6 hour stale close.
- **Test plan:** integration (run a three step routine), time travel test (leave a routine open 7 hours).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/routine.ts` holds the three step ceiling with per step validation, each step started by hand with no countdown, skipping that records no reason, the finished sessions kept when a routine ends early, the six hour abandon window and no score or completion percentage; the routine view is not built.
- **Arabic and RTL:** Runner labels translated; the step list mirrors.

### AMB-403 When a habit is missed

- **Parent / sub-features:** child of AMB-400, children AMB-403.1 (silence), AMB-403.2 (no scene change), AMB-403.3 (limits)
- **What it does:** Makes sure a missed habit has no effect on scenes, sounds or the app's tone, so the ambient layer never becomes a nag.
- **Rules and edge cases:**
  - 1. A missed habit triggers no scene change, no sound and no badge anywhere in the focus view.
  - 2. The app never dims, greys or otherwise marks a scene because a habit was missed.
  - 3. No copy refers to a streak, a lapse or getting back on track.
  - 4. A habit with a scene attached shows the same scene settings whether or not it was done recently.
  - 5. Nothing about habit completion is shown in the ambient scene, on a shared display or in a room.
  - 6. The only place a missed habit appears is the habit list the user opened.
  - 7. Wording about habits is checked by the prohibited terms test used for the other statements in this folder.
- **Data:** none.
- **API and events:** none.
- **UI:** none in the ambient layer.
- **Repo placement:** ambient renderer, habits.
- **Dependencies:** AMB-400.
- **Acceptance:**
  - [ ] No scene or sound reaction.
  - [ ] No streak or lapse wording.
  - [ ] Nothing on shared surfaces.
  - [ ] Wording tested.
- **Test plan:** review (no habit state read by the ambient renderer), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/missed.ts` holds the empty list of effects on the focus view, the attached scene that reads the same either way, the habit list as the only place a miss appears and the prohibited streak and lapse wording with the shared terms test; no screen reacts, so nothing is wired.
- **Arabic and RTL:** Not applicable; no text is added to the ambient layer.

### AMB-404 Habits that share a device

- **Parent / sub-features:** child of AMB-400, children AMB-404.1 (separation), AMB-404.2 (shared device), AMB-404.3 (limits)
- **What it does:** Keeps one person's habit linked scenes out of another person's view on a shared device.
- **Rules and edge cases:**
  - 1. Habit attachments are stored per account, not per device, and a signed out device shows none.
  - 2. On a device marked shared (AMB-2605), habit attachments are hidden from the start screen until a user signs in.
  - 3. A shared device never lists habit names, scene names or sound names from another account.
  - 4. Signing out removes the habit attachments from the local cache on a shared device.
  - 5. A person using a shared device without signing in can start a session with default settings only.
  - 6. The app never shows a count or preview of another person's habits.
  - 7. A test asserts the shared device start screen reads no habit store.
- **Data:** per account habit attachments.
- **API and events:** none.
- **UI:** none beyond the start screen hiding attachments.
- **Repo placement:** habits, device settings.
- **Dependencies:** AMB-400, AMB-2605.
- **Acceptance:**
  - [ ] Per account storage.
  - [ ] Hidden on a shared device until sign in.
  - [ ] Cleared on sign out.
  - [ ] Defaults only when signed out.
- **Test plan:** manual script (two accounts on one device), unit (sign out cleanup).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/shared-device.ts` holds attachments per account with none signed out, the shared device start screen that shows nothing before sign in and defaults only after, no foreign names or counts, the local cache cleared on sign out and the start screen that reads no habit store; the device switch is not wired.
- **Arabic and RTL:** Not applicable beyond translated sign in prompts.

### AMB-405 Reviewing habit linked sessions

- **Parent / sub-features:** child of AMB-400, children AMB-405.1 (view), AMB-405.2 (neutrality), AMB-405.3 (limits)
- **What it does:** Shows which habits sessions actually came from, as counts of time, without turning a habit into a performance metric.
- **Rules and edge cases:**
  - 1. The habits view shows time spent in sessions per habit for the last 30 days, as a duration.
  - 2. No completion rate, ratio or comparison between habits is shown.
  - 3. A habit with no sessions shows zero time, not a warning.
  - 4. Private sessions are excluded and the view says so (AMB-3103).
  - 5. The view reads session records only, never the habit's own schedule.
  - 6. A habit renamed keeps its past time, because the link is by habit id and the name is displayed as it is now.
  - 7. The view can be exported as a plain table of habit names and durations.
- **Data:** session durations per habit.
- **API and events:** none.
- **UI:** a durations row on each habit.
- **Repo placement:** habits view, session records.
- **Dependencies:** AMB-401, AMB-3104.
- **Acceptance:**
  - [ ] Durations only, 30 day window.
  - [ ] No completion rate or comparison.
  - [ ] Private sessions excluded and stated.
  - [ ] Rename keeps history.
- **Test plan:** unit (aggregation and rename), export test.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/review.ts` holds the thirty day window, time per habit as a duration with private sessions left out and zero for a habit with none, no rate or comparison, the private sessions note, the session records as the only source, the rename that keeps the time and the plain table export; the habits view is not built.
- **Arabic and RTL:** Durations use locale digits; the row mirrors.

### AMB-406 What habit linking is not

- **Parent / sub-features:** child of AMB-400, children AMB-406.1 (no inference), AMB-406.2 (no automation), AMB-406.3 (review)
- **What it does:** States that linking a scene to a habit is a convenience the user set up, not a routine the app inferred or enforces.
- **Rules and edge cases:**
  - 1. The app never creates a habit from session history, and never suggests one from usage times.
  - 2. The app never suggests a scene for a habit based on the time of day, the subject or past sessions.
  - 3. The app never starts a session on a schedule because a habit is due.
  - 4. No copy describes the user as building a routine, staying consistent or improving.
  - 5. The help text says the link is a display shortcut the user made.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. Nothing about practice or religion is inferred from a habit's name, language or timing (LANES rule 9 applied locally).
- **Data:** help text.
- **API and events:** none.
- **UI:** one line in the habit's scene settings.
- **Repo placement:** habits settings, strings file.
- **Dependencies:** AMB-400.
- **Acceptance:**
  - [ ] No habit creation or suggestion.
  - [ ] No scheduled auto start.
  - [ ] No consistency or improvement wording.
  - [ ] No inference about practice or religion.
- **Test plan:** review (no suggestion path), copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/habit-link/not-linking.ts` holds the refusals: no habit from history, no suggestion, no scene suggestion, nothing started because a habit is due, the prohibited progress wording, the help text that says the link is a display shortcut and the refusal to infer practice or religion; the settings copy is not written.
- **Arabic and RTL:** The line is translated with the same limits; no suggestion is added in translation.
