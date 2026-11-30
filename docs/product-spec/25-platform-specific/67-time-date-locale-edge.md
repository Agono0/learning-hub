# 25. Platform specific: time, date and locale edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per time and locale failure mode. Basics live in 24-time-date-locale and folder 26, 39-clock-skew; these entries cover calendar oddities, formatting edges and future dates.

### PLAT-666 Leap seconds and unusual minutes

- **Parent / sub-features:** 24-time-date-locale.
- **What it does:** Times outside the ordinary range.
- **Rules and edge cases:**
  1. All storage is UTC instants; leap seconds are the OS and library's concern (aligns with LSYN-087) (new rule).
  2. Duration math uses monotonic clocks (LSYN-085) so smeared leap seconds never break intervals (new rule).
  3. Display of a leap-second instant follows the platform formatter (new rule).
  4. Tests include the last known leap-second date in the corpus (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared date layer (`unknown`).
- **Dependencies:** LSYN-085, LSYN-087.
- **Acceptance:**
  - [ ] Leap dates never crash or misorder.
- **Test plan:** Leap corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-667 Historical timezone data changes

- **Parent / sub-features:** PLAT-666.
- **What it does:** Countries changing their timezone rules.
- **Rules and edge cases:**
  1. Timezone rules come from the OS tz database (aligns with LSYN-087 rule 4) (new rule).
  2. Stale OS tz data shifts displayed local times; stored instants stay correct (new rule).
  3. A known tz-data problem documents in release notes when it affects users (new rule).
  4. Tests pin a set of historical tz transitions (Egypt DST changes included) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared date layer (`unknown`).
- **Dependencies:** LSYN-087, PLAT-666.
- **Acceptance:**
  - [ ] Historical transitions display per the OS database.
- **Test plan:** Transition corpus including Egypt.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic locale conventions verified.

### PLAT-668 Week numbering and start-of-week

- **Parent / sub-features:** PLAT-667.
- **What it does:** Week displays across locales.
- **Rules and edge cases:**
  1. Week start follows the locale (aligns with PLAT-527) (new rule).
  2. Week numbers, where shown, follow ISO 8601 unless the locale convention differs and the platform formatter says so (new rule).
  3. Date pickers render the locale's week layout (new rule).
  4. Relative week phrasing (this week, next week) localizes idiomatically (aligns with PLAT-527 rule 4) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Pickers and week views.
- **Repo placement:** Shared date layer (`unknown`).
- **Dependencies:** PLAT-527, PLAT-667.
- **Acceptance:**
  - [ ] Week displays match locale in every picker.
- **Test plan:** Locale week matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic week conventions verified.

### PLAT-669 Future-dated content

- **Parent / sub-features:** PLAT-666.
- **What it does:** Items dated in the future.
- **Rules and edge cases:**
  1. Future dates are valid and display normally; the app never rewrites them (new rule).
  2. Sorting by date handles future dates predictably (new rule).
  3. Relative phrasing for future dates (in 3 days) localizes correctly (new rule).
  4. Reminder features schedule future dates in UTC instants, surviving tz changes (aligns with LSYN-086) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Date displays.
- **Repo placement:** Shared date layer (`unknown`).
- **Dependencies:** LSYN-086, PLAT-666.
- **Acceptance:**
  - [ ] Future dates survive tz changes.
- **Test plan:** Future date matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic relative phrasing verified.

### PLAT-670 Relative time accuracy and refresh

- **Parent / sub-features:** PLAT-669.
- **What it does:** Stale "2 hours ago" labels.
- **Rules and edge cases:**
  1. Relative labels refresh on view re-entry and on a 1-minute timer while visible (proposal) (new rule).
  2. Labels past a week switch to absolute dates (proposal) (new rule).
  3. Tooltip or long-press reveals the absolute timestamp (new rule).
  4. Refresh timers pause when views are not visible (aligns with PLAT-490 economy) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Timestamp labels.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-490, PLAT-669.
- **Acceptance:**
  - [ ] Labels never go visibly stale.
- **Test plan:** Time-passage UI test.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Labels localized.

### PLAT-671 Calendar picker extremes

- **Parent / sub-features:** PLAT-668.
- **What it does:** Pickers at range boundaries.
- **Rules and edge cases:**
  1. Pickers support the full range the feature needs; artificial year limits are documented per feature (new rule).
  2. Invalid manual entries (February 30) correct with explanation, never silent change (new rule).
  3. Non-Gregorian display in pickers follows PLAT-527 (new rule).
  4. Keyboard entry in pickers works per PLAT-493 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Date pickers.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-493, PLAT-527, PLAT-668.
- **Acceptance:**
  - [ ] Invalid dates correct visibly.
- **Test plan:** Boundary and invalid entry matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic picker verified.

### PLAT-672 Mixed-locale content

- **Parent / sub-features:** PLAT-667.
- **What it does:** One vault, many locales of content.
- **Rules and edge cases:**
  1. Content locale is per item; UI locale is per user; they never force each other (new rule).
  2. Sorting mixed-locale lists follows the UI locale collation (aligns with PLAT-528) (new rule).
  3. Search across locales applies per-language normalization per item content (PLAT-631) (new rule).
  4. Direction marks in mixed lists follow each item's content direction (aligns with PLAT-526) (new rule).
- **Data:** Item locale detection.
- **API and events:** None.
- **UI:** Lists.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-526, PLAT-528, PLAT-631.
- **Acceptance:**
  - [ ] Mixed lists read correctly per item.
- **Test plan:** Mixed-locale list corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic-Latin mixes verified.

### PLAT-673 Time input edge cases

- **Parent / sub-features:** PLAT-671.
- **What it does:** Typing times by hand.
- **Rules and edge cases:**
  1. Time input parses liberally (2pm, 14:00, 2:00 PM) per locale (new rule).
  2. Ambiguous entries (03:04 as March 4 or 3 April) follow the locale's date order (new rule).
  3. 24-hour versus 12-hour entry follows the locale with override possible (new rule).
  4. Parsed results preview before commit (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Time inputs.
- **Repo placement:** Shared view layer (`unknown`).
- **Dependencies:** PLAT-671.
- **Acceptance:**
  - [ ] Liberal parsing always previews.
- **Test plan:** Input parsing corpus per locale.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic input formats verified.
