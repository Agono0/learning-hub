# 16.65 Regional formats and calendars

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover regional formats, week starts and calendar systems in the interface. Core accessibility is 16.1.

### RGN-001 Locale format rules

- **Parent / sub-features:** RGN-000 regional formats. Children RGN-002 to RGN-008.
- **What it does:** Dates, numbers, currency free text and lists use the locale with an override.
- **Rules and edge cases:**
  1. Locale from system.
  2. Override per app.
  3. Examples in settings.
  4. Test list of 8 locales.
  5. Fallback documented.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/locale.ts` (new), tests `packages/core/tests/locale.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Eight locales render.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-002 Week start and weekends

- **Parent / sub-features:** RGN-001.
- **What it does:** Week start and weekend days follow the region with a setting.
- **Rules and edge cases:**
  1. Saturday start for some regions.
  2. Weekend Friday and Saturday option.
  3. Calendar grid follows.
  4. Digest week follows.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/week.ts` (new), tests `packages/core/tests/week.test.ts` (new)
- **Dependencies:** DTP-001
- **Acceptance:**
  - [ ] Grid starts per setting.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-003 Hijri and other calendars display

- **Parent / sub-features:** RGN-001.
- **What it does:** Optional Hijri date display beside Gregorian.
- **Rules and edge cases:**
  1. Display only.
  2. Source of conversion unverified.
  3. One day tolerance note.
  4. Never used for deadlines unless chosen.
  5. Arabic numerals option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/hijri.ts` (new), tests `packages/core/tests/hijri.test.ts` (new)
- **Dependencies:** STL-007
- **Acceptance:**
  - [ ] Both dates shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-004 Numeral systems

- **Parent / sub-features:** RGN-001.
- **What it does:** Latin and Arabic Indic digits are a setting and apply everywhere.
- **Rules and edge cases:**
  1. Input accepts both.
  2. Display setting.
  3. Exports keep Latin.
  4. Search matches both.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/numerals.ts` (new), tests `packages/core/tests/numerals.test.ts` (new)
- **Dependencies:** DTP-004
- **Acceptance:**
  - [ ] Search matches both.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-005 Time formats and zones

- **Parent / sub-features:** RGN-001.
- **What it does:** 12 and 24 hour and zone abbreviations are consistent.
- **Rules and edge cases:**
  1. Setting.
  2. Zone in text for events.
  3. DST change notes.
  4. Travel notice.
  5. Test dates around DST.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/time.ts` (new), tests `packages/core/tests/time.test.ts` (new)
- **Dependencies:** TZN-004
- **Acceptance:**
  - [ ] DST case passes.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-006 Sorting and collation

- **Parent / sub-features:** RGN-001.
- **What it does:** Lists sort by locale rules including Arabic letters.
- **Rules and edge cases:**
  1. Collation per language.
  2. Diacritics ignored option.
  3. Mixed script order.
  4. Stable sort.
  5. Test sets.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/sort.ts` (new), tests `packages/core/tests/sort.test.ts` (new)
- **Dependencies:** RGN-001
- **Acceptance:**
  - [ ] Arabic order correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-007 Address, phone and name fields

- **Parent / sub-features:** RGN-001.
- **What it does:** Forms avoid assumptions about names and addresses.
- **Rules and edge cases:**
  1. Single name field option.
  2. No required last name.
  3. International phone.
  4. No address in core flows.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/names.ts` (new), tests `packages/core/tests/names.test.ts` (new)
- **Dependencies:** DTP-008
- **Acceptance:**
  - [ ] Single name works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### RGN-008 Regional text direction in numbers and mixed text

- **Parent / sub-features:** RGN-001.
- **What it does:** Numbers, URLs and Latin words inside Arabic text display in correct order.
- **Rules and edge cases:**
  1. Isolation marks.
  2. Test strings.
  3. Copy keeps order.
  4. Mixed lists.
  5. Visual tests.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/regional/bidi.ts` (new), tests `packages/core/tests/bidi.test.ts` (new)
- **Dependencies:** RGN-001
- **Acceptance:**
  - [ ] Test strings render.
- **Test plan:** Visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
