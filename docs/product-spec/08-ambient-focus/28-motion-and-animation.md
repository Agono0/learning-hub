# 08.28 Ambient focus: motion, animation and reduced motion

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/motion-budget.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css`, `apps/web/app/focus/page.tsx` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-2800 Scene motion has a budget

- **Parent / sub-features:** child of AMB-1100, children AMB-2800.1 (budget), AMB-2800.2 (cost), AMB-2800.3 (limits)
- **What it does:** Limits how much moves in an ambient scene at once, so the scene stays calm, the device stays cool and a low power machine keeps a smooth frame rate.
- **Rules and edge cases:**
  - 1. A scene animates at most three moving layers at once, and a scene that declares more is reduced to three at load.
  - 2. The animation budget is a frame time target of 16 ms on the reference device, and a scene that misses it for 3 seconds drops to a still frame with a note.
  - 3. Motion is drawn on a canvas or with CSS transforms, never by animating layout properties.
  - 4. A scene pauses completely when the tab or window is hidden and resumes on return.
  - 5. A scene reduces its own animation rate when the device reports low battery (AMB-1303).
  - 6. Layer count and frame budget are stated in the scene's own manifest so a reviewer can check them.
  - 7. No scene animates faster than 30 frames per second by design; higher rates are allowed only for a transition, never for continuous motion.
- **Data:** scene manifest with layer count and budget.
- **API and events:** none.
- **UI:** a note when a scene was reduced.
- **Repo placement:** ambient scene renderer.
- **Dependencies:** AMB-1100.
- **Acceptance:**
  - [ ] Three moving layers maximum.
  - [ ] Frame budget with a still frame fallback.
  - [ ] Paused when hidden.
  - [ ] Rate capped by design.
- **Test plan:** performance test (reference device frame times), unit (layer reduction), manual script (hide the tab).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/budget.ts` holds the three moving layer limit with the dropped layers named, the 16 ms frame budget with a still frame after 3 seconds of misses, the canvas-or-transform paint rule, the pause on a hidden tab, the lower rate on a low battery and the 30 fps design cap with a faster transition allowance; the renderer and the reduction note are not built.
- **Arabic and RTL:** The reduction note is translated; scenes mirror where the art allows.

### AMB-2801 Reduced motion is honoured everywhere

- **Parent / sub-features:** child of AMB-2800, children AMB-2801.1 (system), AMB-2801.2 (app), AMB-2801.3 (scope)
- **What it does:** When the user has asked their system for reduced motion, the app stops ambient motion, drops scene transitions and keeps every state change understandable without movement.
- **Rules and edge cases:**
  - 1. The app reads the system reduced motion preference and applies it without asking.
  - 2. In reduced motion, scenes render a still frame chosen by the scene author, not a random frame.
  - 3. Transitions become instant changes; no crossfade longer than 100 ms remains.
  - 4. A state change that was shown only by movement gets a non motion cue, such as a border change or a label.
  - 5. The user can also turn reduced motion on in the app independently of the system setting, and the app setting wins when it is stricter.
  - 6. Reduced motion applies to the whole app, not only ambient scenes, including the designer preview if the user opens it.
  - 7. Nothing in the app overrides the preference for a nicer effect, and a test asserts no animation runs when the preference is set.
- **Data:** reduced motion preference, app override.
- **API and events:** none.
- **UI:** a toggle in accessibility settings, plus the system preference.
- **Repo placement:** app shell, ambient renderer.
- **Dependencies:** AMB-2800.
- **Acceptance:**
  - [ ] System preference honoured without asking.
  - [ ] Still frame from the scene author.
  - [ ] Non motion cues for state changes.
  - [ ] App setting can only be stricter.
- **Test plan:** a11y (system preference set, walk the app), unit (no animation test), visual check of a still scene.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/reduced-motion.ts` holds the system preference read without asking, an app toggle that can only be stricter, the author chosen still frame, the transition shortened to nothing and the rule that every surface including the designer preview honours it; the settings toggle is not built.
- **Arabic and RTL:** Labels translated; still frames carry no text.

### AMB-2802 Transitions between scenes

- **Parent / sub-features:** child of AMB-2800, children AMB-2802.1 (duration), AMB-2802.2 (kind), AMB-2802.3 (interrupt)
- **What it does:** Sets one transition rule for changing scenes, so a scene change feels deliberate and never flashes.
- **Rules and edge cases:**
  - 1. A scene change crossfades over 600 ms by default, and the duration is not user adjustable.
  - 2. No transition uses a slide, zoom, flash or strobe.
  - 3. A change to a scene with a very different brightness passes through a neutral frame, so the jump is not jarring.
  - 4. A second scene change during a transition cancels it and starts the new one from the current blended state.
  - 5. A transition never blocks input; a user can start a session while a scene is fading.
  - 6. Reduced motion makes the transition instant (AMB-2801).
  - 7. A transition is skipped entirely when the device reports low battery, and the scene changes at the next idle moment.
- **Data:** transition duration constant.
- **API and events:** none.
- **UI:** none; the transition is the visual.
- **Repo placement:** ambient renderer.
- **Dependencies:** AMB-2800, AMB-1200.
- **Acceptance:**
  - [ ] 600 ms crossfade only.
  - [ ] No slide, zoom or strobe.
  - [ ] Interrupt starts from the blended state.
  - [ ] Skipped on low battery.
- **Test plan:** visual check (record a transition), unit (interrupt handling).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/transitions.ts` holds the 600 ms crossfade as the only kind, the refusal of slide, zoom, flash and strobe, the neutral frame across a wide brightness jump, the interrupt that starts from the blended state, and the instant and deferred plans for reduced motion and low battery; the renderer is not built.
- **Arabic and RTL:** Not applicable; transitions carry no text.

### AMB-2803 Motion that carries meaning

- **Parent / sub-features:** child of AMB-2800, children AMB-2803.1 (meaning), AMB-2803.2 (alternatives), AMB-2803.3 (limits)
- **What it does:** Ensures that where motion tells the user something, such as a session ending or a break starting, the same information exists without it.
- **Rules and edge cases:**
  - 1. Every meaningful motion has a paired non motion cue: a label, a border, a text line or a sound the user chose.
  - 2. The pairing is listed in the scene and component manifests so a reviewer can check each one.
  - 3. A cue that is a sound is never the only cue, because sound can be off.
  - 4. Motion is never used to convey a value, such as remaining time, that is not also shown as text.
  - 5. Purely decorative motion carries no information and is removed under reduced motion without loss.
  - 6. A screen reader receives the state change as a status message, not as a description of movement.
  - 7. No cue depends on colour alone; each pairing also changes a shape, a label or a position.
- **Data:** cue pairing manifest.
- **API and events:** none.
- **UI:** labels and borders paired with motion.
- **Repo placement:** ambient renderer, components.
- **Dependencies:** AMB-2801.
- **Acceptance:**
  - [ ] Every meaningful motion paired.
  - [ ] Sound never the only cue.
  - [ ] No value conveyed by motion alone.
  - [ ] Never colour alone.
- **Test plan:** a11y review against the manifest, screen reader pass, unit (manifest completeness).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/cues.ts` holds a manifest pairing each state change with a label or a shape, the rejection of a sound that is the only cue, of a value carried by motion and of a colour-only cue, and the status line a screen reader receives; the component wiring is not built.
- **Arabic and RTL:** Paired labels translated; no cue relies on a directional word that would mirror incorrectly.

### AMB-2804 Motion on a low power device

- **Parent / sub-features:** child of AMB-2800, children AMB-2804.1 (detection), AMB-2804.2 (degradation), AMB-2804.3 (honesty)
- **What it does:** Degrades motion before it degrades the session, so a weak device still runs a session with a still scene rather than dropping frames and heat.
- **Rules and edge cases:**
  - 1. Degradation order is: reduce layer count, then reduce frame rate to 15, then go still.
  - 2. The app measures its own frame times and degrades on sustained misses, not on a single slow frame.
  - 3. A degraded scene keeps its colours and composition; only motion changes.
  - 4. The scene's own manifest declares a still frame, and a scene without one is rejected at review.
  - 5. Degradation is per session, so a device that recovers gets its motion back at the next session start.
  - 6. The user is told once per session when motion was reduced, in one line, with no advice about their device.
  - 7. Audio never degrades because of video pressure, since sound is the point of an ambient session.
- **Data:** degradation state per session.
- **API and events:** none.
- **UI:** one line note when degraded.
- **Repo placement:** ambient renderer.
- **Dependencies:** AMB-2800, AMB-1303.
- **Acceptance:**
  - [ ] Three step degradation order.
  - [ ] Sustained misses only.
  - [ ] Still frame required at review.
  - [ ] Audio unaffected.
- **Test plan:** performance test (throttled device), unit (degradation order), review (manifest check).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/degradation.ts` holds the three step order from layers to rate to still, the sustained-miss-only trigger, the still frame a scene must declare, the per-session reset, the one line note and the rule that audio never degrades; the frame time measurement is not built.
- **Arabic and RTL:** The note is translated; it names no device or brand.

### AMB-2805 Motion in shared and public spaces

- **Parent / sub-features:** child of AMB-2800, children AMB-2805.1 (shared display), AMB-2805.2 (public), AMB-2805.3 (limits)
- **What it does:** Keeps motion calm on a display other people can see, so an ambient screen in a shared room does not become a distraction or a flashing surface.
- **Rules and edge cases:**
  - 1. A display marked as shared uses the lowest motion setting available for the scene, regardless of the device preference.
  - 2. No scene shown on a shared display uses a flash, a strobe or a brightness change faster than one per second.
  - 3. Shared display scenes never show a countdown that changes more than once a minute.
  - 4. A public space mode removes all motion and shows a still frame with the session state as text.
  - 5. Motion settings for a shared display are stored with the display, not with the person using it.
  - 6. Leaving shared display mode restores the scene's normal motion at the next scene change, not mid transition.
  - 7. Nothing on a shared display animates in response to a person's activity, since that would reveal activity.
- **Data:** display mode per device.
- **API and events:** none.
- **UI:** a shared display toggle.
- **Repo placement:** ambient renderer, device settings.
- **Dependencies:** AMB-2800, AMB-2200.
- **Acceptance:**
  - [ ] Lowest motion on shared displays.
  - [ ] No flash or strobe ever.
  - [ ] Public space mode is still.
  - [ ] No activity responsive motion.
- **Test plan:** visual check (shared display scene), unit (mode storage), review (no activity binding on shared surfaces).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/shared-display.ts` holds the lowest motion on a shared display, the still frame in public space mode, the one brightness change per second and one countdown change per minute limits, settings stored with the display, the restore at the next scene change and the refusal of activity-driven motion; the display toggle is not built.
- **Arabic and RTL:** Text on a shared display is translated for the workspace language; still frames carry no words.

### AMB-2806 What the app claims about calm

- **Parent / sub-features:** child of AMB-2800, children AMB-2806.1 (no claim), AMB-2806.2 (wording), AMB-2806.3 (review)
- **What it does:** Keeps the app from claiming that its motion or its calm design does anything to a person, while still being allowed to look calm.
- **Rules and edge cases:**
  - 1. No copy claims that scenes reduce stress, improve focus, aid sleep or calm the nervous system.
  - 2. The app may describe what a scene looks like and what it does on screen, and nothing about the effect on a person.
  - 3. No scene description uses clinical or therapeutic language.
  - 4. Wording is checked by the same prohibited terms test used for accessibility statements (MKT-1306 rules applied locally).
  - 5. A scene submitted with a claim in its description is rejected at review with the sentence named.
  - 6. The app never labels a scene with a health or mood benefit, including in search and categories.
  - 7. The statement of scope appears once in the scene gallery header, not as a modal.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the scene gallery header.
- **Repo placement:** scene gallery, strings file.
- **Dependencies:** AMB-2800.
- **Acceptance:**
  - [ ] No effect claim anywhere.
  - [ ] Descriptions describe the screen only.
  - [ ] Claims rejected at review.
  - [ ] Statement appears once.
- **Test plan:** copy review, unit (wording test), review (scene description check).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/motion/claims.ts` holds the prohibited term list, the sentence-level description review that names the offending sentence, the statement of scope and its single gallery header placement, and the refusal of a benefit label; the gallery header itself is not built.
- **Arabic and RTL:** The statement is translated with the same restraint; no benefit is added in translation.
