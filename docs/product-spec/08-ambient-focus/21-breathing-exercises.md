# 08.21 Ambient focus: breathing and grounding breaks

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-breathing.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/speech.ts` and `packages/core/src/circadian` (dimming helpers). Everything below is our design unless a Sources line says otherwise. Nothing in this file is medical advice; the exercises are a short break feature with stated limits.

### AMB-2100 What a breathing break is

- **Parent / sub-features:** child of AMB-010, children AMB-2100.1 (scope), AMB-2100.2 (entry), AMB-2100.3 (limits)
- **What it does:** A short guided breathing exercise can run between sessions or during a break, with a visual pacer and optional sound, lasting between one and five minutes.
- **Rules and edge cases:**
  - 1. Exercises are 1, 2, 3 or 5 minutes; there is no open ended mode.
  - 2. Entry points: the break offer (AMB-1602), the ambient screen menu and the session end panel.
  - 3. An exercise is not a session; it never counts as focus time and never affects streaks.
  - 4. The pacer is a simple expanding and contracting shape with a text label ("breathe in", "hold", "breathe out").
  - 5. Every exercise can be stopped at any time with one control and no confirmation.
  - 6. The feature carries a one line note that it is a relaxation aid, not medical advice or treatment, shown the first time and available in the help text afterwards.
  - 7. Nothing about breathing is inferred from the user's location, language or profile; the user chooses to start it.
- **Data:** exercise length and pattern choice.
- **API and events:** events `breathing.started`, `breathing.stopped`.
- **UI:** a pacer with a label, a time remaining and a stop control.
- **Repo placement:** focus screen, new `packages/core/src/ambient/breathing.ts`.
- **Dependencies:** AMB-010, AMB-1602.
- **Acceptance:**
  - [ ] Four fixed lengths.
  - [ ] Never counted as focus time.
  - [ ] Stoppable in one action.
  - [ ] Non medical note present.
- **Test plan:** UI (start and stop from each entry point), unit (not counted in stats), copy review.
- **Sources:** our design.
- **Baseline:** `[~]` the focus screen has session controls; a breathing feature is not confirmed.
- **Arabic and RTL:** Labels are translated with the locale language; the pacer scales from the center so it is direction neutral.

### AMB-2101 Breathing patterns

- **Parent / sub-features:** child of AMB-2100, children AMB-2101.1 (patterns), AMB-2101.2 (custom), AMB-2101.3 (safety)
- **What it does:** Offers a small set of simple patterns and one custom pattern, with hard limits that keep the exercise comfortable.
- **Rules and edge cases:**
  - 1. Patterns: even breathing (4 in, 4 out), a longer exhale (4 in, 6 out), and a box pattern (4 in, 4 hold, 4 out, 4 hold). Nothing else ships.
  - 2. Custom allows in, out and optional holds from 2 to 8 seconds, with the exhale never shorter than the inhale.
  - 3. No pattern holds the breath longer than 8 seconds and no pattern is faster than 2 seconds per phase.
  - 4. Patterns that require a long hold are labelled as such, and the default is even breathing.
  - 5. A custom pattern is stored per user and can be deleted.
  - 6. The app never suggests a pattern based on stress, sleep or health data.
  - 7. Pattern changes take effect at the start of the next cycle, never mid phase.
- **Data:** pattern definition with phases.
- **API and events:** none.
- **UI:** three pattern cards and a custom editor.
- **Repo placement:** `packages/core/src/ambient/breathing.ts`.
- **Dependencies:** AMB-2100.
- **Acceptance:**
  - [ ] Three shipped patterns only.
  - [ ] Phase limits enforced.
  - [ ] Changes apply at cycle boundaries.
  - [ ] No health based suggestion.
- **Test plan:** unit (pattern validation, cycle timing), UI (custom editor limits).
- **Sources:** our design.
- **Baseline:** `[ ]` no breathing patterns.
- **Arabic and RTL:** Pattern labels are translated; the custom editor mirrors and uses locale digits.

### AMB-2102 Pacing with sound and voice

- **Parent / sub-features:** child of AMB-2101, children AMB-2102.1 (tones), AMB-2102.2 (voice), AMB-2102.3 (silence)
- **What it does:** The pacer can be followed with soft tones or a spoken cue, or in silence with the visual alone, and the choice is per exercise.
- **Rules and edge cases:**
  - 1. Tones: two distinct soft tones for in and out, a third for hold, each under 200 ms, generated in the app (AMB-1903 rules).
  - 2. Voice cues use the device's speech synthesis where available and are off by default.
  - 3. A voice that is unavailable falls back to tones and says so once, never to silence without explanation.
  - 4. Silence is a first class option and the visual pacer works fully alone.
  - 5. Audio respects the app volume and never overrides the soundscape; if a soundscape plays, it ducks by 6 dB during cues.
  - 6. The exercise never autoplays audio on start unless the user chose tones or voice for that pattern.
  - 7. Every cue has a visual counterpart, so a deaf user gets the same guidance.
- **Data:** cue mode per pattern.
- **API and events:** none.
- **UI:** a three option cue control with a test action.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`, `speech.ts`.
- **Dependencies:** AMB-2101, AMB-1903.
- **Acceptance:**
  - [ ] Three cue modes.
  - [ ] Missing voice explained.
  - [ ] Silence fully works.
  - [ ] Visual counterpart for every cue.
- **Test plan:** manual script (each cue mode), a11y (voice off, visual only), unit (ducking).
- **Sources:** our design.
- **Baseline:** `[~]` `audio-engine.ts` and `speech.ts` exist; breathing cues are not implemented.
- **Arabic and RTL:** Voice cues use the locale language where a voice exists; labels are translated.

### AMB-2103 Breathing break inside a session break

- **Parent / sub-features:** child of AMB-2100, children AMB-2103.1 (break link), AMB-2103.2 (return), AMB-2103.3 (record)
- **What it does:** A break can include a breathing exercise, and when it ends the user returns to the break screen with the remaining break time intact.
- **Rules and edge cases:**
  - 1. A break offers "breathe for a minute" as one action, never forced.
  - 2. The exercise runs inside the break, so the break timer keeps running and is not restarted.
  - 3. If the exercise is longer than the remaining break, it is shortened to the remaining time and says so before starting.
  - 4. Returning from the exercise shows the break screen with the remaining time.
  - 5. The exercise is recorded in the session record as a break activity with its length.
  - 6. A break with a breathing exercise still counts as a break, not as focus.
  - 7. Skipping the exercise leaves the break unchanged.
- **Data:** break record with activity list.
- **API and events:** none.
- **UI:** a breathe action on the break screen.
- **Repo placement:** focus screen, break module.
- **Dependencies:** AMB-2100, AMB-1602.
- **Acceptance:**
  - [ ] Break timer never restarts.
  - [ ] Shortening is announced first.
  - [ ] Recorded as break activity.
  - [ ] Never counted as focus.
- **Test plan:** UI (break with exercise, short break), unit (shortening logic).
- **Sources:** our design.
- **Baseline:** `[ ]` no break integration.
- **Arabic and RTL:** Durations use locale digits; the screen mirrors.

### AMB-2104 Grounding exercise option

- **Parent / sub-features:** child of AMB-2100, children AMB-2104.1 (grounding), AMB-2104.2 (steps), AMB-2104.3 (limits)
- **What it does:** Besides breathing, a short grounding exercise lists a few sensory prompts the user can step through at their own pace.
- **Rules and edge cases:**
  - 1. The exercise shows one prompt at a time from a fixed local list (notice five things you can see, four you can hear, and so on), with a next and a done control.
  - 2. The user sets the pace; there is no timer and no countdown pressure.
  - 3. The list is local, short and never fetched from the network.
  - 4. Prompts avoid references to body sensations that could be distressing, and the list is reviewed in the copy checklist.
  - 5. The exercise can be stopped at any step and is not recorded as incomplete.
  - 6. It never claims to treat anxiety or any condition, and the non medical note from AMB-2100 applies.
  - 7. It is available offline.
- **Data:** local prompt list, step index.
- **API and events:** none.
- **UI:** one prompt per screen with next, back and done.
- **Repo placement:** focus screen, breathing module.
- **Dependencies:** AMB-2100.
- **Acceptance:**
  - [ ] No timer pressure.
  - [ ] Local list only.
  - [ ] Stoppable at any step.
  - [ ] No treatment claims.
- **Test plan:** UI (step through, stop midway), copy review of the prompt list.
- **Sources:** our design.
- **Baseline:** `[ ]` no grounding exercise.
- **Arabic and RTL:** Prompts are translated with the same care; the screens mirror.

### AMB-2105 What this feature must not do

- **Parent / sub-features:** child of AMB-2100, children AMB-2105.1 (prohibitions), AMB-2105.2 (tests), AMB-2105.3 (review)
- **What it does:** Lists the boundaries for breathing and grounding features so a future change cannot turn them into a health product or a nudge engine.
- **Rules and edge cases:**
  - 1. No health claims, no diagnosis, no treatment language and no reference to a condition by name.
  - 2. No inference from the user's data that they need to breathe; the feature is only started by the user.
  - 3. No streak, score, badge or completion count for breathing exercises.
  - 4. No reminders, notifications or "you seem stressed" prompts.
  - 5. No measurement of breathing rate from the microphone or camera, and no sensor use of any kind.
  - 6. No sharing of breathing activity with other users or in a room.
  - 7. The prohibitions are covered by a copy checklist and by a UI test asserting the absence of scores, streaks and reminders on these screens.
- **Data:** none.
- **API and events:** none.
- **UI:** the exercise screens without any of the prohibited elements.
- **Repo placement:** focus screen, copy checklist, UI test.
- **Dependencies:** AMB-2100.
- **Acceptance:**
  - [ ] None of the seven patterns appears.
  - [ ] No sensor access on these screens.
  - [ ] Tests assert absence.
  - [ ] Checklist current.
- **Test plan:** UI test (element absence), copy review, permission audit (no microphone or camera request).
- **Sources:** our design.
- **Baseline:** `[ ]` no rules defined.
- **Arabic and RTL:** The prohibitions apply in every locale; the checklist covers translated strings.
