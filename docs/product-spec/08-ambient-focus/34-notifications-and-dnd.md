# 08.34 Ambient focus: notifications and do not disturb

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/notifications-catalogue.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts` and `packages/core/src/focus-lock/battery.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-3200 Do not disturb for a session

- **Parent / sub-features:** child of AMB-500, children AMB-3200.1 (setting), AMB-3200.2 (scope), AMB-3200.3 (limits)
- **What it does:** Offers to quiet the app's own notifications during a session, so the ambient layer does not compete with the focus it is meant to support.
- **Rules and edge cases:**
  - 1. Do not disturb is a per session setting, off by default, and stated on the start screen summary (AMB-2700).
  - 2. When on, the app suppresses its own in app banners and chimes except break reminders, which the user can also suppress.
  - 3. It never touches the device's own do not disturb, notification settings or other apps.
  - 4. It never suppresses an error the user must act on, such as audio failing or a session record failing to save; those appear as a single quiet line.
  - 5. The setting applies only while the session runs and ends with it.
  - 6. The start screen states exactly which notifications are suppressed, in one line.
  - 7. The app never claims to silence the phone or to block other apps' notifications.
- **Data:** per session do not disturb flag.
- **API and events:** none.
- **UI:** a toggle on the start screen and a quiet line area for errors.
- **Repo placement:** focus page, notification layer.
- **Dependencies:** AMB-500, AMB-2700.
- **Acceptance:**
  - [ ] Off by default, per session.
  - [ ] Break reminders suppressible too.
  - [ ] Never touches device settings.
  - [ ] Errors still shown as one line.
- **Test plan:** manual script (session with do not disturb on, force an audio error), review (no device API use).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/dnd.ts` holds the per session flag off by default, banners and chimes suppressed with break reminders suppressible too, an error still shown as one quiet line, no touch on the device's own settings, the setting ending with the session, and the one line start summary; the toggle and the quiet line area are not built.
- **Arabic and RTL:** Toggle and summary line translated; the quiet line area mirrors.

### AMB-3201 The few notifications the app sends

- **Parent / sub-features:** child of AMB-3200, children AMB-3201.1 (list), AMB-3201.2 (off), AMB-3201.3 (limits)
- **What it does:** Keeps the app's notification surface small and named, so a user knows everything it might ever send.
- **Rules and edge cases:**
  - 1. The app sends at most four kinds: a break reminder, a session end, a sync failure that needs the user, and a security notice about their account.
  - 2. No marketing, streak, re engagement or reminder to come back is ever sent.
  - 3. Each kind can be turned off individually except the security notice.
  - 4. A session end notice is sent only when the user is not looking at the session view, and never more than once per session.
  - 5. A sync failure notice is sent at most once per day per device.
  - 6. Every notice names what happened in one sentence and offers one action.
  - 7. The settings page lists all four kinds with their current state, so the whole surface is visible in one place.
- **Data:** notification preferences per kind.
- **API and events:** none.
- **UI:** a notification settings list.
- **Repo placement:** notification layer, settings.
- **Dependencies:** AMB-3200.
- **Acceptance:**
  - [ ] Four kinds maximum, listed.
  - [ ] No marketing or re engagement ever.
  - [ ] Security notice cannot be turned off.
  - [ ] One sentence and one action each.
- **Test plan:** review (notification catalogue), unit (rate limits), UI (settings list).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/catalogue.ts` holds the four kinds, every kind switchable except the security notice, the session end notice sent once and only when the view is not visible, the once a day sync failure limit, no marketing kind, one sentence and one action per notice, and the settings rows for all four; the settings list is not built.
- **Arabic and RTL:** Settings list translated; notices follow the user's language.

### AMB-3202 When a session ends while the user is away

- **Parent / sub-features:** child of AMB-3200, children AMB-3202.1 (notice), AMB-3202.2 (quiet), AMB-3202.3 (limits)
- **What it does:** Decides whether the app tells a user their session ended while they were not looking, and how quietly.
- **Rules and edge cases:**
  - 1. If the session view is not visible at the end, one notice is shown on return, in app, and no push is sent.
  - 2. The notice says the session ended and its length, and offers to start another, and nothing else.
  - 3. No notice is sent if the user ended the session themselves.
  - 4. No notice is sent for a discarded session (AMB-2706).
  - 5. A notice is never repeated on a second visit; it is dismissed once and gone.
  - 6. On a shared device the notice carries no session length (AMB-2605 rules apply).
  - 7. The notice never uses urgency words or a count of missed sessions.
- **Data:** pending notice per device.
- **API and events:** none.
- **UI:** an in app notice on return.
- **Repo placement:** focus page, notification layer.
- **Dependencies:** AMB-3201, AMB-1600.
- **Acceptance:**
  - [ ] One in app notice, no push.
  - [ ] Names length and offers a restart only.
  - [ ] Nothing for self ended or discarded sessions.
  - [ ] No length on shared devices.
- **Test plan:** manual script (start a session and navigate away), unit (no duplicate notice).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/away-notice.ts` holds the one in app notice on return with the session length and a start another action, no push, nothing for a self ended or discarded session, no length on a shared device, one dismissal and no repeat, and the urgency wording check; the in app notice is not built.
- **Arabic and RTL:** Notice text translated; length uses locale digits.

### AMB-3203 Notifications during a break

- **Parent / sub-features:** child of AMB-3200, children AMB-3203.1 (allowed), AMB-3203.2 (sound), AMB-3203.3 (limits)
- **What it does:** Lets a break be the one time the app may speak, if the user wants it to, without making the break noisy by default.
- **Rules and edge cases:**
  - 1. Break end reminders are allowed during a break only if the user turned them on, and the default is on for the break end and off for anything else.
  - 2. A break end reminder uses the scene change by default and a chime only if the user chose one (AMB-2501).
  - 3. No other app notification is shown during a break, including the session end notice, which waits until the break ends.
  - 4. A break reminder never repeats and never escalates in volume or urgency.
  - 5. A break in a room produces no notification of any kind.
  - 6. On a shared display the break end is shown as a scene change with no sound.
  - 7. Break notifications are listed in the notification settings with the other kinds.
- **Data:** break notification preferences.
- **API and events:** none.
- **UI:** break notification settings.
- **Repo placement:** notification layer, focus page.
- **Dependencies:** AMB-3201, AMB-2501.
- **Acceptance:**
  - [ ] Break end on by default, others off.
  - [ ] Scene change by default.
  - [ ] No repeats or escalation.
  - [ ] Nothing in a room.
- **Test plan:** manual script (break with each setting), review (room path sends nothing).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/break-notices.ts` holds the break end on by default as a scene change, the session end notice held until the break ends, no other notice during a break, no repeat and no escalation, nothing in a room, a silent scene change on a shared display, and the settings listing; the break notification settings are not built.
- **Arabic and RTL:** Settings labels translated; the scene change carries no text.

### AMB-3204 Notifications the app will not send

- **Parent / sub-features:** child of AMB-3200, children AMB-3204.1 (prohibited), AMB-3204.2 (wording), AMB-3204.3 (review)
- **What it does:** Names the notification types the app will never send, so the quiet is a promise and not an accident of the current build.
- **Rules and edge cases:**
  - 1. The app never sends a notification about a streak, a missed day, a habit, a goal or a comparison with other people.
  - 2. It never sends a reminder to use the app, a digest, a summary email or a re engagement message.
  - 3. It never sends a notification containing another person's activity, such as a room starting or a partner finishing.
  - 4. It never sends a notification about a note, a reflection or a journal entry, because those are private writing (AMB-2606).
  - 5. No notification uses urgency, scarcity or a countdown.
  - 6. The list of prohibited kinds appears in the notification settings help, in one short list.
  - 7. A test asserts the notification catalogue contains only the four allowed kinds (AMB-3201).
- **Data:** prohibited list text.
- **API and events:** none.
- **UI:** a help list in notification settings.
- **Repo placement:** notification layer, strings file.
- **Dependencies:** AMB-3201.
- **Acceptance:**
  - [ ] Prohibited kinds named.
  - [ ] No other person's activity.
  - [ ] No urgency wording.
  - [ ] Catalogue test enforces the four kinds.
- **Test plan:** unit (catalogue test), copy review, review (no re engagement path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/prohibited.ts` holds the named prohibited kinds (streak, missed day, habit, goal, comparison, reminder to use, digest, summary email, re engagement, another person's activity, note, reflection, journal), the catalogue test that keeps the shipped list to the four allowed kinds, the urgency wording list, and the one block of help text; the help block in notification settings is not built.
- **Arabic and RTL:** The list is translated with the same promises; no softer wording in translation.

### AMB-3205 Notification timing and quiet hours

- **Parent / sub-features:** child of AMB-3200, children AMB-3205.1 (quiet hours), AMB-3205.2 (queue), AMB-3205.3 (limits)
- **What it does:** Lets a user set hours when the app stays silent, and decides what happens to a notice that would have arrived then.
- **Rules and edge cases:**
  - 1. Quiet hours are one window per day, set by the user, off by default, and applied on the device clock.
  - 2. A notice due inside quiet hours is held and shown once when the window ends, if it is still relevant.
  - 3. A held notice that is no longer relevant, such as a session end notice for a session the user already saw, is dropped rather than shown.
  - 4. Security notices ignore quiet hours, because an account problem should not wait.
  - 5. Quiet hours never block the app from working, only from speaking.
  - 6. Quiet hours are per device and never synced, like other device settings.
  - 7. Nothing is inferred about a person's sleep from their quiet hours; the window is only a setting.
- **Data:** quiet hours window per device, held notice queue.
- **API and events:** none.
- **UI:** a quiet hours control in notification settings.
- **Repo placement:** notification layer, settings.
- **Dependencies:** AMB-3201, AMB-3001.
- **Acceptance:**
  - [ ] One window, off by default.
  - [ ] Held notices shown once or dropped.
  - [ ] Security notices bypass.
  - [ ] No sleep inference.
- **Test plan:** time travel test (cross the window with a held notice), unit (relevance drop).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/quiet-hours.ts` holds one window per day off by default on the device clock including a window across midnight, a relevant notice held and shown once, a stale one dropped, the security notice never held, quiet hours blocking speaking but not working, per device with no sync, and no inference about sleep; the quiet hours control is not built.
- **Arabic and RTL:** Times shown in the user's format; labels translated.

### AMB-3206 What do not disturb does not do

- **Parent / sub-features:** child of AMB-3200, children AMB-3206.1 (limits), AMB-3206.2 (wording), AMB-3206.3 (review)
- **What it does:** States plainly that the app quiets itself and nothing else, so a user does not rely on it to silence their phone.
- **Rules and edge cases:**
  - 1. The help text says the app quiets its own notifications only and that the device's own settings decide everything else.
  - 2. No copy says a session is distraction free, uninterrupted or protected.
  - 3. The app never asks for permission to change device notification settings and never offers to.
  - 4. No copy claims a session blocks other apps, calls or messages.
  - 5. The wording is checked by the prohibited terms test used for the other statements in this folder.
  - 6. The statement appears once in the session start summary help, not as a modal.
  - 7. A test asserts the app calls no device notification API.
- **Data:** help text.
- **API and events:** none.
- **UI:** one line of help on the start screen.
- **Repo placement:** focus page, strings file.
- **Dependencies:** AMB-3200.
- **Acceptance:**
  - [ ] App only, stated.
  - [ ] No distraction free claim.
  - [ ] No device API call.
  - [ ] Appears once.
- **Test plan:** copy review, unit (no device API import), review (permissions requested).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/notifications/dnd-statement.ts` holds the sentence that the setting quiets this app only, the prohibited claims list with its wording check, no device notification permission request, no device notification API call, and the start screen help placement rather than a modal; the help line is not built.
- **Arabic and RTL:** The line is translated with the same limits; no stronger promise in translation.
