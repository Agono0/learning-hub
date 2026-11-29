# 08.52 Ambient focus: digits, times and durations on screen

Repo checked at commit 321ebd0a. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, the timer code and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise. Arabic layout and mirroring are AMB-304 and the app's own rules; this covers numerals and time formats.

### AMB-5000 Which digits a timer uses

- **Parent / sub-features:** child of AMB-3000, children AMB-5000.1 (choice), AMB-5000.2 (default), AMB-5000.3 (limits)
- **What it does:** Lets a user choose Arabic-Indic or Western digits for times and counts, since a timer is read at a glance and the wrong digits slow that down.
- **Rules and edge cases:**
  - 1. The choice is a setting with two values: the device's default, and the other set. The default follows the device's locale.
  - 2. The choice applies to the timer, durations, counts and dates on the focus screens, and to nothing outside them.
  - 3. Changing it takes effect immediately without restarting a session.
  - 4. The choice is per device and is not synced.
  - 5. A session in progress keeps its display consistent, so the digits do not change mid countdown unless the user changes the setting.
  - 6. A number is never rendered with mixed digit sets in one figure.
  - 7. A test asserts a countdown renders entirely in one digit set.
- **Data:** digit set setting.
- **API and events:** none.
- **UI:** a digits setting in the focus settings.
- **Repo placement:** focus session, settings, strings.
- **Dependencies:** AMB-3000.
- **Acceptance:**
  - [ ] Two values, default follows locale.
  - [ ] Applies to focus screens only.
  - [ ] Immediate effect.
  - [ ] Never mixed in one figure.
- **Test plan:** unit (render per setting), visual check in both sets.
- **Sources:** our design.
- **Baseline:** `[ ]` no digit set choice.
- **Arabic and RTL:** This entry is the Arabic digit rule; both sets render in the page's direction.

### AMB-5001 How a duration is written

- **Parent / sub-features:** child of AMB-5000, children AMB-5001.1 (format), AMB-5001.2 (length), AMB-5001.3 (limits)
- **What it does:** Writes durations the same way everywhere, so a session length is not one thing on the timer and another in history.
- **Rules and edge cases:**
  - 1. Under an hour a duration is written in minutes and seconds, and at or over an hour in hours and minutes.
  - 2. The timer itself always shows minutes and seconds, including over an hour, because a countdown needs the seconds.
  - 3. History and totals use the hours and minutes form, so a 90 minute session reads as one hour thirty minutes.
  - 4. Units are spelled out in the reader's language and abbreviated only where space forces it, with the abbreviation defined once in the same screen.
  - 5. A duration never uses a decimal, and never rounds a session to the nearest five minutes.
  - 6. Seconds are dropped from totals but never from a session record (AMB-4000).
  - 7. A test asserts the same session length renders consistently across timer, record and total.
- **Data:** formatting rules.
- **API and events:** none.
- **UI:** durations across screens.
- **Repo placement:** focus session, strings.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Minutes and seconds under an hour, hours and minutes above.
  - [ ] Timer always shows seconds.
  - [ ] Units in the reader's language.
  - [ ] No decimals or rounding.
- **Test plan:** unit (format table), visual check of a 90 minute session.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared duration format.
- **Arabic and RTL:** Units are written per language; the figure stays left to right inside the sentence.

### AMB-5002 Times of day and the reader's clock

- **Parent / sub-features:** child of AMB-5000, children AMB-5002.1 (clock), AMB-5002.2 (zones), AMB-5002.3 (limits)
- **What it does:** Shows start and end times in the reader's own clock and format, since a session record is read later and possibly elsewhere.
- **Rules and edge cases:**
  - 1. Times use the device's 12 or 24 hour setting, and the reader's language for any day period word.
  - 2. A record stores the time zone it was recorded in, and history shows times in the device's current zone with the zone named when it differs.
  - 3. A day boundary in history uses the device's current zone, not the zone at recording, and the change is stated once when it shifts a session to another day.
  - 4. Dates use the reader's locale order, with no numeric-only date where the order could be misread.
  - 5. A time is never shown without its zone when the zone differs from the device's.
  - 6. No copy claims times are stored in a fixed zone.
  - 7. A test asserts a session recorded in another zone shows with the zone named.
- **Data:** recorded zone per session.
- **API and events:** none.
- **UI:** times in history and records.
- **Repo placement:** focus records, strings.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Device clock format.
  - [ ] Zone stored and named when different.
  - [ ] Day boundary uses the current zone, stated once.
  - [ ] No ambiguous numeric dates.
- **Test plan:** unit (zone change fixture), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no zone handling.
- **Arabic and RTL:** Day period words are written per language; times stay left to right.

### AMB-5003 Numbers in Arabic sentences

- **Parent / sub-features:** child of AMB-5000, children AMB-5003.1 (agreement), AMB-5003.2 (order), AMB-5003.3 (limits)
- **What it does:** Keeps a number and its noun agreeing in Arabic, since Arabic changes the noun form with the count.
- **Rules and edge cases:**
  - 1. Counts use the language's own plural rules, including the dual and the plural forms for three to ten (MKT-3702 rule 4 is the marketplace equivalent).
  - 2. A string is never built by joining a number and a translated noun fragment, so the noun form is chosen with the number known.
  - 3. Ranges and fractions use the forms the language expects, and no copy writes a range with a dash that could read as a minus.
  - 4. A count of one is written as a word where the language prefers it, and as a digit where a figure is being scanned.
  - 5. Percentages are written with the language's own percent sign placement.
  - 6. A test asserts each plural form used in the app is reachable from a count.
  - 7. A test asserts no focus string is composed from two translated parts.
- **Data:** string catalogue.
- **API and events:** none.
- **UI:** all focus copy with numbers.
- **Repo placement:** strings.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Arabic plural rules used.
  - [ ] No concatenated fragments.
  - [ ] Ranges written without ambiguity.
  - [ ] Percent sign placed per language.
- **Test plan:** unit (plural coverage, concatenation check), review with an Arabic reader.
- **Sources:** our design.
- **Baseline:** `[ ]` partial plural handling.
- **Arabic and RTL:** This entry is the Arabic rule set; copy is written, not translated word for word.

### AMB-5004 What the display does not promise

- **Parent / sub-features:** child of AMB-5000, children AMB-5004.1 (accuracy), AMB-5004.2 (wording), AMB-5004.3 (limits)
- **What it does:** Keeps the timer's display from claiming precision it does not have, since a countdown is not a stopwatch.
- **Rules and edge cases:**
  - 1. No copy says the timer is exact, precise or millisecond accurate.
  - 2. The timer updates at most once per second, and the app states that the display is a rounded second count.
  - 3. A session record's focused time may differ from the timer's last shown value by under a second, and the help says so once.
  - 4. No copy promises that a paused timer keeps time while the app is closed (AMB-4700 rule 5).
  - 5. No copy claims the digits are the same size on every device.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no focus string claims precision.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the focus help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] No precision claim.
  - [ ] One second rounding stated.
  - [ ] No closed app promise.
  - [ ] No cross device size claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
