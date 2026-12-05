# 10.14 Text to speech and per-card statistics

**Status:** reachable - `packages/core/src/a11y/wcag.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `8f1ee6a9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file is the full-template form of the TTS and card-stat bullets that were in `03-import-tts-card-stats.md` (TTS-001 to TTS-007, STC-001 to STC-008); the ids are unchanged and the brief is now an index. Anki import is `13-anki-import.md`.

Read in the tree before writing:

- `packages/core/src/audio/` and `packages/core/src/audio.ts` exist; `sentence-mining.ts` and `media.ts` exist next to them.
- `packages/core/src/fsrs.ts` holds the scheduler and already has `leechCandidates` and `forecastNext30Days`, which STC-004 and STC-005 build on.
- `revlog` in `packages/db/src/schema.ts` is the review log: `id` is epoch milliseconds, the rating is 1 to 4, and there is a confidence value. `revlog_undos` holds undo records.
- `packages/core/src/media.ts` is the media path and `packages/core/src/html-scan.ts` scans card HTML.
- `../research/gap8-learning-mechanics-detail.md` is docs only and its revlog numeric mappings are unconfirmed, which STC-007 keeps as a rule.

### TTS-001 Speech is configured per deck and per side

- **Parent / sub-features:** root of 10.14 speech. Children TTS-002 (engine), TTS-005 (autoplay).
- **What it does:** A deck or a note type sets a speech language and a voice for the front and the back separately, and the setting is inherited by cards unless a card overrides it.
- **Rules and edge cases:**
  - 1. The setting lives at two levels: deck or note type, and a card override, with the card winning.
  - 2. Front and back are configured separately, because a front is often the question in one language and the answer in another.
  - 3. The language is a BCP 47 tag, not a free-text name, so an engine can match it.
  - 4. A voice that the current engine does not offer is shown as unavailable rather than silently replaced.
  - 5. The setting states which side it applies to in the UI, so a mixed deck is not read in one voice by accident.
  - 6. Changing the language clears a voice that no longer matches, and the screen says so.
  - 7. The setting is stored per deck in the deck settings, which the deck hierarchy entry owns (DKC-001).
  - 8. A card that overrides the deck setting shows that it does, so a reader is not surprised.
  - 9. A test asserts precedence: card over deck, deck over note type, note type over default.
  - 10. An import that carries a language hint (IMP-006) sets it as the note type default, never as a card override.
- **Data:** deck and note-type settings rows (`[~]` existing deck settings).
- **API and events:** part of the deck settings routes. Events `tts.settings.changed`.
- **UI:** the deck speech settings with the two sides.
- **Repo placement:** `packages/core/src/audio/` (exists), deck settings (`[~]`), tests (`new`).
- **Dependencies:** DKC-001, TTS-002, TTS-004.
- **Acceptance:**
  - [ ] Front and back are configured separately.
  - [ ] Precedence is card over deck over note type over default.
  - [ ] An unavailable voice is shown, not substituted.
  - [ ] A language change clears a mismatched voice and says so.
  - [ ] An import hint sets the note-type default only.
- **Test plan:** a precedence test; an unavailable-voice test; a language-change test.
- **Sources:** our design; the audio modules exist and are read in the tree.
- **Baseline:** `[~]` audio exists; the per-deck setting contract is not stated.
- **Arabic and RTL:** The language tag for Arabic is `ar`; the setting screen mirrors and the voice names are shown as the engine reports them.

### TTS-002 Platform voices first, provider voices only with consent

- **Parent / sub-features:** TTS-001. Children TTS-002.1 (choice), TTS-002.2 (consent), TTS-002.3 (fallback).
- **What it does:** The product uses the device's own voices first, and a provider voice is offered second with a clear statement that it sends card text off the device, which the user turns on deliberately.
- **Rules and edge cases:**
  - 1. A platform voice is the default and needs no network and no account.
  - 2. A provider voice is off until the user turns it on, and the screen states that card text leaves the device and to whom.
  - 3. The consent is per engine and is recorded with its date, so a later change of provider requires a fresh consent.
  - 4. Turning a provider off stops new requests immediately and leaves cached audio in place until the user clears it.
  - 5. A provider failure falls back to the platform voice with a small notice, and the review flow continues (TTS-006).
  - 6. A provider is never enabled by an import, a shared deck or a link; only a local user action enables it.
  - 7. A paid provider is not a dependency of any feature: the product works fully with platform voices only.
  - 8. The consent screen names the fields that are sent (front, back, or both) so a user knows the scope.
  - 9. A test asserts no network request happens with provider voices off.
  - 10. A test asserts a provider failure produces platform audio and a notice, not a broken card.
- **Data:** settings rows for engine choice and consent date (`[~]` existing settings).
- **API and events:** none public; settings routes. Events `tts.provider.enabled`, `tts.provider.disabled`.
- **UI:** the speech engine choice with the consent statement.
- **Repo placement:** `packages/core/src/audio/` (exists), tests (`new`).
- **Dependencies:** TTS-001, TTS-003, PRM-061.
- **Acceptance:**
  - [ ] Platform voice is the default.
  - [ ] A provider is off until a local user action enables it.
  - [ ] Consent is recorded per engine with a date.
  - [ ] A provider failure falls back and continues the review.
  - [ ] No feature depends on a paid provider.
  - [ ] No network request happens with providers off.
- **Test plan:** a no-network test with providers off; a consent-record test; a fallback test; a dependency audit.
- **Sources:** our design; the brief's rule that provider voices send text off the device is kept as a consent requirement.
- **Baseline:** `[ ]` no engine choice or consent exists.
- **Arabic and RTL:** The consent text is translated and names the fields in the reader's language.

### TTS-003 Generated audio is cached by a hash of text, voice and engine

- **Parent / sub-features:** TTS-001. Children TTS-003.1 (key), TTS-003.2 (invalidate), TTS-003.3 (storage).
- **What it does:** Generated audio is stored as media keyed by a hash of the text, the voice and the engine, so the same request is not paid for twice and a text edit invalidates the cache.
- **Rules and edge cases:**
  - 1. The key is a hash over the normalized text, the voice id and the engine id, and nothing else.
  - 2. An edit to the text produces a different key, so the old audio is never served for new text.
  - 3. A change of voice or engine produces a different key, so switching back finds the old audio again.
  - 4. Cached audio is a media row, so it counts in storage and is deleted with the card (USE-001 rule 6).
  - 5. The cache is bounded by a stated size per deck, and the oldest entries are evicted first, with the rule stated in the UI.
  - 6. A cache miss is generated once even when two cards ask at the same moment, using a lock keyed by the hash.
  - 7. A provider that returns a different voice than requested is stored under the requested key only if the difference is cosmetic; otherwise the result is discarded with a logged reason.
  - 8. The hash input is stored with the media row, so a support question can show why a file was reused.
  - 9. A test generates the same text twice and asserts one media row and one provider call.
  - 10. Clearing the cache is one action and states how much space it frees.
- **Data:** media rows with a `tts_key` column (`new` field).
- **API and events:** internal. Events `tts.cache.hit`, `tts.cache.miss`.
- **UI:** the cache size and the clear action.
- **Repo placement:** `packages/core/src/audio/` (exists), `packages/core/src/media.ts` (exists), tests (`new`).
- **Dependencies:** TTS-002, the media path, USE-001.
- **Acceptance:**
  - [ ] The key covers text, voice and engine only.
  - [ ] A text edit invalidates and never serves old audio.
  - [ ] Concurrent misses generate once.
  - [ ] Cached audio counts in storage and is deleted with the card.
  - [ ] Clearing states the space freed.
- **Test plan:** a double-generation test; an edit-invalidation test; a concurrency test; a storage-count test.
- **Sources:** our design; `media.ts` is the storage path.
- **Baseline:** `[ ]` no audio cache exists.
- **Arabic and RTL:** The hash input includes the Arabic text as stored, with no normalization that would collapse two different words into one key.

### TTS-004 Arabic voices are tested, not assumed

- **Parent / sub-features:** TTS-001. Children TTS-004.1 (vowelled), TTS-004.2 (mixed script).
- **What it does:** Vowelled and unvowelled Arabic are both read acceptably, mixed Arabic and Latin text switches voice within one card, and engine support is marked unknown until it is tested.
- **Rules and edge cases:**
  - 1. The test set includes a sentence with full diacritics, the same sentence without them, and a sentence mixing Arabic and Latin technical terms.
  - 2. The result is recorded per engine, so "supported" is a claim with a test behind it rather than a guess.
  - 3. An engine that reads diacritics as letters is marked as unsupported for vowelled text rather than silently accepted.
  - 4. Mixed text switches voice at the script boundary where the engine supports it, and where it does not, the whole card is read in the dominant language with the limitation stated.
  - 5. A number inside Arabic text is read in the right language, which is a specific test case because engines differ.
  - 6. The default Arabic voice is chosen from the tested set, not from the first available voice.
  - 7. A deck with Arabic front and Latin back has a stated default per side (TTS-001).
  - 8. The test result is written next to the engine list in the docs, so the claim and its evidence are in one place.
  - 9. `[unverified]` engine support stays unverified until the test runs; this entry does not claim any engine works.
  - 10. A regression test replays the same sentences when an engine version changes, because a voice can change quality between versions.
- **Data:** none new; a test fixture of sentences.
- **API and events:** none.
- **UI:** the voice picker marks tested and untested voices.
- **Repo placement:** `packages/core/src/audio/` (exists), tests with audio fixtures (`new`).
- **Dependencies:** TTS-001, TTS-002, ARB-001.
- **Acceptance:**
  - [ ] Vowelled and unvowelled Arabic are both in the test set.
  - [ ] Mixed script is in the test set.
  - [ ] A number inside Arabic text is a named case.
  - [ ] Engine support is recorded per engine with its result.
  - [ ] The voice picker distinguishes tested from untested.
- **Test plan:** the Arabic fixture set run per engine; a mixed-script case; a numeric case; a replay on engine version change.
- **Sources:** our design; the brief marks engine support unknown and this entry keeps that.
- **Baseline:** `[ ]` no Arabic speech test exists.
- **Arabic and RTL:** This entry exists because of Arabic; the fixture is the artifact and the acceptance is its result.

### TTS-005 Autoplay on show and on answer are separate settings

- **Parent / sub-features:** TTS-001. Children TTS-005.1 (autoplay), TTS-005.2 (replay).
- **What it does:** Reading the front on show and reading the back on answer are two separate settings, and a replay shortcut reads the current side again.
- **Rules and edge cases:**
  - 1. Both settings default off, so a new user is not surprised by sound.
  - 2. Front autoplay fires once per card show, not on every render, so a re-render does not repeat the audio.
  - 3. Back autoplay fires on the answer reveal, not on the grade.
  - 4. The replay shortcut reads the side currently visible and is documented in the keyboard help.
  - 5. Audio stops when the card changes, so a long answer does not play over the next card.
  - 6. A device that is muted or in silent mode is respected, and the setting does not override the system.
  - 7. Headphones or output changes mid-playback are handled by the platform and do not crash the session; a failure follows TTS-006.
  - 8. The two settings are stored per user, not per deck, because they are about the reader rather than the content.
  - 9. A test asserts one autoplay call per card show and one per answer, using a fake engine.
  - 10. The settings screen states which side each toggle affects.
- **Data:** user settings rows (`[~]` existing).
- **API and events:** none public. Events none.
- **UI:** two toggles in the review settings.
- **Repo placement:** `packages/core/src/audio/` (exists), review session UI (`[~]`), tests (`new`).
- **Dependencies:** TTS-001, SES-001, TTS-006.
- **Acceptance:**
  - [ ] Both default off.
  - [ ] Front audio fires once per show, not per render.
  - [ ] Back audio fires on reveal, not on grade.
  - [ ] Audio stops on card change.
  - [ ] A fake-engine test counts the calls.
- **Test plan:** a call-count test; a re-render test; a card-change stop test; a silent-mode test where the platform reports it.
- **Sources:** our design.
- **Baseline:** `[ ]` no autoplay settings exist.
- **Arabic and RTL:** The toggles are translated and mirror; side names are the reader's words for front and back.

### TTS-006 Audio failure never blocks a review

- **Parent / sub-features:** TTS-001. Children TTS-006.1 (error state), TTS-006.2 (retry).
- **What it does:** If speech fails, the card shows a small error state and the review continues; nothing about grading, scheduling or the next card depends on audio.
- **Rules and edge cases:**
  - 1. A failure is caught at the audio boundary and never propagates into the session state.
  - 2. The error state is one small element with a retry action, not a modal and not a toast that covers the card.
  - 3. A retry is bounded, and after a stated number of failures the element offers the setting instead of retrying again.
  - 4. A missing voice, a permission denial and a network failure have distinct messages, because the fix differs.
  - 5. The failure is logged once per card, not once per render.
  - 6. Grading, scheduling and stats are unaffected, and a test asserts the same grade result with audio failing.
  - 7. Audio that fails mid-playback stops cleanly and the retry starts from the beginning.
  - 8. The error state is keyboard reachable and announced to a screen reader, because a silent failure is invisible otherwise.
  - 9. A card with no audio configured shows nothing at all, so an empty control does not appear.
  - 10. A test forces each failure kind and asserts the session continues to the next card.
- **Data:** none new.
- **API and events:** none. Events `tts.failed` (local log only).
- **UI:** the inline error element.
- **Repo placement:** `packages/core/src/audio/` (exists), review session UI (`[~]`), tests (`new`).
- **Dependencies:** TTS-002, TTS-005, SES-001.
- **Acceptance:**
  - [ ] A failure never blocks the review.
  - [ ] The three failure kinds have distinct messages.
  - [ ] Retry is bounded and then points at settings.
  - [ ] The error element is keyboard reachable and announced.
  - [ ] The same grade results with audio failing.
- **Test plan:** a forced-failure test per kind; a bounded-retry test; an accessibility check; a grade-equality test.
- **Sources:** our design; `packages/core/src/a11y/wcag.ts` is the existing accessibility check.
- **Baseline:** `[ ]` no error handling contract exists for audio.
- **Arabic and RTL:** Error messages are translated; the element mirrors inside a right-to-left card.

### TTS-007 Recorded audio follows the permission rule

- **Parent / sub-features:** root of 10.14 speech, recording. Related PRM-061.
- **What it does:** Recording from the microphone asks through the platform's permission prompt, states what will be recorded and where it goes, and works with no microphone present.
- **Rules and edge cases:**
  - 1. The permission prompt is the platform's, and the app explains why before triggering it (PRM-061).
  - 2. The explanation states that the recording becomes media on the card and where that media is stored.
  - 3. A denied permission leaves the rest of the card working and offers the settings path to change it.
  - 4. A device with no microphone hides the record control rather than showing a control that always fails.
  - 5. A recording is bounded in length with a stated cap, and the cap is shown as a counter.
  - 6. A recording that is discarded leaves no media row and no file.
  - 7. The recording is attached to the card through the media path, so it counts in storage like any attachment (USE-001 rule 6).
  - 8. Recording during a review does not pause the timer in a way that flatters the stats; the rule is stated in the session entry (SES-004).
  - 9. A test covers denial, no device, cap reached and discard.
  - 10. No audio is uploaded anywhere without the provider consent rule (TTS-002), and recording never enables a provider.
- **Data:** media rows (`[~]` existing).
- **API and events:** none public. Events `audio.recorded`.
- **UI:** the record control with the counter and the explanation.
- **Repo placement:** `packages/core/src/audio/` (exists), `packages/core/src/media.ts` (exists), tests (`new`).
- **Dependencies:** PRM-061, the media path, TTS-002, USE-001.
- **Acceptance:**
  - [ ] The explanation precedes the platform prompt.
  - [ ] A denial leaves the card usable and offers the settings path.
  - [ ] No microphone hides the control.
  - [ ] The cap is shown as a counter.
  - [ ] A discard leaves no media row.
  - [ ] Recording never enables a provider.
- **Test plan:** a denial test; a no-device test; a cap test; a discard test.
- **Sources:** our design; the permission rule is PRM-061.
- **Baseline:** `[ ]` no recording flow exists.
- **Arabic and RTL:** The explanation is translated and mirrors; the counter uses the reader's digits.

### STC-001 One review log is the only source of card statistics

- **Parent / sub-features:** root of 10.14 stats. Children STC-002 (card info), STC-005 (heatmap).
- **What it does:** Every statistic is computed from `revlog` events, never stored as a separate counter, so a total cannot drift from the events it claims to summarise.
- **Rules and edge cases:**
  - 1. Each review is one event with card id, time, grade, duration, the scheduler state before and after, and a `source` value (review, preview, import).
  - 2. Totals, lapse counts, average time and retention are computed on read from the events.
  - 3. The grade is the 1 to 4 rating the scheduler uses, and the confidence value is kept beside it rather than folded in.
  - 4. An undo removes the event through the existing `revlog_undos` path rather than editing it, so the history stays a history.
  - 5. A preview review is recorded with its own `source` and excluded from retention by default, with the exclusion stated.
  - 6. An imported event (IMP-007) is recorded with its own `source` and excluded where a real review is required (STA-001).
  - 7. The scheduler state before and after is recorded, so a later analysis can replay the decision without guessing.
  - 8. No statistic is cached in a card row; a slow query is fixed with an index, not with a counter.
  - 9. A test computes every statistic from a fixed `revlog` fixture and asserts each number.
  - 10. A test asserts that undoing a review changes the computed statistics back.
- **Data:** `revlog` (`[~]` exists), with a `source` field (`new`).
- **API and events:** `GET /api/cards/:id/stats` (`new`). Events none.
- **UI:** the card info view.
- **Repo placement:** `packages/db/src/schema.ts` `revlog` (exists), core `packages/core/src/stats/card.ts` (`new`), tests (`new`).
- **Dependencies:** SES-003, IMP-007, STA-001.
- **Acceptance:**
  - [ ] Every statistic is computed from events.
  - [ ] No counter is stored on a card row.
  - [ ] A preview and an imported event carry distinct sources and are excluded where stated.
  - [ ] An undo changes the computed numbers back.
  - [ ] A fixed fixture pins each number.
- **Test plan:** a fixture stat test; an undo-reversal test; a source-exclusion test; a no-counter check.
- **Sources:** our design; the `revlog` shape is read in `schema.ts`.
- **Baseline:** `[~]` `revlog` and `revlog_undos` exist; the source field and the stats functions do not.
- **Arabic and RTL:** No direction-specific behavior beyond number formatting.

### STC-002 The card info view shows the state a scheduler decision needs

- **Parent / sub-features:** STC-001. Children STC-003 (history).
- **What it does:** The card info view shows first review, last review, due date, interval, stability, difficulty, review count, lapse count, average time and total time, all from the events and the card row.
- **Rules and edge cases:**
  - 1. Every value is labeled with its unit, so "interval 12" is not ambiguous between days and hours.
  - 2. Stability and difficulty are shown with a short plain-language gloss, because the names are not self-explanatory.
  - 3. The due date is shown in the reader's timezone with the day boundary stated (STA-002).
  - 4. Average time excludes reviews with no recorded duration and says how many were excluded (STC-006).
  - 5. A card with no reviews shows its created date and "not reviewed yet" rather than zeros that look like data.
  - 6. A card that has been suspended or buried shows that state, because it explains why it is not in the queue.
  - 7. The view is read-only; there is no edit here that would change scheduling.
  - 8. The view states the deck and the skill the card belongs to, since both affect how it is scheduled and mastered.
  - 9. A test asserts each field from a fixed card and fixture.
  - 10. A field the build cannot compute is shown as unavailable with the reason, not as zero.
- **Data:** reads `cards` and `revlog`.
- **API and events:** part of the card stats route. Events none.
- **UI:** the card info panel.
- **Repo placement:** core `packages/core/src/stats/card.ts` (`new`), UI (`new`), tests (`new`).
- **Dependencies:** STC-001, DKC-001, STA-002.
- **Acceptance:**
  - [ ] Every value carries its unit.
  - [ ] Stability and difficulty have a gloss.
  - [ ] A card with no reviews says so instead of showing zeros.
  - [ ] Suspended and buried states are shown.
  - [ ] Each field is pinned by a test.
- **Test plan:** a fixture field test; an unreviewed-card test; a suspended-card test; a units test.
- **Sources:** our design.
- **Baseline:** `[ ]` no card info view exists.
- **Arabic and RTL:** The panel mirrors; dates and numbers use the reader's locale.

### STC-003 A card history list of the last N reviews

- **Parent / sub-features:** STC-002. Children STC-003.1 (list), STC-003.2 (undo).
- **What it does:** The card shows its last N reviews with the grade and the interval change each one caused, newest first.
- **Rules and edge cases:**
  - 1. The default N is small and the list can be extended, with the limit stated.
  - 2. Each row shows the time, the grade, the interval before and after, and the source when it is not a normal review.
  - 3. An undone review is shown as undone rather than removed, so the history matches what happened.
  - 4. The list is read from `revlog` and `revlog_undos`, so it cannot disagree with the statistics.
  - 5. A row that came from an import is marked as imported (IMP-007).
  - 6. A very long history is paginated, not truncated silently.
  - 7. The grade is shown as a word as well as a number, because 1 to 4 alone is not readable.
  - 8. Time spent per review is shown where it exists and marked as unavailable where it does not.
  - 9. A test builds a history with a normal review, an undo and an imported event, and asserts the rows.
  - 10. The list is read-only; an undo is a session action, not a history action.
- **Data:** reads `revlog`, `revlog_undos`.
- **API and events:** part of the card stats route. Events none.
- **UI:** the history list in the card info panel.
- **Repo placement:** core `packages/core/src/stats/history.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, SES-003, IMP-007.
- **Acceptance:**
  - [ ] An undone review is shown as undone.
  - [ ] An imported event is marked.
  - [ ] A long history is paginated.
  - [ ] The grade is shown as a word.
  - [ ] The list matches the statistics.
- **Test plan:** a three-kind history test; a pagination test; a consistency test against the stats.
- **Sources:** our design.
- **Baseline:** `[ ]` no history list exists.
- **Arabic and RTL:** Grade words are translated; the list mirrors and dates use the reader's locale.

### STC-004 Leeches come from the lapse count with a per-deck threshold

- **Parent / sub-features:** STC-001. Children STC-004.1 (threshold), STC-004.2 (action).
- **What it does:** A card with more lapses than its deck's threshold is flagged as a leech using the existing `leechCandidates`, and the deck chooses what happens: suspend, tag, or notify.
- **Rules and edge cases:**
  - 1. `leechCandidates` in `fsrs.ts` is the detector and is reused rather than reimplemented.
  - 2. The threshold is per deck with a stated default, and the deck settings screen shows it.
  - 3. The three actions are suspend, tag and notify, and a deck picks one; suspend is not the default because it removes a card from study.
  - 4. An imported lapse count (IMP-004) counts toward the threshold, so a leech stays a leech.
  - 5. A card that stops being a leech after a rewrite is cleared from the flag, and the history keeps the fact that it was flagged.
  - 6. The flag is a computed value, not a stored column that can drift, except for the "was flagged" history entry.
  - 7. A notify action goes through the existing notification path and is not repeated for the same card until the lapse count changes.
  - 8. A test builds a card past the threshold and asserts the flag and each of the three actions.
  - 9. The leech list is filterable and exportable with the card stats (STC-008).
  - 10. A threshold of zero is refused, because it would flag every card.
- **Data:** deck settings for threshold and action (`[~]` deck settings), a flag history row (`new`).
- **API and events:** `GET /api/decks/:id/leeches` (`new`). Events `card.leech.flagged`.
- **UI:** the deck leech settings and the leech list.
- **Repo placement:** `packages/core/src/fsrs.ts` (`[~]`, `leechCandidates`), `packages/core/src/stats/leech.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, IMP-004, DKC-001, NTF-001.
- **Acceptance:**
  - [ ] `leechCandidates` is reused, not reimplemented.
  - [ ] The threshold is per deck with a default shown.
  - [ ] Suspend is not the default action.
  - [ ] An imported lapse count counts.
  - [ ] A cleared flag keeps its history.
  - [ ] A zero threshold is refused.
- **Test plan:** a threshold test; a three-action test; an imported-lapse test; a zero-threshold test.
- **Sources:** our design; `leechCandidates` is read in `fsrs.ts` and marked `[x]` in the brief.
- **Baseline:** `[~]` `leechCandidates` exists; the threshold setting and the actions do not.
- **Arabic and RTL:** The leech list mirrors; the flag label is translated.

### STC-005 Heatmap and forecast come from the same events

- **Parent / sub-features:** STC-001. Children STC-005.1 (heatmap), STC-005.2 (forecast).
- **What it does:** The review heatmap and the 30-day forecast are computed from the same `revlog` events as the card stats, so the three views cannot disagree.
- **Rules and edge cases:**
  - 1. The heatmap counts reviews per day using the day boundary rule (STA-002), in the reader's timezone.
  - 2. `forecastNext30Days` in `fsrs.ts` is the forecast source and is reused.
  - 3. A review undone is removed from the heatmap by the undo path, not by a special case in the heatmap.
  - 4. An imported event (IMP-007) appears in the heatmap only when the source is included, and the default is to include real reviews only.
  - 5. The heatmap states its period and its timezone, and a day with no reviews is a zero cell.
  - 6. The forecast states that it assumes due reviews are done, matching the readiness forecast wording (RDY-002).
  - 7. A large deck's forecast is bounded in work, with the same fallback rule as RDY-002.
  - 8. Both views are read-only and neither changes scheduling.
  - 9. A test computes a heatmap and a forecast from one fixture and asserts both against the same events.
  - 10. A source change in one view is impossible because both read one function; a test asserts the shared call.
- **Data:** reads `revlog`, `cards`.
- **API and events:** `GET /api/stats/heatmap`, `GET /api/stats/forecast` (`new`). Events none.
- **Repo placement:** `packages/core/src/fsrs.ts` (`[~]`, `forecastNext30Days`), core `packages/core/src/stats/heatmap.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, STA-002, RDY-002.
- **Acceptance:**
  - [ ] The heatmap uses the stated day boundary.
  - [ ] `forecastNext30Days` is reused.
  - [ ] An undone review disappears from the heatmap.
  - [ ] Imported events are excluded by default.
  - [ ] Both views come from one shared function.
- **Test plan:** a shared-fixture test for both views; an undo test; an imported-event test; a timezone-boundary test.
- **Sources:** our design; `forecastNext30Days` is marked `[x]` in the brief.
- **Baseline:** `[~]` `forecastNext30Days` exists; no heatmap exists.
- **Arabic and RTL:** The heatmap mirrors and its weekday labels are translated; the forecast labels likewise.

### STC-006 Time per review is capped before it is averaged

- **Parent / sub-features:** STC-001. Children STC-006.1 (cap), STC-006.2 (report).
- **What it does:** A review's recorded duration is capped at a stated limit before any average is computed, so a card left open overnight does not distort the numbers.
- **Rules and edge cases:**
  - 1. The cap applies at computation time and the stored duration is not rewritten, so the raw value stays available.
  - 2. A review over the cap is counted in the number of capped reviews and shown in the card info panel (STC-002).
  - 3. The cap is `[unverified]` in the brief and stays `proposal` here until measured against real sessions.
  - 4. A review with no duration is excluded from the average and counted separately, which is a different case from a capped one.
  - 5. Total time uses the capped values too, so the average and the total are consistent.
  - 6. The cap is stated in the session settings screen, because it changes what a user sees.
  - 7. A test computes an average with one very long review and asserts the capped result.
  - 8. Changing the cap does not rewrite history; it changes what the next computation shows, and the screen says so.
  - 9. The capped count is part of the exported stats (STC-008).
  - 10. A cap of zero is refused.
- **Data:** reads `revlog` durations.
- **API and events:** part of the stats routes. Events none.
- **UI:** the card info panel's capped count and the session setting.
- **Repo placement:** core `packages/core/src/stats/duration.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, STC-002.
- **Acceptance:**
  - [ ] The cap applies at computation, not at write.
  - [ ] A capped review is counted and shown.
  - [ ] A missing duration is distinct from a capped one.
  - [ ] Total time uses capped values.
  - [ ] A zero cap is refused.
- **Test plan:** a long-review average test; a missing-duration test; a total-versus-average consistency test.
- **Sources:** our design; the brief marks the number unverified and it stays proposal.
- **Baseline:** `[ ]` no cap exists.
- **Arabic and RTL:** Durations use the reader's locale.

### STC-007 We define our own event source, and copy no numeric code

- **Parent / sub-features:** STC-001. Children STC-007.1 (source enum), STC-007.2 (mapping).
- **What it does:** The `source` value on a review event is our own enum with stated meanings, and no numeric type code from another product is copied into our schema.
- **Rules and edge cases:**
  - 1. The enum values are `review`, `preview`, `import`, `relearn` and `manual`, each with a stated meaning.
  - 2. A value is added only with a meaning and a migration, never reused.
  - 3. A numeric code from another product is never stored in our tables; a mapping from that code to our enum happens at import and is recorded in the report (IMP-007 rule 5).
  - 4. The mapping table is in one place and is labeled an approximation where the source meaning is uncertain.
  - 5. An unknown source code at import maps to a stated default with a report line, not to a guess.
  - 6. The research file's unconfirmed numeric mappings are not adopted; this entry keeps the brief's rule that we do not copy them.
  - 7. A test asserts every enum value has a meaning and that no integer type code column exists.
  - 8. A query that needs to exclude imported or preview events uses the enum, not a numeric range.
  - 9. The enum is stored as text so a value is readable in a database browser.
  - 10. Adding a value is a migration with a test that old rows still read.
- **Data:** `revlog.source` as text (`new` field).
- **API and events:** none public.
- **UI:** the card history shows the source word for a non-review event.
- **Repo placement:** `packages/db/src/schema.ts` `revlog` (exists), core enum (`new`), tests (`new`).
- **Dependencies:** STC-001, IMP-007.
- **Acceptance:**
  - [ ] Every enum value has a stated meaning.
  - [ ] No foreign numeric type code is stored.
  - [ ] An unknown code at import maps to a default with a report line.
  - [ ] Queries use the enum, not a range.
  - [ ] Adding a value is a tested migration.
- **Test plan:** an enum-meaning test; a no-integer-code schema check; an unknown-code import test.
- **Sources:** our design; the brief's rule is kept verbatim in intent.
- **Baseline:** `[ ]` no source field exists.
- **Arabic and RTL:** Source words are translated for display; the stored value stays the English key.

### STC-008 Card statistics export with the data export

- **Parent / sub-features:** STC-001. Children STC-008.1 (format), STC-008.2 (scope).
- **What it does:** Per-card statistics export as CSV alongside the rest of the data export, with one row per card and the same numbers the card info panel shows.
- **Rules and edge cases:**
  - 1. The CSV uses the export encoding and naming rules (XAR-002, XAR-004): UTF-8 with a byte-order mark and a name that keeps the deck's script.
  - 2. Columns are the card info fields (STC-002) plus the capped count and the leech flag, with the cap stated in the export's README (STC-006).
  - 3. One row per card, and a deck scope writes one file per deck or one file with a deck column, chosen once and documented.
  - 4. The exported numbers are computed by the same functions the panel uses, so a difference is a defect.
  - 5. Imported events are included only when the source is included, and the export states which sources it counted.
  - 6. A large export runs as a job with an expiring link (XAR-003).
  - 7. The export is part of the whole-workspace export manifest and is listed there by type (XAR-001).
  - 8. A test exports a fixture and compares every number with the panel.
  - 9. The export records who exported and when, because it contains other people's study data in a shared workspace.
  - 10. A card with no reviews is a row with empty values and a stated "not reviewed" marker, not a missing row.
- **Data:** reads `cards`, `revlog`.
- **API and events:** `GET /api/export/card-stats` (`new`). Events `export.completed`.
- **UI:** the export option with the scope choice.
- **Repo placement:** core `packages/core/src/stats/export.ts` (`new`), tests (`new`).
- **Dependencies:** STC-001, STC-002, STC-006, XAR-001, XAR-002.
- **Acceptance:**
  - [ ] The CSV carries a BOM and keeps the deck's script in its name.
  - [ ] Columns match the panel plus the capped count and the leech flag.
  - [ ] Numbers come from the same functions as the panel.
  - [ ] The export states which sources it counted.
  - [ ] An unreviewed card is a row, not a gap.
- **Test plan:** a panel-versus-export number test; an Arabic name test; a source-scope test; an unreviewed-card test.
- **Sources:** our design; the export rules are XAR-001 and XAR-002.
- **Baseline:** `[ ]` no card stats export exists.
- **Arabic and RTL:** Arabic deck names are the test case for the file name, per XAR-004.
