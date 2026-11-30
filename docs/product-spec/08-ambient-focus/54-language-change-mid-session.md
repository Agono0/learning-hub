# 08.54 Ambient focus: changing the app's language while a session runs

Repo checked at commit e6988733. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, the settings code and the string catalogue. Everything below is our design unless a Sources line says otherwise. Digit sets are AMB-5000; this covers a language switch.

### AMB-5200 Changing language during a session

- **Parent / sub-features:** child of AMB-5000, children AMB-5200.1 (switch), AMB-5200.2 (timer), AMB-5200.3 (limits)
- **What it does:** Lets a user change the app's language while a session runs, without losing the session or its time.
- **Rules and edge cases:**
  - 1. A language change applies immediately to labels on the session screen, and the timer keeps running with its focused time intact.
  - 2. The change never pauses, ends or restarts a session, and never writes a record.
  - 3. The scene and its sound are unaffected, since scene names are the author's text.
  - 4. A pending announcement is re-rendered in the new language rather than read in the old one.
  - 5. The change is one action in settings, with no restart prompt.
  - 6. A session started in one language and ended in another records the same values either way.
  - 7. A test asserts the focused time before and after a language change is continuous.
- **Data:** language setting.
- **API and events:** none.
- **UI:** a language setting in the app settings.
- **Repo placement:** settings, focus session.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Immediate effect, session untouched.
  - [ ] No record written by the change.
  - [ ] Scene text unchanged.
  - [ ] No restart prompt.
- **Test plan:** integration (change language mid session), unit (time continuity).
- **Sources:** our design.
- **Baseline:** `[ ]` language change mid session not specified.
- **Arabic and RTL:** Switching to Arabic mirrors the layout immediately; the timer keeps its position.

### AMB-5201 Switching between Arabic and English layout

- **Parent / sub-features:** child of AMB-5200, children AMB-5201.1 (mirroring), AMB-5201.2 (scroll), AMB-5201.3 (limits)
- **What it does:** Handles the layout flip when the language changes direction, since a mirrored screen mid session is disorienting.
- **Rules and edge cases:**
  - 1. A direction change mirrors the layout, and the session screen keeps the same controls in the same logical order.
  - 2. The scroll position is preserved by block, not by pixel, so the user stays where they were.
  - 3. Numbers, times and version strings keep their left to right order (MKT-3703 rule 4 is the marketplace equivalent).
  - 4. Scene names and pack names keep their own direction inside the mirrored layout.
  - 5. A change of direction is announced once to a screen reader user, since the layout moved.
  - 6. No session state depends on direction, and nothing is reordered in storage.
  - 7. A test asserts a direction change keeps the control order.
- **Data:** direction state.
- **API and events:** none.
- **UI:** mirrored layout.
- **Repo placement:** styles, focus session.
- **Dependencies:** AMB-5200.
- **Acceptance:**
  - [ ] Same logical control order.
  - [ ] Scroll preserved by block.
  - [ ] Numbers stay left to right.
  - [ ] Direction change announced once.
- **Test plan:** visual check both directions, unit (order).
- **Sources:** our design.
- **Baseline:** `[ ]` no direction change rules.
- **Arabic and RTL:** This entry is the direction rule set.

### AMB-5202 Text that grows in another language

- **Parent / sub-features:** child of AMB-5200, children AMB-5202.1 (length), AMB-5202.2 (layout), AMB-5202.3 (limits)
- **What it does:** Keeps a translated label from breaking the session screen, since Arabic and English labels differ in length.
- **Rules and edge cases:**
  - 1. Every session control label fits its target at 200 percent text size in both languages, checked in the string review.
  - 2. A label that does not fit is shortened in that language rather than truncated with an ellipsis.
  - 3. No label is composed by concatenating translated fragments (AMB-5003 rule 2).
  - 4. Buttons grow to their label rather than clipping it, and the row wraps where the layout allows.
  - 5. The timer's digits never shrink to fit a longer label.
  - 6. A test asserts no session label overflows its target in either language at 200 percent.
  - 7. A visual check runs in both languages before release.
- **Data:** label strings.
- **API and events:** none.
- **UI:** session controls.
- **Repo placement:** strings, styles.
- **Dependencies:** AMB-5200.
- **Acceptance:**
  - [ ] Labels fit at 200 percent in both languages.
  - [ ] Shortened, never ellipsised.
  - [ ] No concatenated fragments.
  - [ ] Timer digits never shrink.
- **Test plan:** visual check in both languages at 200 percent, unit (overflow check).
- **Sources:** our design.
- **Baseline:** `[ ]` no label length rules.
- **Arabic and RTL:** Both languages are checked; Arabic labels are written, not translated word for word.

### AMB-5203 A session started before the language changed

- **Parent / sub-features:** child of AMB-5200, children AMB-5203.1 (record), AMB-5203.2 (history), AMB-5203.3 (limits)
- **What it does:** Keeps records readable when the language at recording differs from the language at reading.
- **Rules and edge cases:**
  - 1. A record stores no translated text, only values and identifiers, so a language change never makes a record unreadable.
  - 2. A scene's name is stored as the author wrote it, and it renders in its own direction when shown (AMB-4000 rule 5).
  - 3. Dates and durations in history follow the reader's current language and digit setting, not the one at recording.
  - 4. A user's own note keeps the language it was written in, and it is never translated (AMB-2600).
  - 5. The record's time zone is stored, not a formatted time string (AMB-5002 rule 2).
  - 6. No copy says history is shown in the language it was recorded in.
  - 7. A test asserts a record contains no translated text.
- **Data:** record fields.
- **API and events:** none.
- **UI:** history rows.
- **Repo placement:** focus records.
- **Dependencies:** AMB-5200, AMB-4000.
- **Acceptance:**
  - [ ] Values and identifiers only.
  - [ ] Scene names as written.
  - [ ] Dates follow current settings.
  - [ ] Notes never translated.
- **Test plan:** unit (record schema), integration (change language and read history).
- **Sources:** our design.
- **Baseline:** `[ ]` no record language rules.
- **Arabic and RTL:** Rows follow the reader's current direction.

### AMB-5204 What a language change does not do

- **Parent / sub-features:** child of AMB-5200, children AMB-5204.1 (no content translation), AMB-5204.2 (wording), AMB-5204.3 (limits)
- **What it does:** Keeps the app from translating the user's own content or the scene names, which it cannot and should not do.
- **Rules and edge cases:**
  - 1. Changing the app language never translates a user's note, a page title or a session note.
  - 2. It never translates a scene name or a pack name, even where the bundled name has a translation available (AMB-956 is the authoring route).
  - 3. It never changes a publisher's description, which is written by them (MKT-3700).
  - 4. No copy offers to translate your content.
  - 5. The setting is described as the app's language, not the language of your notes.
  - 6. No machine translation runs at display time anywhere in the focus screens.
  - 7. A test asserts a user note is unchanged after a language change.
- **Data:** statement text.
- **API and events:** none.
- **UI:** the language setting's description.
- **Repo placement:** strings, settings.
- **Dependencies:** AMB-5200.
- **Acceptance:**
  - [ ] User content never translated.
  - [ ] Scene names never translated.
  - [ ] No translate your content offer.
  - [ ] No display time machine translation.
- **Test plan:** unit (note unchanged), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The setting description is translated.
