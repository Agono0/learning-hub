# 13.9 Language and direction (detailed entries)

**Status:** reachable - `packages/core/src/i18n/direction-rules.ts` exists and the import graph reaches it; `packages/core/tests/direction-rules.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Upgrades the short LAN entries from `01-settings-rtl-arabic-calendars.md`. Research: `../research/cldr-arabic-numbers-dates-bidi-04.md` (numbering systems, locale fallback, bidi), `../research/icu-cldr-plurals-inventory-l10n-03.md` (plural contracts), `../research/gap3-rtl-arabic-locale.md` (corpus: Notion block direction controls, Obsidian 1.6 RTL mechanics, Anki per-field direction; all docs only).

### LAN-001 Locale setting and message catalogs

- **Parent / sub-features:** LAN (language and direction). Children: I18N-001 catalog (detailed in 04-product-i18n-detailed.md).
- **What it does:** the user picks the UI language, at least English and Arabic, with pluralization through CLDR rules and a catalog per locale.
- **Rules and edge cases:**
  1. Arabic has six plural categories, so every count message uses plural syntax; a singular/plural helper is a build error (I18N-005).
  2. Locale choice is account scope and syncs; a device can follow the OS instead via a 'system' option.
  3. The language switch applies without sign-out and keeps the current page (I18N-002).
  4. The catalog decision (library, bundle size, server-component support) is recorded before translation work starts (I18N-001 acceptance).
- **Data:** Registry key locale, enum (system, en, ar), account scope, syncs.
- **API and events:** Locale resolution per I18N-002.
- **UI:** Language picker in Language and region.
- **Repo placement:** Registry; `packages/i18n` (new); layout.tsx (existing, replace hardcoded lang).
- **Dependencies:** I18N-001, I18N-002, SET-003.
- **Acceptance:**
  - [ ] Switching to Arabic renders the UI in Arabic with correct plurals on a fixture page.
  - [ ] A build check fails on a two-form plural helper (lint).
- **Test plan:** Unit plural table (I18N-005a); UI.
- **Sources:** Research `icu-cldr-plurals-inventory-l10n-03.md` (six categories, official chart).
- **Baseline:** [ ] no catalog or library exists (verified search).
- **Arabic and RTL:** Core requirement.

### LAN-002 Layout direction follows locale

- **Parent / sub-features:** LAN-001.
- **What it does:** the root direction follows the locale, individual blocks can override, and new code uses logical CSS properties.
- **Rules and edge cases:**
  1. The server renders `dir` on the html element from the resolved locale; no client-side flip after load (I18N-002).
  2. New components use logical properties (margin-inline-start, padding-inline-end, inset-inline); a lint rule flags physical left and right utilities.
  3. User content keeps its own direction regardless of UI direction (`dir='auto'` on content blocks).
  4. Canvas, whiteboard and graph views keep their coordinate space; only their chrome mirrors (I18N-004).
- **Data:** None beyond locale.
- **API and events:** None.
- **UI:** App-wide.
- **Repo placement:** layout.tsx; globals.css; lint script (new).
- **Dependencies:** LAN-001, I18N-004.
- **Acceptance:**
  - [ ] Lint flags a new physical-direction utility (test).
  - [ ] html dir flips server-side on locale switch (e2e).
- **Test plan:** Lint test; e2e.
- **Sources:** Research `gap3-rtl-arabic-locale.md` (Obsidian .mod-rtl and dir=auto mechanics, docs only).
- **Baseline:** [ ] html has no dir; physical utilities present (verified counts in 04 file).
- **Arabic and RTL:** Core requirement.

### LAN-003 Mixed-direction text rendering

- **Parent / sub-features:** LAN-002.
- **What it does:** Arabic and Latin mixed in one string render in the right order with correct boundary punctuation.
- **Rules and edge cases:**
  1. Blocks set `dir='auto'`; the user can force a block's direction from the block menu (Notion documents the same control, research).
  2. Interpolated values wrap in isolates so numbers and names do not absorb neighbors (research restaurant example).
  3. A visual test fixture covers: Arabic sentence with an embedded URL, a trailing exclamation, a Latin brand name, and a number.
  4. Numbers are weakly typed and run LTR inside RTL text; fixtures lock this (research).
- **Data:** Block direction override in the document model (`unknown`: editor schema).
- **API and events:** None.
- **UI:** Editor, card faces, search results, notification text.
- **Repo placement:** Editor (folder 02 owns blocks); shared isolate helper (new).
- **Dependencies:** LAN-002, I18N-004.
- **Acceptance:**
  - [ ] All fixture cases pass the visual test.
- **Test plan:** Visual fixtures; unit dir attribute.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (W3C uba-basics, verified quotes).
- **Baseline:** `[~]` `autoDirection`, `blockDirAttribute` and `interpolateIsolated` in `packages/core/src/i18n/direction-rules.ts` are tested; the editor does not use them and the visual fixture is not built.
- **Arabic and RTL:** Core requirement.

### LAN-004 Icon mirroring rules

- **Parent / sub-features:** LAN-002.
- **What it does:** directional icons (back, forward, chevrons, progress, undo) mirror in RTL; symmetric icons (play, clock, check, star) do not.
- **Rules and edge cases:**
  1. Every icon in the shared set carries a `mirrors` flag; a build test fails on an unflagged icon.
  2. Mirroring happens at the icon component level from the locale direction, never by hand-rotated copies.
  3. Icons depicting real-world asymmetric objects (a hand writing) do not mirror.
  4. Numbers inside icons (like a step badge) do not mirror.
- **Data:** Icon registry flag (new).
- **API and events:** None.
- **UI:** App-wide chrome.
- **Repo placement:** Icon component (`unknown`: locate the shared icon set); registry (new).
- **Dependencies:** LAN-002.
- **Acceptance:**
  - [ ] Build test covers every icon (unflagged fails).
  - [ ] Visual RTL snapshot shows mirrored and unmirrored sets correctly.
- **Test plan:** Unit registry; visual.
- **Sources:** Our design; corpus practice per gap3 research (Obsidian auto-mirroring, docs only).
- **Baseline:** `[~]` `ICON_MIRROR`, `iconMirrors` and `unflaggedIcons` are tested; the app has no shared icon set yet, so no build test runs over real icons.
- **Arabic and RTL:** Core requirement.

### LAN-005 Keyboard shortcuts across layouts

- **Parent / sub-features:** LAN-002.
- **What it does:** shortcuts keep the same physical keys in every keyboard layout, and the help sheet shows the key as labeled on the current layout.
- **Rules and edge cases:**
  1. Shortcuts bind to physical key codes, not characters, so an Arabic layout does not break them.
  2. The help sheet renders the key label for the active layout where the platform exposes it; per-platform behavior is `[unverified]`.
  3. IME-active fields suppress single-key shortcuts (SET-033).
  4. A manual test on an Arabic physical layout is part of the release script.
- **Data:** None.
- **API and events:** None.
- **UI:** Shortcut layer; help sheet.
- **Repo placement:** Shortcut layer (`unknown`: locate); help sheet component.
- **Dependencies:** SET-033.
- **Acceptance:**
  - [ ] Shortcut fires with an Arabic layout active (manual script).
- **Test plan:** Manual script; unit key-code mapping.
- **Sources:** Our design; per-platform behavior unverified.
- **Baseline:** `[~]` `shortcutMatches` binds to physical key codes and ignores a bare key while composing, tested; no shortcut handler calls it and the Arabic-layout manual script is not written.
- **Arabic and RTL:** Key labels follow the layout, not the locale.

### LAN-006 Numeral system choice

- **Parent / sub-features:** LAN-001.
- **What it does:** the user picks Western (0-9) or Arabic-Indic (٠-٩) digits for display; stored values stay Western.
- **Rules and edge cases:**
  1. Default follows the locale data: bare `ar` defaults to Latin digits, country locales like ar-EG and ar-SA default to Arabic-Indic (CLDR charts, research); the setting overrides.
  2. Parsing accepts both numeral families everywhere a number is typed (ARE-016).
  3. Charts, timers and counters follow the same setting (I18N-005).
  4. A number is never converted in storage or export, only at render.
- **Data:** Registry key numerals, enum (locale, western, arab), account scope, syncs.
- **API and events:** Format helpers (I18N-005).
- **UI:** Picker in Language and region with live examples.
- **Repo placement:** `packages/i18n/src/format.ts` (new); registry.
- **Dependencies:** I18N-005, LAN-001.
- **Acceptance:**
  - [ ] Every number on a fixture page changes family on toggle (visual test).
  - [ ] Stored data unchanged after toggle (test).
- **Test plan:** Unit; visual.
- **Sources:** Research `cldr-arabic-numbers-dates-bidi-04.md` (default and native numbering per locale, verified quotes).
- **Baseline:** `[~]` `localeDefaultNumerals`, `toDisplayNumerals`, `toWesternNumerals` and `parseTypedNumber` are tested; the shipped setting still renders Western digits for `auto` and no surface uses the parser.
- **Arabic and RTL:** Core requirement.

### LAN-007 Locale collation for sorting

- **Parent / sub-features:** LAN-001.
- **What it does:** lists sort by locale collation; Arabic sort ignores diacritics at the primary level.
- **Rules and edge cases:**
  1. Sorting uses Intl.Collator with the resolved locale, not byte order.
  2. Arabic collation strength: primary ignores diacritics and alef hamza forms; a 'strict' sort option distinguishes them.
  3. Mixed Arabic and Latin lists interleave per collation rules, not 'all Latin first'.
  4. Sort stability: equal keys keep their previous order (stable sort test).
- **Data:** None.
- **API and events:** Sort helper in core.
- **UI:** All sortable lists (pages, decks, cards, questions).
- **Repo placement:** `packages/i18n/src/sort.ts` (new); consumers per list.
- **Dependencies:** LAN-001, ARB-001.
- **Acceptance:**
  - [ ] A 20-name fixture sorts per collation, stable (unit test).
- **Test plan:** Unit fixtures.
- **Sources:** Our design; collation is platform Intl behavior.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Core requirement.
