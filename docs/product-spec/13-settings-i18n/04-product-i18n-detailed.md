# 13.8 Product i18n: English source, Arabic translation (detailed)

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `apps/web/tests/speech-text.test.ts` imports it; not driven in a browser.

Per Ag's instruction (Nov 29): the docs stay English only. The PRODUCT is Arabic and English, with Arabic being the translation of any English feature or content that is added, and the spec covers all feature types. Template: `../00-entry-template.md`. Repo checked at commit 37105ab.

## Verified starting point

- There is no message catalog or i18n library. A search for next-intl, react-intl, i18next, lingui and formatjs in `apps` and `packages` found no use (only unrelated words matching "i18n" in a few content files).
- `apps/web/app/layout.tsx` hardcodes `lang="en"` on `<html>` and sets no `dir`.
- Fonts are `Sora` (headings) and `Inter` (body) via `next/font/google`. Neither is known to cover Arabic script, `[unverified]`, so Arabic would fall back to the system font.
- Only 3 matches for `direction`, `margin-inline` or `padding-inline` in `apps/web/app/globals.css`, and 5 for physical `ml-`, `mr-`, `pl-`, `pr-` patterns. Component files were not counted here.
- `Intl.` and `toLocale*` calls exist in dashboard and study components (for example `TimerWidget.tsx`, `TodayHero.tsx`, `MaxFocusSessionHistory.tsx`), so formatting is already ad hoc per component.
- `apps/web/src/lib/speech-text.ts` is the only file that matched Arabic or Hijri terms.
- `apps/web/app/layout.tsx` sets theme from localStorage in an inline script. A locale cookie must be read on the server instead, so the first paint has the right `lang` and `dir`.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### I18N-001 Message catalog and extraction

- **What it does:** every user-facing string comes from a keyed catalog. English is the source file. Arabic is a second file with the same keys.
- **Rules:**
  1. Keys are stable ids, never the English sentence.
  2. Messages use ICU syntax for plurals, select and number formats.
  3. A build check fails when a key exists in English and not in Arabic, unless it is on a short allowlist with an owner and a date.
  4. A build check fails on a key in Arabic that no longer exists in English.
  5. Strings in server errors, emails, notifications, MCP tool text and CLI output also use the catalog (they are user-facing too).
- **Data:** `packages/i18n/src/locales/en.json`, `ar.json` (new package, `new`). No database change.
- **API:** `t(key, values)` for web, a server helper with the same signature for `apps/server`, `apps/mcp`, `apps/cli`.
- **UI:** none beyond rendering.
- **Repo placement:** new `packages/i18n`; wire into `apps/web/src`, `apps/server/src`, `apps/cli/src`, `apps/mcp/src`. Library choice is open (`unknown`), record it in a decision file first.
- **Dependencies:** LAN-001, LAN-002.
- **Acceptance:**
  - [ ] Decision record exists with the library, bundle size impact and server-component support.
  - [ ] Parity check runs in CI and fails on a missing Arabic key.
  - [ ] No literal user-facing string remains in a sample of 20 components (lint rule).
- **Test plan:** unit tests for the parity script; lint rule test; snapshot of the Arabic page.
- **Sources:** repo search above. No competitor claim made.
- **Baseline:** [~] at 68a0b66a `apps/server`, `apps/mcp`, `apps/cli` exist; `packages/i18n/src/locales/en.json`, `packages/i18n` missing. (kept from the 37105ab pass)
- **Arabic and RTL:** this entry carries the Arabic requirement.

### I18N-002 Locale resolution, `lang` and `dir`

- **Rules:**
  1. Order: user setting, then cookie, then `Accept-Language`, then English.
  2. The server renders `lang` and `dir` on `<html>` from the resolved locale. No client flip after load.
  3. Supported at start: `en`, `ar`. Regional variants such as `ar-EG` and `ar-SA` map to `ar` for strings and keep their region for formats.
  4. A language switch applies without a full sign-out and keeps the current page.
  5. Text content the user wrote keeps its own direction (`dir="auto"`), regardless of UI direction.
- **Data:** `user_settings` locale field (`unknown`: check the settings JSON shape in `packages/db/src/schema.ts`). Cookie `lh-locale`.
- **Repo placement:** `apps/web/app/layout.tsx` (replace `lang="en"`), middleware under `apps/web` (new), settings page under `apps/web/app/settings`.
- **Acceptance:**
  - [ ] Switching to Arabic yields `<html lang="ar" dir="rtl">` on the next server render.
  - [ ] The inline theme script and locale cookie do not conflict.
  - [ ] Screen reader language announcements follow `lang`.
- **Test plan:** e2e per resolution order; header tests.
- **Baseline:** [~] at 68a0b66a `packages/db/src/schema.ts`, `apps/web/app/layout.tsx`, `apps/web` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** yes, the core.

### I18N-003 Arabic-capable fonts and typography

- **Rules:** a font stack with Arabic coverage is chosen and loaded only when the locale is Arabic. Line height is larger for Arabic. Letter spacing is never applied to Arabic text (it breaks joining). No italic or uppercase transforms on Arabic.
- **Repo placement:** `apps/web/app/layout.tsx`, `apps/web/app/globals.css` tokens `--font-body`, `--font-heading`.
- **Acceptance:**
  - [ ] Arabic body text renders with the chosen font and not a fallback (visual test).
  - [ ] Contrast tests still pass in the Arabic styles (`design-token-contrast.test.ts`).
  - [ ] No `letter-spacing` rule applies to `:lang(ar)`.
- **Baseline:** [~] at 68a0b66a `apps/web/app/layout.tsx`, `apps/web/app/globals.css` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** yes.

### I18N-004 Logical layout and RTL audit

- **Rules:** replace physical left and right with logical properties. Mirror directional icons (a `mirrors` flag in the icon set). Animations that slide in from an edge flip. Scrollbars, drawers and sheets open from the inline-start side.
- **Repo placement:** `apps/web/app/globals.css`, `apps/web/src/components/**`, a lint script in `scripts/` (`unknown`: confirm the folder).
- **Acceptance:**
  - [ ] A script counts physical-direction classes and the count only goes down in CI.
  - [ ] Screenshots of the 10 main pages in RTL are reviewed by a person. Overflows and clipped icons are filed as issues.
  - [ ] Canvas, whiteboard and graph views keep their own coordinate space and are not mirrored, only their chrome is.
- **Baseline:** [~] at 68a0b66a `apps/web/app/globals.css` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** yes.

### I18N-005 Plurals, gender and number formats

- **Rules:** Arabic uses six CLDR plural categories (zero, one, two, few, many, other). Counts in messages always use plural syntax. Numbers, percentages and units use `Intl.NumberFormat` with the user's numeral choice. Currency shows per plan region.
- **Acceptance:**
  - [ ] A test iterates 0, 1, 2, 3, 11, 100 and checks the right category for a sample message in `ar`.
  - [ ] The numeral setting (Western or Arabic-Indic) changes every number on a page, including charts and timers.
  - [ ] Stored data stays Western digits.
- **Repo placement:** `packages/i18n/src/format.ts` (new), replacing ad hoc `Intl` calls found in `apps/web/src/components/dashboard/*`.
- **Baseline:** [~] at 68a0b66a the cited path is missing; `apps/web/src/lib/format.ts` has the same file name. (kept from the 37105ab pass)
- **Arabic and RTL:** yes.

### I18N-006 Calendars, dates and Hijri

- **Rules:** the user picks Gregorian, Hijri (Umm al-Qura) or both side by side. Dates use `Intl.DateTimeFormat` with a calendar option. Hijri month start can differ by a day across sources, so the UI says which rule it uses. Week start comes from CAL-001.
- **Acceptance:**
  - [ ] A date picker shows both calendars when set to both.
  - [ ] Exam dates stored as Gregorian day keys show a Hijri label without changing the stored value.
  - [ ] A test covers a Hijri month boundary.
- **Repo placement:** `packages/i18n/src/calendar.ts` (new), date inputs in `apps/web/src/components`.
- **Baseline:** [~] at 68a0b66a `apps/web/src/components` exists; `packages/i18n/src/calendar.ts` missing. (kept from the 37105ab pass)
- **Arabic and RTL:** yes.

### I18N-007 Arabic search and text normalization

- **Rules:** search and card matching fold alef forms (أ إ آ to ا), ya and alif maqsura, ta marbuta and ha as an option, tashkeel and tatweel. Latin and Arabic in one query both match. Normalization applies on both the index and the query.
- **Repo placement:** `packages/core/src/tasks/search.ts` (existing), the search handlers in `apps/web/src/server/handlers`, a shared `packages/i18n/src/arabic-normalize.ts` (new).
- **Acceptance:**
  - [ ] A table test of 30 pairs passes.
  - [ ] Search for a word without tashkeel finds the text with it.
  - [ ] Normalization never changes stored text, only the index key.
- **Baseline:** [~] at 68a0b66a `packages/core/src/tasks/search.ts`, `apps/web/src/server/handlers` exist; `packages/i18n/src/arabic-normalize.ts` missing. (kept from the 37105ab pass)
- **Arabic and RTL:** yes.

### I18N-008 Translation workflow, glossary and fallback

- **Rules:**
  1. A glossary file of product terms with the agreed Arabic term and notes (card, deck, review, streak, exam, workspace).
  2. A missing Arabic string falls back to English, shown in English with `lang="en"` on that element, and is logged.
  3. A pseudo-locale (`en-XA`, expanded text) and an RTL pseudo-locale exist for testing layout.
  4. Machine-translated strings are flagged in the catalog metadata until a person reviews them.
  5. User-created content is never auto-translated. Optional translate-on-demand is a separate feature.
- **Repo placement:** `packages/i18n/glossary.json`, `packages/i18n/scripts/`.
- **Acceptance:**
  - [ ] A missing key in `ar` renders English and logs once per key.
  - [ ] The pseudo-locale builds and the 10 main pages show no clipped text.
  - [ ] Every glossary term is used consistently (a script flags drift).
- **Baseline:** [ ] at 68a0b66a none of  exist.
- **Arabic and RTL:** yes.

### I18N-009 Content and feature parity rule

- **Rules:** a feature is not "done" until it has English source strings, Arabic strings, RTL layout checked, and a numerals and date check. The PR template gets a checklist. Built-in content (templates, sample decks, onboarding, help) is translated as content, with an Arabic reviewer.
- **Repo placement:** `.github/pull_request_template.md` (`unknown`: confirm), `packages/core/src/**/content.ts` files found in the search above.
- **Acceptance:**
  - [ ] PR template has the four checks.
  - [ ] Built-in content files have an Arabic counterpart or an open issue.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** yes.

Related original ideas: `../23-brainstorm-original-ideas/original-idea-06-product-i18n.md` (proposals, labeled, not baseline).

### I18N-005a Arabic plural rule table (correction)

- **Rule:** Arabic plural category depends on `n mod 100`, not on a "100 and above" cutoff. For example 103 falls in the few category and 111 in the many category. The test uses the exact CLDR rule table from `../research/icu-cldr-plurals-inventory-l10n-03.md` (official contracts, not executed).
- **Acceptance:**
  - [ ] A table test covers 0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 110, 111, 199 and 200 against the CLDR rules and passes.
  - [ ] MF2 message format is draft and is not used as a stable target. ICU message syntax stays the choice until a decision record says otherwise.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
