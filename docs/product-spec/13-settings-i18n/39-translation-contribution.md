# 13.39 Translation contribution settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TRB-001, TRB-002, TRB-003, TRB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TRB-001 Report a translation error

- **Parent / sub-features:** TWF-004.
- **What it does:** any string shows a report action (long-press or help overlay) that files a translation issue with the string's context.
- **Rules and edge cases:**
  1. The report captures the string's catalog key, the screen, the current locale and the user's suggestion; no screenshots are attached by default.
  2. Reports list in settings with their state (filed, accepted, fixed in version X).
  3. The action exists in both LTR and RTL surfaces.
  4. Duplicate reports merge with a count for the translator.
- **Data:** Report rows. New migration, number assigned at implementation.
- **API and events:** Feedback route.
- **UI:** Report action; report list.
- **Repo placement:** Translation workflow; settings.
- **Dependencies:** HLP-005, TWF-001, TWF-004.
- **Acceptance:**
  - [ ] A report carries the catalog key and screen (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Research credit: crowdin-inventory-l10n-01.md, weblate-inventory-l10n-02.md (raw).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic reports carry the bidi context of the string (ARB-003).

### TRB-002 Translator preview mode

- **Parent / sub-features:** TWF-001.
- **What it does:** a mode for translators renders every string with its catalog key overlay, so issues map to keys fast.
- **Rules and edge cases:**
  1. The mode toggles in advanced settings and shows keys inline without changing layout.
  2. Copy-key action per string feeds the TRB-001 report.
  3. The mode is per device and never syncs.
  4. Pseudo-locale (TWF-003) composes with this mode for layout testing.
- **Data:** Mode flag per device.
- **API and events:** Local store.
- **UI:** Key overlay.
- **Repo placement:** Translation workflow; settings.
- **Dependencies:** TRB-001, TWF-003.
- **Acceptance:**
  - [ ] Overlay shows keys without layout shifts (visual check).
- **Test plan:** Visual; unit (state).
- **Sources:** Research credit: weblate-inventory-l10n-02.md (raw).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Overlay text stays LTR for keys (ARB-004).

### TRB-003 Community translation channel choice

- **Parent / sub-features:** TRB-001.
- **What it does:** when the project opens community translation, the user picks where reports and contributions go (the project's chosen platform), recorded here once decided.
- **Rules and edge cases:**
  1. Until the platform choice exists, reports store locally and the screen says they will send when the channel opens.
  2. The choice, once made, is stated in plain words with the platform's license terms for contributions.
  3. Contributions are always the user's own words; the app never submits machine translation under the user's name (TWF-005 rule).
  4. The user withdraws stored reports anytime before they send.
- **Data:** Channel state; stored reports.
- **API and events:** Feedback route.
- **UI:** Channel settings.
- **Repo placement:** Translation workflow; settings.
- **Dependencies:** TRB-001, TWF-005.
- **Acceptance:**
  - [ ] Withdrawn reports never send (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Research credit: crowdin-inventory-l10n-01.md (raw).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No Arabic-specific behavior beyond the workflow itself.

### TRB-004 Translation credit preference

- **Parent / sub-features:** TRB-003.
- **What it does:** contributors choose whether their alias (PFL-001) appears in the release credits for accepted translations.
- **Rules and edge cases:**
  1. Default is not credited; crediting lists the alias exactly as set.
  2. The preference applies from the next release; past credits stay.
  3. The credits page renders in the ABT-005 area offline.
  4. Withdrawing the preference asks about existing queued credits only.
- **Data:** Credit preference.
- **API and events:** Feedback route; account routes.
- **UI:** Credit toggle.
- **Repo placement:** Translation workflow; settings.
- **Dependencies:** ABT-005, PFL-001, TRB-003.
- **Acceptance:**
  - [ ] Opt-out contributors do not appear in the credits fixture (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Aliases render bidi-safe (ARB-003).
