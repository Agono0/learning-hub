> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 12: accessibility and device realities

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Accessibility and platform claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-X1 (original idea) Screen-reader semantics for vocalized Arabic

**Problem.** A vocalized Arabic card is a sequence of letters with combining marks. A screen reader may read the marks as separate characters, skip them, or read the base letter twice, depending on the platform. A learner using a screen reader can therefore hear a card that is unreadable or subtly different from what a sighted learner sees, and no amount of visual polish fixes it.

**Proposed behavior.**

- Each card exposes a speech layer separate from its display text: the base word, its pronunciation hint, and the marks described only when the card's task is about marks.
- A "spell it" action reads a word letter by letter with letter names, then reads it whole, which is how a learner checks a spelling without sight.
- Cards whose task is vocalization announce marks deliberately and in order ("fatha on the second letter"), while reading cards do not announce marks at all.
- The app detects whether the platform reads marks and offers a fallback text for the screen reader when it does not.
- Focus order and reading order follow the logical text order, and any app-inserted direction controls are hidden from the accessibility tree.

**Data.**

- `speech_layer(card_id, base_text, hint, mark_description, mode)`.
- `screen_reader_profile(platform, reads_marks, tested_at)`.

**UI.**

- A settings section for "how should marks be read", with a preview that plays three examples.
- A visible "spell it" control reachable by keyboard.

**API.**

- `GET /cards/{id}/speech?mode=reading|vocalization|spelling` returning plain text plus mark descriptions.

**Risks and unresolved choices.**

- Screen reader behavior with Arabic marks differs across platforms and versions, and this file does not establish which ones behave how (UNCERTAIN). It needs testing with real screen readers, not inference.
- Describing marks in words is verbose and may be worse than a different exercise. For vocalization tasks, a non-audio alternative may be the honest answer.
- The speech layer is authored content. Machine generation will mispronounce some words, and a wrong pronunciation teaches a wrong reading.

**Grounding.**

- Marks are combining characters attached to a base, which is why a reader can announce them separately or not at all: https://www.unicode.org/reports/tr15/

---

## OI-X2 (original idea) Large marks and contrast that do not require zooming the whole app

**Problem.** Harakat are small. Learners with low vision, and many learners on small phones, cannot see them at normal sizes. Zooming the whole interface makes marks readable but destroys layout and forces constant scrolling, and a low-contrast theme can make marks disappear against the background while the letters stay legible.

**Proposed behavior.**

- A "large marks" display mode that increases mark size and spacing relative to the base text, using a font with suitable mark design and a line height computed to fit, without changing the rest of the layout scale.
- A mark-contrast setting separate from text contrast, with a check that the mark color meets the same contrast requirement against the background as the text.
- A test card that renders the worst cases (shadda plus vowel, a mark on a narrow letter, stacked marks) at the chosen settings, so the user can see the result before committing.
- Text spacing follows the platform's accessibility text-spacing setting rather than fixed pixel values.
- The mode is remembered per device, since a phone and a desktop need different settings.

**Data.**

- `display_prefs(user_id, device_id, mark_scale, mark_contrast, text_spacing, line_height_mode)`.
- `font_mark_capability(font_id, max_supported_scale, tested_cases[])`.

**UI.**

- A preview panel with the three worst-case samples at the current settings.
- A single "make marks bigger" control in the reading view, not buried in settings.

**API.**

- `GET /display/prefs?device=` and `PUT /display/prefs`.

**Risks and unresolved choices.**

- Most fonts do not scale marks independently of the base glyph. A font that cannot will either clip or overlap at large mark sizes, so the feature depends on font support, which is a licensing and design constraint.
- Contrast requirements are defined for text, and whether marks count as text or as graphical objects is a judgment call. The app should meet the stricter reading.
- Large marks plus dense text reduce how much fits on a screen, which can hurt comprehension. The tradeoff needs user testing.

**Grounding.**

- Contrast (Minimum), Text Spacing, and the general requirements for perceivable content: https://www.w3.org/TR/WCAG22/
- Mark-to-base attachment, which determines whether a font can place larger marks correctly: https://learn.microsoft.com/en-us/typography/opentype/spec/gpos

---

## OI-X3 (original idea) Keyboard and switch navigation that follows the text, not the pixels

**Problem.** In an RTL interface, tab order and focus movement often follow the DOM or the visual grid, so pressing Tab moves the highlight in a direction that does not match reading order. For a keyboard or switch user studying Arabic, that makes navigation unpredictable, and in a card with mixed direction fields it is disorienting.

**Proposed behavior.**

- Focus order follows logical reading order of the card: prompt, then answer controls in the order a reader encounters them, then actions.
- Arrow-key movement within a text field follows logical characters, and a separate shortcut moves by visual word, for users who think visually.
- Every action has a keyboard path, including marking an answer, revealing, and flagging a card, with no keyboard trap in any panel.
- Focus is visible with a high-contrast ring that does not rely on color alone.
- A "reading order" debug view shows the order the app will use, so a mismatch can be reported precisely.

**Data.**

- `focus_order(card_type, ordered_targets[])`.
- `keyboard_map(action, keys[], scope)`.

**UI.**

- A keyboard help sheet listing shortcuts, reachable by a single key.
- A debug overlay for focus order in internal builds.

**API.**

- `GET /a11y/focus-order?card_type=` for tests.

**Risks and unresolved choices.**

- Arrow-key behavior inside bidi text is a platform behavior the app cannot fully control. The app can document it, not fix it.
- Switch access and screen reader navigation use different models; supporting one well may complicate the other. Unresolved: test both before shipping either.
- Custom shortcuts can conflict with assistive technology shortcuts. The app needs a way to disable its own.

**Grounding.**

- Keyboard accessibility requirements: https://www.w3.org/TR/WCAG22/

---

## OI-X4 (original idea) A text-first mode for slow devices and expensive data

**Problem.** A high-end study app can quietly assume a recent phone, fast storage, and cheap data. A learner with an older Android device and a limited plan then gets an app that takes minutes to open, drains battery, and downloads media they did not ask for. The features that make the app good on a flagship make it unusable for them.

**Proposed behavior.**

- A text-first mode that skips media download, defers audio, and renders cards without animation, with a visible indicator of what is deferred.
- A storage budget per deck, with media kept as references and fetched on demand, and a "download for offline" action that shows the size before it starts.
- A sync window setting: sync on Wi-Fi only, or at a chosen hour, with a manual sync button that reports what changed.
- Startup measured against a slow-device budget, with a lightweight first screen that does not wait for the full deck index.
- Battery-aware behavior: no background audio analysis, no continuous timers, and a pause when the device is in low-power mode.

**Data.**

- `device_profile(user_id, device_id, network_class, storage_budget_mb, battery_mode)`.
- `media_ref(card_id, media_id, cached, size_bytes)`.
- `sync_window(user_id, policy, hour)`.

**UI.**

- A first-run choice between "full" and "text-first", explained in one line each, changeable later.
- A storage page per deck with sizes and a clear button.

**API.**

- `GET /decks/{id}/size?mode=text` and `POST /decks/{id}/download`.
- `POST /sync/manual` returning a summary.

**Risks and unresolved choices.**

- Measuring device class is unreliable and can be intrusive. The app should let the user choose, not infer silently.
- Deferred media breaks cards that depend on audio (dictation, recitation). Those decks need an explicit "requires download" label.
- Offline-first storage grows without bound unless there is a pruning policy, and pruning can delete the media a learner needs tomorrow.

**Grounding.**

- None needed for the mechanic. Device and network conditions are product assumptions (UNCERTAIN for any specific market).

---

## OI-X5 (original idea) Cognitive-load controls, including a no-streak option

**Problem.** Study apps add pressure: streaks, timers, confetti, red badges. For some learners that motivates; for others it produces avoidance, and for learners with anxiety or attention difficulties it makes the app a source of stress rather than a tool. Arabic study already carries performance pressure for many learners, and a religious dimension for some.

**Proposed behavior.**

- A set of independent toggles: hide the timer, hide the streak, hide the daily goal ring, reduce motion, one question per screen, and a "quiet mode" that removes celebratory animation and sound.
- A no-streak option that keeps consistency data private to the learner and never shows a broken streak, since a broken streak is a punishment for missing a day, which is exactly when a learner is most at risk of quitting.
- A session length control that ends the session cleanly at a chosen number of items, with no "one more" prompt.
- The defaults are calm: no streak pressure on first run, motion minimal, and celebration opt-in.
- Every toggle is available in the same place, described in plain language, without a psychology explanation.

**Data.**

- `display_prefs(user_id, toggles_json)`.
- `session_settings(user_id, max_items, end_behavior)`.

**UI.**

- A single "how sessions feel" settings page with toggles and a live preview.
- A quiet-mode indicator in the session header.

**API.**

- `GET /prefs/session` and `PUT /prefs/session`.

**Risks and unresolved choices.**

- Removing streaks may reduce engagement for learners who like them. Both options must exist, and neither should be framed as the "serious" choice.
- Quiet mode can make a product feel flat. The default should be calm but not lifeless, which is a design judgment, not a rule.
- Whether to show any progress metric at all is a values question. Some learners want none, and the app should allow that without hiding the data from them entirely.

**Grounding.**

- Pause, Stop, Hide and motion-related guidance as the accessibility baseline for animated feedback: https://www.w3.org/TR/WCAG22/
