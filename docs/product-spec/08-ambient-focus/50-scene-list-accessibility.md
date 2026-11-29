# 08.50 Ambient focus: choosing a scene with a keyboard or a screen reader

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `SoundscapeBar.tsx` and `apps/web/src/lib/speech.ts`. Everything below is our design unless a Sources line says otherwise. The ambient screen itself is AMB-1500s; this covers the lists where a scene is chosen.

### AMB-4800 The scene list with a screen reader

- **Parent / sub-features:** child of AMB-1500, children AMB-4800.1 (rows), AMB-4800.2 (state), AMB-4800.3 (limits)
- **What it does:** Makes each scene row read as a sentence that says what the scene is and what it would do if chosen.
- **Rules and edge cases:**
  - 1. A row announces the scene name, its group, whether it flashes, whether it is installed, and its size when it is not (AMB-4300 rule 4).
  - 2. The row's action is announced with the scene name, such as start followed by the name.
  - 3. The still frame is hidden from the screen reader, and the scene description is read in its place (AMB-3901 rule 3).
  - 4. The flashing marker is announced as a warning word before the name, so it is not missed.
  - 5. A change of state, such as a scene being installed, is announced once.
  - 6. No row announces a symbol or an emoji.
  - 7. A test asserts each row's accessible name contains the five parts in order.
- **Data:** accessible names.
- **API and events:** none.
- **UI:** row labels and descriptions.
- **Repo placement:** scene catalog, strings.
- **Dependencies:** AMB-1500, AMB-4300.
- **Acceptance:**
  - [ ] Five parts in order.
  - [ ] Action named with the scene.
  - [ ] Description read in place of the frame.
  - [ ] Warning word first.
- **Test plan:** screen reader pass, unit (name composition).
- **Sources:** our design.
- **Baseline:** `[ ]` rows are visual only.
- **Arabic and RTL:** Names are composed per language, not from translated fragments.

### AMB-4801 Moving through the list with a keyboard

- **Parent / sub-features:** child of AMB-4800, children AMB-4801.1 (navigation), AMB-4801.2 (actions), AMB-4801.3 (limits)
- **What it does:** Keeps the scene list navigable and operable without a pointer, including the group filter and search.
- **Rules and edge cases:**
  - 1. The list is one tab stop with arrow key movement between rows, so a long list does not need 30 tabs.
  - 2. Home and End move to the first and last row, and Page Down moves by ten rows.
  - 3. The group filter and the search field are reachable before the list in a fixed order.
  - 4. The row's actions are reachable from the row with a single key, and Escape returns to the row.
  - 5. Preview controls (AMB-4100, AMB-4101) are inside the row's actions and never autoplay.
  - 6. Focus stays on the row after an action that changes nothing, such as previewing.
  - 7. A test asserts arrow keys move focus and never scroll the page behind.
- **Data:** list focus state.
- **API and events:** none.
- **UI:** keyboard navigable list.
- **Repo placement:** scene catalog.
- **Dependencies:** AMB-4800.
- **Acceptance:**
  - [ ] One tab stop, arrows between rows.
  - [ ] Home, End and Page Down.
  - [ ] Actions from the row.
  - [ ] No autoplay.
- **Test plan:** keyboard only pass, unit (focus behaviour).
- **Sources:** our design.
- **Baseline:** `[ ]` list needs a pointer.
- **Arabic and RTL:** Arrow keys follow visual order in RTL.

### AMB-4802 Choosing a scene without seeing it

- **Parent / sub-features:** child of AMB-4800, children AMB-4802.1 (description), AMB-4802.2 (sound), AMB-4802.3 (limits)
- **What it does:** Lets a user decide on a scene from its description and a short sound preview, without needing the picture.
- **Rules and edge cases:**
  - 1. The description states what moves, what colours dominate and whether it flashes (AMB-3901 rule 2).
  - 2. A sound preview of ten seconds plays from the row's actions, and never starts on focus alone.
  - 3. The preview's playback is announced once as started and once as finished.
  - 4. A scene with no sound says so in its row, rather than offering a preview that does nothing.
  - 5. The description is available as text on the details page, not only to a screen reader.
  - 6. No copy suggests a scene is a good choice for a user who cannot see it.
  - 7. A test asserts no preview starts from focus or from reading the row.
- **Data:** descriptions, preview state.
- **API and events:** none.
- **UI:** descriptions and preview actions.
- **Repo placement:** scene catalog, audio engine.
- **Dependencies:** AMB-4800, AMB-4100.
- **Acceptance:**
  - [ ] Description covers movement, colours, flashing.
  - [ ] Preview only on action.
  - [ ] Playback announced.
  - [ ] No sound stated when there is none.
- **Test plan:** screen reader pass, unit (no autoplay).
- **Sources:** our design.
- **Baseline:** `[ ]` descriptions not used in the list.
- **Arabic and RTL:** Descriptions are written per language; the row mirrors.

### AMB-4803 Starting a session from the list

- **Parent / sub-features:** child of AMB-4800, children AMB-4803.1 (start), AMB-4803.2 (feedback), AMB-4803.3 (limits)
- **What it does:** Makes starting a session from a row announce what began, since the screen changes and a screen reader user needs to know.
- **Rules and edge cases:**
  - 1. Starting a session announces the scene name, the planned length and that the session started, in one announcement.
  - 2. Focus moves to the session screen's first control, and the timer is not read on a loop (AMB-3903 rule 3).
  - 3. The session screen's controls are reachable in a fixed order: pause, end, switch scene, volume.
  - 4. If a session cannot start, the reason is announced and focus stays in the list.
  - 5. No announcement interrupts the soundscape, and the start cue respects the user's cue settings (AMB-4500).
  - 6. Returning from the session puts focus back on the row that started it.
  - 7. A test asserts the start announcement contains the three parts.
- **Data:** start state.
- **API and events:** none.
- **UI:** announcements and focus movement.
- **Repo placement:** scene catalog, focus session.
- **Dependencies:** AMB-4800, AMB-3903.
- **Acceptance:**
  - [ ] One start announcement with three parts.
  - [ ] Fixed control order.
  - [ ] Refusal announced, focus kept.
  - [ ] Focus returns to the row.
- **Test plan:** screen reader pass, unit (announcement text).
- **Sources:** our design.
- **Baseline:** `[ ]` no start announcement.
- **Arabic and RTL:** Announcements are translated; durations use locale digits.

### AMB-4804 Text size and contrast in the scene list

- **Parent / sub-features:** child of AMB-4800, children AMB-4804.1 (scaling), AMB-4804.2 (contrast), AMB-4804.3 (limits)
- **What it does:** Keeps the list readable when text is large or the reader needs high contrast, since the list is mostly text.
- **Rules and edge cases:**
  - 1. Text scales to 200 percent and rows grow with it, so a name is never truncated to an ellipsis.
  - 2. Text meets the app's contrast rule at normal and large sizes, including over still frames, where a solid backing is used.
  - 3. Forced colours mode is respected, and the flashing marker keeps a word rather than relying on a colour.
  - 4. The installed marker is a word, not only a tick.
  - 5. Sizes and counts use the reader's locale digits.
  - 6. Zooming to 200 percent never requires horizontal scrolling on a phone width.
  - 7. A test asserts contrast for the name text and the markers.
- **Data:** style values.
- **API and events:** none.
- **UI:** scalable rows.
- **Repo placement:** styles, scene catalog.
- **Dependencies:** AMB-4800.
- **Acceptance:**
  - [ ] 200 percent without truncation.
  - [ ] Contrast met at both sizes.
  - [ ] Markers are words.
  - [ ] No horizontal scroll at 200 percent.
- **Test plan:** visual check at 200 percent and in forced colours, contrast measurement.
- **Sources:** our design.
- **Baseline:** `[ ]` scaling not specified.
- **Arabic and RTL:** Scaling applies in both directions; rows mirror.

### AMB-4805 What this list does not claim

- **Parent / sub-features:** child of AMB-4800, children AMB-4805.1 (no standard), AMB-4805.2 (wording), AMB-4805.3 (limits)
- **What it does:** Keeps the scene list from claiming an accessibility standard while gaps may remain.
- **Rules and edge cases:**
  - 1. No copy claims conformance with any accessibility standard or level (AMB-3905 rule 1 is the app side).
  - 2. The help page lists what is supported: row names, keyboard movement, descriptions, previews on request, scaling and contrast.
  - 3. A user can report a barrier from the help form, and it is treated as a defect.
  - 4. No copy says the list is usable by everyone.
  - 5. No separate accessible list exists, since there is one list with these behaviours.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no list string names a standard or a conformance level.
- **Data:** statement text.
- **API and events:** none.
- **UI:** a help section.
- **Repo placement:** strings.
- **Dependencies:** AMB-4800.
- **Acceptance:**
  - [ ] No conformance claim.
  - [ ] Five supported items listed.
  - [ ] Barrier reports treated as defects.
  - [ ] No separate accessible list.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
