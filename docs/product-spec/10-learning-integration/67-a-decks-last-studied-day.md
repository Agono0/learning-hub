# 10.67 A deck's last-studied day

Header: repo read at branch head `420ecfe8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns one quiet fact on the deck row: when this deck was last studied. The deck list is `06-decks-hierarchy-and-settings.md` (DKC-001's family); the review log is `20-review-log-sync.md`; readiness and stats are `12-readiness-forecast-and-stats.md`.

Read in the tree before writing:

- The fact derives from the review log: a deck's last-studied day is the latest log row touching one of its cards. It is computed, never stored by hand, per the same derivation discipline as IDO-001's payment state.
- DKC-001's deck row carries counts and badges; this file adds the last-studied line under the same small-and-honest rules as DLS-001's preserved badges.
- The day boundary is 27's file (TZP-001's family): "last studied" is a day, not a timestamp, and the day is the learner's own.

### LSD-001 Each deck row shows the day it was last studied, computed from the log, in the learner's words

- **Parent / sub-features:** root of 10.67. Children LSD-002 (the neglected-deck finding), LSD-003 (the honesty rules).
- **What it does:** The deck list's rows show the deck's last-studied day in relative words ("today," "3 days ago," "never"), computed from the review log at display time.
- **Rules and edge cases:**
  - 1. The value derives from the review log at display time, never stored, because a stored "last studied" is a fact waiting to go stale, and the log already knows the truth (20's file).
  - 2. The display is a day in relative words, in the learner's own day boundary (27's file), never a timestamp, because "Tuesday" is the fact the learner wants and "2026-11-29T14:03:12" is the fact they do not.
  - 3. A deck never studied shows "never," plainly, because a new deck and a forgotten deck both deserve the truth, and the word for both at that moment is the same.
  - 4. A deck whose cards were studied only through a search session (RQS-001's family) or a multi-deck session (MDS-001's family) still shows the day, because the log rows carry the card's deck no matter which door the session used (RQS-003's provenance rule).
  - 5. Practice-mode sessions (PRC-001's family) never move the value, because practice leaves no log rows by contract, and a "last studied" that counted pretend reps would be a lie in the learner's own words.
  - 6. A test studies and asserts the row shows the day in relative words.
  - 7. A test asserts search and multi-deck sessions move the value and practice does not.
  - 8. A test asserts "never" on an unstudied deck.
- **Data:** no new columns; computed from the review log.
- **API and events:** the deck-list read path computes it. No new events.
- **UI:** the last-studied line on the deck row.
- **Repo placement:** core `packages/core/src/decks/last-studied.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-001, TZP-001, RQS-003, PRC-001.
- **Acceptance:**
  - [ ] Computed from the log, never stored.
  - [ ] Relative days, never timestamps.
  - [ ] "Never" for unstudied decks.
  - [ ] Practice never moves it.
- **Test plan:** a derivation test; a provenance test; a never test.
- **Sources:** our design.
- **Baseline:** `[ ]` no last-studied display exists.
- **Arabic and RTL:** The relative words are translated with the locale's day grammar.

### LSD-002 The library screen can sort or filter by last-studied, surfacing the neglected, without scolding

- **Parent / sub-features:** LSD-001. Children LSD-002.1 (the ordering), LSD-002.2 (the no-scolding rule).
- **What it does:** The deck list can order decks by last-studied (oldest first), and the deck list's filter (DLS-001's family) pairs with it; the presentation stays factual.
- **Rules and edge cases:**
  - 1. The ordering is a view option on the deck list: last-studied oldest first, with the tree order (DKC-001's family) remaining the default, because the tree is the deck's home and the ordering is a lens.
  - 2. Under the ordering, decks are grouped by their parent only in the tree view; the last-studied view is a flat list with full names, per DLS-001's full-name rule, because " neglected" is a property of the deck, and the flat list says it cleanest.
  - 3. The view never scolds: no red badges, no "you have been neglecting" copy, per SUM-001's record-not-a-coach discipline, because the fact is the learner's and the judgment is theirs too.
  - 4. Paused decks (35's file) and exam-frozen new cards (XPD-002's family) show their state beside the day, because "not studied in 9 days" next to a paused deck without its marker is an accusation with the context removed.
  - 5. A test orders by last-studied and asserts the flat list and the tree default.
  - 6. A test asserts no scolding copy exists and paused decks carry their marker.
- **Data:** none.
- **API and events:** none.
- **UI:** the ordering option and the flat list.
- **Repo placement:** `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** LSD-001, DLS-001, DKC-001.
- **Acceptance:**
  - [ ] An ordering option; the tree stays default.
  - [ ] A flat list with full names.
  - [ ] No scolding anywhere.
  - [ ] Paused states are shown beside the day.
- **Test plan:** an ordering test; a tone test.
- **Sources:** our design.
- **Baseline:** `[ ]` no last-studied ordering exists.
- **Arabic and RTL:** The view labels are translated.

### LSD-003 The value is a reading aid only: it never feeds scheduling, stats or any automation

- **Parent / sub-features:** LSD-001. Children LSD-003.1 (the read-only rule), LSD-003.2 (the sync rule).
- **What it does:** The last-studied value is display-only: the scheduler never reads it, stats keep their own computations, and no automation acts on it.
- **Rules and edge cases:**
  - 1. The scheduler (SCH-001's family) never sees this value, because it is a formatting of the log, and the scheduler reads the log itself; a derived display feeding back into the derivation is a feedback loop wearing a feature.
  - 2. Stats and forecasts (12's file) compute from the log directly and never from this display value, per RQS-003's rule that provenance labels never change the math.
  - 3. The automation engine (AUE-001's family) gets no "deck not studied in N days" trigger from this file: if that trigger is ever added it is the engine's own stated event reading the log, marked `[ ]` here, because a display value promoted to an event source hides where the fact lives.
  - 4. The value syncs as nothing: it is recomputed on every device from the synced log (20's file), per the same rule as PRC-003's local counts in reverse - what the log carries, every device knows.
  - 5. A test asserts the scheduler's inputs contain no last-studied value.
  - 6. A test on two devices asserts both compute the same day from the synced log.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core `packages/core/src/decks/last-studied.ts` (`new`), tests (`new`).
- **Dependencies:** LSD-001, SCH-001, AUE-001.
- **Acceptance:**
  - [ ] Display-only, by construction.
  - [ ] No automation trigger from this file.
  - [ ] Every device recomputes from the log.
- **Test plan:** an input test; a two-device test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such boundary exists.
- **Arabic and RTL:** No new strings.
