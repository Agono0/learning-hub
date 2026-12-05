# 13. Settings, language, RTL, Arabic and calendars

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. Our users write Arabic, so RTL and Arabic text handling are product requirements, not polish.

## 13.0 What the repo has today

- `apps/web/app/settings/page.tsx` is a single settings page.
- Review card faces set `dir="auto"` (locked by `apps/web/tests/review-bidi.test.ts`).
- Arabic handling exists only inside the tasks search (`packages/core/src/tasks/search.ts`) and a few prompt and practice text helpers. There is no shared Arabic normalizer used by global search.
- The weekly report computes a 7 day window ending today from a timezone offset in minutes (`apps/web/src/lib/weekly.ts`). There is no configurable week start.
- `packages/core/src/ics.ts` exports and parses ICS calendar feeds.
- There is no translation framework. Strings are English literals in components.

## 13.1 Settings structure

- **SET-001** Settings are grouped into a fixed set of sections: Account, Appearance, Language and region, Study, Notifications, Sync and backup, Integrations, AI, Privacy, Advanced.
  - [~] One page exists. Split into routed sections with a left list and a search box.
  - [ ] Each section has a stable URL so help links and support can point to it.
- **SET-002** Settings search matches labels and descriptions and jumps to the setting.
  - [ ] Index is built from a static registry, not from rendered DOM.
- **SET-003** Every setting is declared once in a typed registry with id, section, type, default, scope and whether it syncs.
  - [ ] Scope is device, account or workspace.
  - [ ] A test fails when a setting has no default or no scope.
- **SET-004** Device-local settings never sync, and the UI marks them "this device only".
  - [~] `DEVICE_LOCAL_TABLES` exists for storage. Add the same marker in the UI.
- **SET-005** Reset to default exists per setting and per section, with a confirm for the section.
- **SET-006** Changing a setting that needs a reload says so before applying it.
- **SET-007** Settings that affect other people (sharing defaults, display name) say who sees the change.

## 13.2 Appearance

- **SET-010** Theme: light, dark, system, and the atelier palette family.
  - [x] Tokens and contrast tests lock WCAG AA for every palette in light and dark.
  - [ ] A setting for reduced transparency and for increased contrast. `[unverified]` demand.
- **SET-011** Font size scale (small, default, large, extra large) applies to editor and chrome.
- **SET-012** Reduced motion respects the OS and has an in-app override.
- **SET-013** Editor width: narrow, default, wide, full.
- **SET-014** Accent color choice is limited to palettes that pass the contrast tests. No free color picker for text-bearing surfaces.

## 13.3 Language and direction

- **LAN-001** The UI supports a locale setting with at least English and Arabic.
  - [ ] Choose a message-catalog approach and record it in a decision file before translating. `[unverified]` which library fits the Next.js version in use.
  - [ ] Pluralization follows CLDR rules. Arabic has six plural categories, so a simple singular/plural helper is not enough.
- **LAN-002** Layout direction follows the locale, and individual text blocks can override it.
  - [ ] The root sets `dir` from the locale.
  - [ ] Use logical CSS properties (`margin-inline-start`, `padding-inline-end`, `inset-inline`) instead of left and right in new code.
  - [ ] A lint rule or test flags new physical left and right utilities in components.
- **LAN-003** Mixed-direction text renders correctly.
  - [x] Review card faces use `dir="auto"`.
  - [ ] Editor blocks each set `dir="auto"` and the user can force RTL or LTR per block.
  - [ ] Numbers, URLs and Latin words inside Arabic text do not reorder punctuation. Add a visual test with a mixed sentence.
- **LAN-004** Icons that imply direction (back, forward, progress, chevrons) mirror in RTL. Icons that do not (play, clock, check) do not.
  - [ ] Each icon in the shared set has a `mirrors` flag.
- **LAN-005** Keyboard shortcuts keep the same physical keys in every layout, and the shortcut list shows the key as labeled on the current layout. `[unverified]` per-platform behavior.
- **LAN-006** Numerals: let the user choose Western (0-9) or Arabic-Indic (٠-٩) digits for display. Stored values stay Western.
  - [ ] Parsing accepts both when the user types a number.
- **LAN-007** Sorting uses locale collation. Arabic sort ignores diacritics at the primary level.

## 13.4 Arabic text handling

- **ARB-001** Provide one shared normalizer in `packages/core` used by every search and matcher.
  - [~] Task search has its own folding. Move it into one module and reuse it.
  - [ ] Fold alef variants (أ إ آ ٱ) to ا.
  - [ ] Fold ya and alef maqsura (ى ي) and ta marbuta and ha (ة ه) as options, off by default for ta marbuta and ha because it changes meaning. `[unverified]` default.
  - [ ] Remove tashkeel (diacritics) and tatweel (kashida) for matching, never from stored text.
  - [ ] Map Arabic-Indic and Persian digits to Western for matching.
  - [ ] Table tests with at least 40 cases.
- **ARB-002** Highlighting search hits maps back to original text positions after folding.
  - [ ] Normalization returns an index map or the highlighter works on grapheme clusters.
- **ARB-003** Flashcard answer checking for typed answers uses the same folding with a strictness setting (strict, ignore diacritics, ignore diacritics and hamza).
  - [ ] The setting is per deck.
- **ARB-004** Fonts: ship or reference a font stack with Arabic coverage and verify it renders connected forms and diacritics without clipping at line heights used in the editor.
  - [ ] A visual test with fully vowelled text.
- **ARB-005** Spell check and autocorrect are language-aware and can be turned off per block. `[unverified]` platform support.
- **ARB-006** Text selection and caret movement in bidi text follows the platform behavior. Do not reimplement it. Add a manual test script for the editor.

## 13.5 Calendars and time

- **CAL-001** Week start is a setting (Saturday, Sunday, Monday) with a default from the locale.
  - [ ] The weekly report, planner, date pickers and streak week boundaries all read it.
  - [ ] A test runs the weekly window for each start day.
- **CAL-002** Weekend days are a setting. Several countries use Friday and Saturday.
- **CAL-003** Hijri calendar display is an optional secondary calendar.
  - [ ] Display only, in date pickers and the planner. Stored dates stay Gregorian ISO.
  - [ ] Use the platform `Intl` calendar support, and say the date can differ by one day from local moon sighting.
  - [ ] Decide if the Umm al-Qura variant or a tabular variant is used and record it. `[unverified]`.
- **CAL-004** Time zone is a setting with automatic detection and manual override.
  - [~] The weekly report takes an offset in minutes. Use a named zone instead of a raw offset so daylight changes are correct.
  - [ ] Day boundaries for streaks and due counts use the chosen zone and an optional day-start hour (for example 4:00).
- **CAL-005** Ramadan and travel: let the user pause streak penalties for a date range. `[unverified]` demand.
- **CAL-006** Calendar feeds.
  - [x] ICS export and parse exist in `ics.ts`.
  - [ ] Two-way sync with an external calendar is not built. Spec it as a separate item, with the conflict rules from 12.5.
  - [ ] Imported feeds are read-only and refresh on a schedule with a visible last-refresh time.

## 13.6 Accessibility

- **ACC-001** Every interactive control is reachable by keyboard with a visible focus ring that passes contrast.
- **ACC-002** Screen reader labels exist for icon-only buttons, and live regions announce save, sync and error states.
- **ACC-003** No information is conveyed by color alone (due states, heatmap, status chips).
- **ACC-004** The editor exposes blocks as a structured list to assistive tech. `[unverified]` how the current editor does this. Test with at least one screen reader per platform before claiming support.
- **ACC-005** Target sizes meet a 44 pixel minimum on touch layouts.
- **ACC-006** Dynamic type and zoom up to 200 percent do not clip or overlap.

## 13.7 Account settings

- **ACC-010** Display name, avatar, email, password or passkey, connected sign-in providers.
- **ACC-011** Sessions list with sign-out of other devices.
- **ACC-012** Export my data and delete my account sit in Privacy, with the retention statement from PRM-054.
- **ACC-013** Two-factor setup lists recovery codes once and never shows them again. Recovery codes are collected in the browser only, never through chat or email.

Research input: `../research/gap3-rtl-arabic-locale.md`. It is docs-only and not runtime-tested. Hijri and Arabic search folding had no retrieved docs, so every entry above is an acceptance criterion for us to test, not a claim about another product.
