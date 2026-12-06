# 13.14 Translation workflow and speech settings (detailed entries)

**Status:** reachable - `apps/web/src/lib/speech-text.ts` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Expands I18N-008 into per-feature entries and covers the speech-text helper settings. Anchors: `apps/web/src/lib/speech-text.ts` (verified to exist, the only file matching Arabic or Hijri terms). Research: `../research/crowdin-inventory-l10n-01.md` and `../research/weblate-inventory-l10n-02.md` (workflow behavior, ideas only).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### TWF-001 Product glossary

- **Parent / sub-features:** I18N-008.
- **What it does:** a glossary file fixes the agreed Arabic term for every product concept (card, deck, review, streak, exam, workspace, and the rest), with notes on usage.
- **Rules and edge cases:**
  1. Each entry: English term, Arabic term, part of speech, a do-not-translate flag for proper names, and a usage note.
  2. A script flags catalog strings that use a different Arabic word for a glossary concept (drift check, carried from I18N-008).
  3. Glossary changes version with the catalog and list the affected strings.
  4. Product names and the app name itself are do-not-translate entries.
- **Data:** `packages/i18n/glossary.json` (new).
- **API and events:** Drift-check script (new).
- **UI:** Dev workbench glossary tab (TWF tooling).
- **Repo placement:** `packages/i18n/` (new package per I18N-001).
- **Dependencies:** I18N-001, I18N-008.
- **Acceptance:**
  - [ ] A fixture string using a non-glossary synonym fails the drift check.
- **Test plan:** Script unit test.
- **Sources:** Research `weblate-inventory-l10n-02.md` (glossaries as shared components, ideas only).
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** The glossary is the Arabic term authority.

### TWF-002 Pseudo-locales for layout testing

- **Parent / sub-features:** I18N-008.
- **What it does:** two pseudo-locales: an expanded-text one (about 40 percent longer strings, per common practice, `proposal`) and an RTL-mirror one, so layout bugs surface without waiting for translation.
- **Rules and edge cases:**
  1. Pseudo-locale strings are generated from English at build time, never hand-maintained.
  2. The expanded locale wraps strings in visible brackets so untranslated literals stand out.
  3. The RTL pseudo-locale flips direction and mirrors brackets, exercising the bidi paths (LAN-003).
  4. Pseudo-locales never ship in production builds; a build flag gates them.
- **Data:** None.
- **API and events:** None.
- **UI:** All screens under the pseudo-locale builds.
- **Repo placement:** `packages/i18n/scripts/pseudo.ts` (new).
- **Dependencies:** I18N-001, LAN-002, LAN-003.
- **Acceptance:**
  - [ ] The 10 main pages render in both pseudo-locales with no clipped text (visual suite).
  - [ ] A hardcoded English literal appears unbracketed and is caught (test).
- **Test plan:** Visual suite; unit generator.
- **Sources:** Our design; pseudo-localization is standard practice, no vendor claim.
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/i18n/pseudo.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Simulates Arabic layout stress.

### TWF-003 Catalog parity CI

- **Parent / sub-features:** I18N-001.
- **What it does:** continuous checks that English and Arabic catalogs stay in lockstep.
- **Rules and edge cases:**
  1. Fail on a key in English missing from Arabic, unless allowlisted with an owner and an expiry date (I18N-001 rule 3).
  2. Fail on a key in Arabic that no longer exists in English.
  3. Fail on mismatched ICU arguments between locales for the same key (FMT-004).
  4. Fail on a plural message whose Arabic variant set does not cover the six categories or declare fallback to 'other' (FMT-007).
  5. The report lists every violation with key and locale; no truncation.
- **Data:** Catalog files.
- **API and events:** CI job.
- **UI:** CI output; dev workbench parity tab.
- **Repo placement:** `packages/i18n/scripts/parity.ts` (new).
- **Dependencies:** I18N-001, FMT-004, FMT-007.
- **Acceptance:**
  - [ ] Each rule has a failing and passing fixture.
- **Test plan:** Script unit tests; CI wiring.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a the cited path is missing; `packages/core/src/platform-server/parity.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** Guards the Arabic catalog.

### TWF-004 Missing-string fallback and logging

- **Parent / sub-features:** I18N-008.
- **What it does:** a missing Arabic string renders English with `lang='en'` on the element, and the miss is logged once per key.
- **Rules and edge cases:**
  1. Fallback marks the element lang so screen readers switch voice correctly.
  2. Logs dedupe per key per release; the report feeds the translation backlog.
  3. Fallback never silently swaps direction: the surrounding layout stays RTL.
  4. In production the log is a count; in dev it names the key.
- **Data:** Miss counters (dev and telemetry-gated counts, SET-035).
- **API and events:** Catalog runtime.
- **UI:** All screens (invisible when catalogs are complete).
- **Repo placement:** `packages/i18n` runtime (new).
- **Dependencies:** I18N-001, SET-035.
- **Acceptance:**
  - [ ] A missing key renders English with the lang attribute (test).
  - [ ] Repeat misses log once (test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** Keeps Arabic UX correct under incomplete translation.

### TWF-005 Machine translation flag and review states

- **Parent / sub-features:** I18N-008.
- **What it does:** machine-drafted strings carry a flag until a person reviews them; review states are translated, reviewed, approved.
- **Rules and edge cases:**
  1. The flag is catalog metadata, visible in the workbench, and blocks release when the project requires approved-only (FMT-008).
  2. Review edits record who changed what for the string history.
  3. Bulk machine drafting is a dev-tool action with a dry-run count first (TWF tooling).
  4. No user-created content is ever machine-translated (I18N-008 rule 5).
- **Data:** Catalog metadata fields.
- **API and events:** Workbench routes (dev).
- **UI:** Workbench review queue.
- **Repo placement:** `packages/i18n/scripts/` and dev workbench.
- **Dependencies:** I18N-008, FMT-008.
- **Acceptance:**
  - [ ] An unreviewed machine string blocks an approved-only release (test).
- **Test plan:** Unit; handler.
- **Sources:** Research `crowdin-inventory-l10n-01.md` (review and approval concepts, proprietary, ideas only).
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** Guards Arabic quality.

### TWF-006 Translator context and screenshots

- **Parent / sub-features:** I18N-008.
- **What it does:** every catalog key carries context for translators: where it appears, max length where relevant, and a screenshot link when the string is layout-sensitive.
- **Rules and edge cases:**
  1. Keys declare a description and an optional max length; the parity check warns when a translation exceeds it (TWF-003).
  2. The dev workbench shows the string rendered in its component, in both locales.
  3. Ambiguous short strings (like 'Good' as a review grade) require a description; the lint fails without one.
  4. Plural examples render for each category so translators see all six Arabic forms in context.
- **Data:** Catalog metadata per key.
- **API and events:** Workbench routes.
- **UI:** Workbench string detail.
- **Repo placement:** `packages/i18n/` tooling.
- **Dependencies:** TWF-003, FMT-007.
- **Acceptance:**
  - [ ] A short string without description fails the lint (test).
- **Test plan:** Lint test; UI.
- **Sources:** Research `crowdin-inventory-l10n-01.md` (context in match calculation, ideas only).
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** Plural previews cover the six categories.

### TWF-007 Speech and TTS settings

- **Parent / sub-features:** SET (Study section). Related: SET-032 autoplay.
- **What it does:** speech settings for card audio and dictation: voice per language, rate, and whether TTS is allowed at all.
- **Rules and edge cases:**
  1. Voice picks from on-device voices only; no paid voice service is a dependency (lane rule 8).
  2. The Arabic voice choice is independent of the UI locale, because learners read Arabic under an English UI.
  3. Rate adjusts from 0.5x to 2x and applies to dictation playback (ARE-014).
  4. A master TTS off switch removes play buttons everywhere, including exams (ARE-014).
  5. If no Arabic voice exists on the device, the UI says so and offers the transliteration and keyboard aids instead (ARE-060, ARE-062).
- **Data:** Registry keys: tts.enabled, tts.voiceEn, tts.voiceAr, tts.rate; device scope (voices are per device).
- **API and events:** None new; `speech-text.ts` (verified) reads them.
- **UI:** Speech section in Study settings with a test button.
- **Repo placement:** Registry (new); speech-text lib (existing).
- **Dependencies:** SET-032, ARE-014, ARE-060.
- **Acceptance:**
  - [ ] No Arabic voice shows the fallback state (test with stubbed voices).
  - [ ] Master off removes play buttons (UI test).
- **Test plan:** Unit with voice stub; UI.
- **Sources:** Repo code (speech-text.ts verified).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Arabic voice selection is a first-class setting.

### TWF-008 Voice input (dictation-to-text) settings

- **Parent / sub-features:** TWF-007.
- **What it does:** speech-to-text input for answers and search, using the platform's on-device recognition where it exists.
- **Rules and edge cases:**
  1. Off by default; enabling explains that recognition happens on-device where the platform supports it and says when it does not.
  2. Arabic recognition availability is detected at runtime; unavailable shows the same fallback aids as TWF-007.
  3. Dictated text inserts into the field as editable text; nothing auto-submits.
  4. No audio leaves the device through this feature; if a platform API is cloud-backed, the setting says so per platform and stays off there (`[unverified]` per-platform behavior).
- **Data:** Registry key stt.enabled; device scope.
- **API and events:** Platform speech APIs (`unknown`: verify per platform at implementation).
- **UI:** Mic button on answer and search fields; settings toggle.
- **Repo placement:** Input components (ARE-060 family); registry.
- **Dependencies:** TWF-007, ARE-060.
- **Acceptance:**
  - [ ] Unavailable recognition shows the fallback, not a dead mic (test).
- **Test plan:** UI with platform stub; manual.
- **Sources:** Our design; platform support unverified.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Arabic dictation input is a core use case.
