# 13.20 Search and input settings (detailed entries)

**Status:** reachable - `apps/web/src/lib/speech-text.ts` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from earlier folder 13 files (SRC and KBD blocks). Anchors: `apps/web/src/lib/speech-text.ts` (verified: `normalizeForMatch` handles Arabic diacritics and tatweel for matching), `packages/core/src/language.ts` (verified: `chunkDigits`, `checkOneT`), notification-center and review modules for input flows.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### SRC-001 Arabic search normalization setting

- **Parent / sub-features:** ARB-001.
- **What it does:** search across decks and notes can run diacritics-insensitive and alef-form-insensitive, on by default for Arabic content.
- **Rules and edge cases:**
  1. On (default for Arabic UI): search ignores diacritics, tatweel and alef variants, reusing the verified normalization approach from `normalizeForMatch`.
  2. Off gives exact matching for users who need precise diacritics search (for example Quranic text study).
  3. The setting is per search session with a remembered default; the active mode shows in the search bar.
  4. Normalization applies to the query and the index side equally; results never silently mix modes.
- **Data:** Search mode preference.
- **API and events:** Search route with mode.
- **UI:** Mode indicator; default picker in settings.
- **Repo placement:** Search layer; `speech-text.ts` normalization (existing).
- **Dependencies:** ARB-001, ARB-006.
- **Acceptance:**
  - [ ] A diacritics-free query finds diacritized text in on mode and misses it in off mode (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified normalization helper).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Core Arabic feature; test corpus must include tatweel and alef variants.

### SRC-002 Search scope defaults

- **Parent / sub-features:** SRC-001.
- **What it does:** the user sets the default search scope: current deck, current course, or everything, with per-search override.
- **Rules and edge cases:**
  1. The default applies to the global search bar; scoped searches (inside a deck) start scoped.
  2. Everything-scope includes exam content (folder 24) and lists result sections by area.
  3. Scope choices persist per device.
  4. Empty-scope results explain the scope before suggesting to widen it.
- **Data:** Scope preference.
- **API and events:** Search route.
- **UI:** Scope chip on the search bar.
- **Repo placement:** Search layer; settings.
- **Dependencies:** SRC-001.
- **Acceptance:**
  - [ ] Widening scope re-runs the same query without retyping (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Scope labels are catalog entries.

### SRC-003 Search history

- **Parent / sub-features:** SRC-001.
- **What it does:** recent searches are kept locally for quick re-run, with a clear action and an off switch.
- **Rules and edge cases:**
  1. History holds the last 20 queries (`proposal`) per device; it never syncs.
  2. Off stops recording and offers to clear existing entries.
  3. Entries store the query text and scope, never results.
  4. History renders bidi-safe with mixed-direction queries (ARB-003).
- **Data:** Local history rows.
- **API and events:** Local store.
- **UI:** History list; clear action; toggle.
- **Repo placement:** Search layer; settings.
- **Dependencies:** ARB-003, SRC-001.
- **Acceptance:**
  - [ ] Off mode records nothing (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Bidi-safe rendering is the Arabic-specific requirement here.

### SRC-004 Search result ranking transparency

- **Parent / sub-features:** SRC-001.
- **What it does:** the user can see why a result matched: matched field (front, back, tag, note) shown on each result.
- **Rules and edge cases:**
  1. Every result row names the matched field with the matched fragment highlighted.
  2. Highlighting handles RTL text without breaking shaping (ARB-002).
  3. Exact-phrase matches (quoted queries) rank above term matches and say so with a badge.
  4. No personalization weighting exists; ordering is deterministic given the query.
- **Data:** Match metadata from the search layer.
- **API and events:** Search route.
- **UI:** Result rows with match info.
- **Repo placement:** Search layer.
- **Dependencies:** ARB-002, SRC-001.
- **Acceptance:**
  - [ ] Quoted queries rank first and badge (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** RTL highlight correctness is the Arabic requirement.

### KBD-001 Keyboard shortcut map

- **Parent / sub-features:** ACC-025.
- **What it does:** a settings page lists every keyboard shortcut by area, searchable, with the current bindings.
- **Rules and edge cases:**
  1. The list groups shortcuts by screen (review, exam, editor, global) and renders in the UI locale.
  2. Bindings show with the platform's modifier names; RTL layouts keep shortcut glyphs LTR (ARB-004).
  3. The page is reachable from settings and from the help shortcut.
  4. Screen reader users get the same list as a plain table (ACC-003).
- **Data:** Shortcut registry (new, static).
- **API and events:** None.
- **UI:** Shortcut map page.
- **Repo placement:** Settings; app shell.
- **Dependencies:** ACC-003, ACC-025, ARB-004.
- **Acceptance:**
  - [ ] Every registered shortcut appears in the map (CI check against the registry).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Glyph direction rule is the Arabic-specific part.

### KBD-002 Custom shortcuts

- **Parent / sub-features:** KBD-001.
- **What it does:** the user rebinds any shortcut; conflicts block saving until resolved.
- **Rules and edge cases:**
  1. Rebinding validates against all bindings in the same scope; conflicts name the colliding action.
  2. Reserved system and browser shortcuts are listed and cannot be used.
  3. A reset action restores defaults per area or globally.
  4. Bindings are per device and never sync (input methods differ across devices).
- **Data:** Binding overrides per device.
- **API and events:** Local store.
- **UI:** Rebind UI on the map page.
- **Repo placement:** Settings; app shell.
- **Dependencies:** KBD-001, SYN-005.
- **Acceptance:**
  - [ ] A conflicting binding refuses with the colliding action named (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Action names are catalog entries.

### KBD-003 Review and exam input speed settings

- **Parent / sub-features:** KBD-001.
- **What it does:** power users tune review input: single-key grading on or off, and auto-advance delay after grading.
- **Rules and edge cases:**
  1. Single-key grading (1-4 keys) is on by default on devices with keyboards; off requires clicking.
  2. Auto-advance delay choices: instant, 300 ms, 800 ms (`proposal`); screen reader verbosity full mode forces 800 ms minimum (ACC-028).
  3. During exams, single-key grading follows the exam's own settings (ARE-122), not this one.
  4. Settings live per device.
- **Data:** Per-device values.
- **API and events:** Local store.
- **UI:** Speed settings section.
- **Repo placement:** Review flow; settings.
- **Dependencies:** ACC-028, ARE-122, KBD-001.
- **Acceptance:**
  - [ ] Full verbosity forces the 800 ms floor (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** No direction-specific behavior.
