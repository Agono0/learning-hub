# 08.37 Ambient focus: diagnostics and crash reports

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts` and `packages/core/src/focus-lock/battery.ts`. Everything below is our design unless a Sources line says otherwise. Diagnostics exist to fix the app, not to learn about the person using it.

### AMB-3500 What a diagnostics bundle contains

- **Parent / sub-features:** child of AMB-600, children AMB-3500.1 (contents), AMB-3500.2 (excluded), AMB-3500.3 (limits)
- **What it does:** Collects the facts needed to debug a session problem into one bundle the user can inspect and choose to send.
- **Rules and edge cases:**
  - 1. The bundle contains: app version, platform and shell, audio graph state, last 200 diagnostic events, session state at the time, and the typed error states seen.
  - 2. It never contains note text, reflection text, journal entries, habit names, subject names or page content.
  - 3. It never contains a precise location, an IP address, a device identifier or an account identifier beyond a random bundle id.
  - 4. A preview shows the bundle as plain text before anything is sent, and the user can remove any line.
  - 5. The bundle is created only when the user asks for it, and never in the background.
  - 6. A bundle is capped at 1 MB and the preview says when older events were dropped to fit.
  - 7. A test asserts the bundle builder reads no content store.
- **Data:** diagnostics events and session state snapshot.
- **API and events:** none.
- **UI:** a diagnostics screen with a preview and a send action.
- **Repo placement:** diagnostics, focus page.
- **Dependencies:** AMB-600.
- **Acceptance:**
  - [ ] Five contents named.
  - [ ] No notes, subjects or page content.
  - [ ] No location, IP or device id.
  - [ ] Preview before send, line removable.
- **Test plan:** unit (bundle builder read test), integration (create and inspect a bundle), size test.
- **Sources:** our design.
- **Baseline:** `[ ]` no diagnostics bundle.
- **Arabic and RTL:** The preview is monospace and LTR; labels are translated.

### AMB-3501 A crash during a session

- **Parent / sub-features:** child of AMB-3500, children AMB-3501.1 (capture), AMB-3501.2 (recovery), AMB-3501.3 (limits)
- **What it does:** Keeps the session recoverable after a crash and offers a bundle the user can send, without sending anything on its own.
- **Rules and edge cases:**
  - 1. On the next start after a crash, the app offers to continue the session (AMB-2900 rule 2) and shows one line that the app closed unexpectedly.
  - 2. The crash record is kept locally for 7 days and included in a diagnostics bundle only if the user creates one.
  - 3. No crash report is ever sent automatically, and there is no opt in auto send.
  - 4. The crash record holds a typed error state and a stack trace, and never session content.
  - 5. A crash during a break is recorded as a break interruption (AMB-2903).
  - 6. The offer to continue and the offer to send diagnostics are separate actions, and declining one does not affect the other.
  - 7. A repeated crash in the same session start is counted and the count appears in the bundle, so a loop is visible.
- **Data:** crash records kept locally.
- **API and events:** none.
- **UI:** one line on the next start and a separate send action.
- **Repo placement:** focus page, diagnostics.
- **Dependencies:** AMB-3500, AMB-2900.
- **Acceptance:**
  - [ ] Never sent automatically.
  - [ ] 7 day local retention.
  - [ ] No session content in the record.
  - [ ] Repeat count in the bundle.
- **Test plan:** failure test (force a crash), unit (retention), review (no auto send path).
- **Sources:** our design.
- **Baseline:** `[ ]` no crash capture.
- **Arabic and RTL:** The line is translated; the stack trace stays LTR.

### AMB-3502 Audio problems and what is recorded

- **Parent / sub-features:** child of AMB-3500, children AMB-3502.1 (events), AMB-3502.2 (state), AMB-3502.3 (limits)
- **What it does:** Records enough about audio failures to tell a device problem from a pack problem, without recording what the user heard.
- **Rules and edge cases:**
  - 1. Audio events recorded are: context state changes, failed file loads with the file name, limiter activations, and duck depth at the time.
  - 2. No audio is captured, sampled, fingerprinted or stored; there is no recording feature in the app at all.
  - 3. The bundle records the pack id and version, and never the pack's audio content.
  - 4. Limiter activations are counted per session, not per second, so the bundle stays small.
  - 5. A failed load names the file inside the pack, which is the publisher's file name, not the user's.
  - 6. The audio graph state is described as node kinds and gains, never as waveforms.
  - 7. A test asserts the diagnostics path opens no audio input.
- **Data:** audio diagnostic events.
- **API and events:** none.
- **UI:** audio events listed in the preview.
- **Repo placement:** diagnostics, audio engine.
- **Dependencies:** AMB-3500, AMB-2000.
- **Acceptance:**
  - [ ] Four audio event kinds.
  - [ ] No audio capture of any kind.
  - [ ] Pack id and version only.
  - [ ] No audio input opened.
- **Test plan:** unit (no input device test), integration (force a load failure), review (event list).
- **Sources:** our design.
- **Baseline:** `[ ]` no audio diagnostics.
- **Arabic and RTL:** Not applicable; audio events are language neutral.

### AMB-3503 Session timing problems

- **Parent / sub-features:** child of AMB-3500, children AMB-3503.1 (timing), AMB-3503.2 (clock), AMB-3503.3 (limits)
- **What it does:** Records what the timer did so a wrong session length can be explained, without storing what the person was doing.
- **Rules and edge cases:**
  - 1. Timing events recorded are: start, pause, resume, break start and end, session end, restore and clock jump.
  - 2. Each event carries a monotonic offset and a wall clock time, so a jump is visible in the bundle.
  - 3. No event records activity, focus, presence or input frequency.
  - 4. The bundle includes the timer's own accounting of work, break and away time, which is what the record shows.
  - 5. A session restored after a crash shows the gap between the last event and the restore.
  - 6. Timing events are kept for the same 7 days as crash records and no longer.
  - 7. A test asserts no event field can hold a duration of user activity beyond the session's own accounting.
- **Data:** timing events.
- **API and events:** none.
- **UI:** timing events in the preview.
- **Repo placement:** diagnostics, session state.
- **Dependencies:** AMB-3500, AMB-3003.
- **Acceptance:**
  - [ ] Seven timing event kinds.
  - [ ] Monotonic and wall clock both recorded.
  - [ ] No activity or presence data.
  - [ ] 7 day retention.
- **Test plan:** unit (event schema test), integration (force a clock jump and read the bundle).
- **Sources:** our design.
- **Baseline:** `[ ]` no timing diagnostics.
- **Arabic and RTL:** Not applicable beyond translated labels.

### AMB-3504 Sending a bundle

- **Parent / sub-features:** child of AMB-3500, children AMB-3504.1 (send), AMB-3504.2 (after), AMB-3504.3 (limits)
- **What it does:** Sends a bundle only when the user chooses, tells them where it went, and keeps no copy on the device afterwards.
- **Rules and edge cases:**
  - 1. Sending is one action from the preview, with the destination described in one line.
  - 2. The bundle is sent over the app's normal connection and carries a random bundle id, not an account id.
  - 3. After sending, the app states that it was sent and offers to delete the local copy, which it does immediately if chosen.
  - 4. The local bundle is deleted automatically after 24 hours whether or not the user deletes it.
  - 5. A failed send keeps the bundle locally and says so, without retrying on its own.
  - 6. The app never asks the user to describe the problem in a text field, since the bundle is the report.
  - 7. No bundle is ever sent to a third party service; the destination is the app's own support endpoint.
- **Data:** bundle id and send state.
- **API and events:** none.
- **UI:** a send action, a confirmation and a delete action.
- **Repo placement:** diagnostics.
- **Dependencies:** AMB-3500.
- **Acceptance:**
  - [ ] One action send with the destination stated.
  - [ ] Random bundle id only.
  - [ ] 24 hour local deletion.
  - [ ] No retry on its own.
- **Test plan:** integration (send, confirm, check local deletion), failure test (offline send).
- **Sources:** our design.
- **Baseline:** `[ ]` no send path.
- **Arabic and RTL:** Destination line and confirmation are translated; the bundle content is LTR.

### AMB-3505 Diagnostics on a shared device

- **Parent / sub-features:** child of AMB-3500, children AMB-3505.1 (visibility), AMB-3505.2 (content), AMB-3505.3 (limits)
- **What it does:** Keeps one person's diagnostics off a shared device, since a bundle can still describe a session's shape even without its content.
- **Rules and edge cases:**
  - 1. On a device marked shared (AMB-2605), the diagnostics screen is reachable only after sign in.
  - 2. Signing out deletes any unsent bundle and any crash record on that device.
  - 3. A bundle created on a shared device includes no session subject and no habit name, consistent with the shared device rules.
  - 4. The diagnostics screen never lists another person's bundles or crash records.
  - 5. A person signed out can still get a plain error message but cannot create a bundle.
  - 6. Nothing on a shared display shows diagnostics controls.
  - 7. A test asserts the shared device start screen reads no diagnostics store.
- **Data:** per account diagnostics state.
- **API and events:** none.
- **UI:** none beyond hiding the diagnostics entry.
- **Repo placement:** diagnostics, device settings.
- **Dependencies:** AMB-3500, AMB-2605.
- **Acceptance:**
  - [ ] Sign in required on shared devices.
  - [ ] Sign out deletes unsent bundles.
  - [ ] No subject or habit name in a shared device bundle.
  - [ ] No cross account listing.
- **Test plan:** manual script (two accounts on one device), unit (sign out cleanup).
- **Sources:** our design.
- **Baseline:** `[ ]` no shared device rules.
- **Arabic and RTL:** Not applicable beyond translated sign in prompts.

### AMB-3506 What diagnostics never become

- **Parent / sub-features:** child of AMB-3500, children AMB-3506.1 (no telemetry), AMB-3506.2 (no profiling), AMB-3506.3 (review)
- **What it does:** States that diagnostics are for fixing faults and are never a telemetry channel, a usage measure or a way to profile a person.
- **Rules and edge cases:**
  - 1. The app sends no usage analytics, no event stream and no heartbeat; the only outbound diagnostic is a bundle the user sends.
  - 2. No diagnostic event is used to compute a product metric about a person, and no such metric exists.
  - 3. Diagnostics never feed personalisation, recommendations or ranking.
  - 4. The app does not ask for permission to collect diagnostics in the background, because it does not collect them.
  - 5. The help text says all of this in two sentences.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. A test asserts no diagnostics event is sent on a schedule.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in the diagnostics screen help.
- **Repo placement:** diagnostics, strings file.
- **Dependencies:** AMB-3500.
- **Acceptance:**
  - [ ] No analytics, stream or heartbeat.
  - [ ] No person level metric.
  - [ ] No background collection permission.
  - [ ] No scheduled send.
- **Test plan:** unit (no scheduled send test), review (no analytics path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentences are translated with the same limits.
