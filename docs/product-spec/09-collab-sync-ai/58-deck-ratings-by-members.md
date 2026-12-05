# 09.58 Ratings of a shared deck by members

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members can say whether a shared deck helped. These entries state the rating, its privacy and its limits.

### COL-610 One rating per member

- **Parent / sub-features:** parent COL-163, children COL-610.1 to COL-610.2
- **What it does:** A member rates a shared deck from 1 to 5 stars.
- **Rules and edge cases:**
  1. A member has at most one rating per deck and can change it.
  2. Only members with read access can rate; guests cannot.
  3. The deck owner cannot rate their own deck.
  4. A rating never changes study state.
  5. Removing a rating deletes the row.
  6. A test asserts the one-rating rule and the owner exclusion.
- **Data:** rating rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/decks/:id/rating`; event `deck.rated`.
- **UI:** a star control on the deck header.
- **Repo placement:** `packages/core/src/decks/rating.ts` (new).
- **Dependencies:** COL-163
- **Acceptance:**
  - [ ] S
  - [ ] t
  - [ ] a
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] r
  - [ ] a
  - [ ] n
  - [ ] g
  - [ ] e
  - [ ]
  - [ ] 1
  - [ ]
  - [ ] t
  - [ ] o
  - [ ]
  - [ ] 5
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] p
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] m
  - [ ] e
  - [ ] m
  - [ ] b
  - [ ] e
  - [ ] r
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] w
  - [ ] n
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] n
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ]
  - [ ] r
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] m
  - [ ] o
  - [ ] v
  - [ ] a
  - [ ] l
  - [ ]
  - [ ] w
  - [ ] o
  - [ ] r
  - [ ] k
  - [ ] s
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 1 to 5 scale is our proposal.
- **Baseline:** [ ] No deck rating exists.
- **Arabic and RTL:** Stars fill from the start side.

### COL-611 Who sees ratings

- **Parent / sub-features:** parent COL-610, children COL-611.1 to COL-611.2
- **What it does:** States visibility of ratings.
- **Rules and edge cases:**
  1. Members see the average and the count, never who gave what.
  2. An average shows only when at least 5 ratings exist (proposal).
  3. Owners see the same view, with no names.
  4. A rating from a member who left stays in the count.
  5. The average is rounded to one decimal.
  6. A test asserts the 5-rating floor.
- **Data:** none.
- **API and events:** read paths only.
- **UI:** an average and count under the stars.
- **Repo placement:** `packages/core/src/decks/rating-view.ts` (new).
- **Dependencies:** COL-610
- **Acceptance:**
  - [ ] N
  - [ ] a
  - [ ] m
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] h
  - [ ] i
  - [ ] d
  - [ ] d
  - [ ] e
  - [ ] n
  - [ ] ;
  - [ ]
  - [ ] f
  - [ ] l
  - [ ] o
  - [ ] o
  - [ ] r
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] 5
  - [ ] ;
  - [ ]
  - [ ] l
  - [ ] e
  - [ ] a
  - [ ] v
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] t
  - [ ] a
  - [ ] y
  - [ ]
  - [ ] c
  - [ ] o
  - [ ] u
  - [ ] n
  - [ ] t
  - [ ] e
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] d
  - [ ] e
  - [ ] c
  - [ ] i
  - [ ] m
  - [ ] a
  - [ ] l
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No rating view exists.
- **Arabic and RTL:** The average uses Western digits.

### COL-612 Ratings and copies

- **Parent / sub-features:** parent COL-610, children COL-612.1 to COL-612.2
- **What it does:** States what a copied or exported deck carries.
- **Rules and edge cases:**
  1. A copy starts with no ratings.
  2. An export omits ratings.
  3. A workspace bundle includes the average and count only (COL-441).
  4. An import never creates ratings.
  5. A deck moved between workspaces resets ratings (HIS-311).
  6. A test asserts the copy and move resets.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/decks/rating-portability.ts` (new).
- **Dependencies:** COL-610, COL-441, HIS-311
- **Acceptance:**
  - [ ] C
  - [ ] o
  - [ ] p
  - [ ] i
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] a
  - [ ] n
  - [ ] d
  - [ ]
  - [ ] m
  - [ ] o
  - [ ] v
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] s
  - [ ] e
  - [ ] t
  - [ ] ;
  - [ ]
  - [ ] b
  - [ ] u
  - [ ] n
  - [ ] d
  - [ ] l
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] r
  - [ ] r
  - [ ] y
  - [ ]
  - [ ] t
  - [ ] o
  - [ ] t
  - [ ] a
  - [ ] l
  - [ ] s
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] No ratings exist to travel.
- **Arabic and RTL:** None.

### COL-613 Rating after big changes

- **Parent / sub-features:** parent COL-610, children COL-613.1 to COL-613.2
- **What it does:** States how stale ratings are handled.
- **Rules and edge cases:**
  1. When more than half of the cards change, ratings are marked as on an older version.
  2. The count shows how many ratings predate the change.
  3. Members can re-rate at any time.
  4. The mark clears for a rating when its member re-rates.
  5. The average still uses all ratings.
  6. A test asserts the half-card threshold (proposal).
- **Data:** an `as_of_edit` field on rating rows.
- **API and events:** none.
- **UI:** an older-version note.
- **Repo placement:** `packages/core/src/decks/rating-stale.ts` (new).
- **Dependencies:** COL-610, HIS-500
- **Acceptance:**
  - [ ] T
  - [ ] h
  - [ ] r
  - [ ] e
  - [ ] s
  - [ ] h
  - [ ] o
  - [ ] l
  - [ ] d
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] h
  - [ ] a
  - [ ] l
  - [ ] f
  - [ ] ;
  - [ ]
  - [ ] m
  - [ ] a
  - [ ] r
  - [ ] k
  - [ ] s
  - [ ]
  - [ ] c
  - [ ] l
  - [ ] e
  - [ ] a
  - [ ] r
  - [ ]
  - [ ] o
  - [ ] n
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] -
  - [ ] r
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the threshold is our proposal.
- **Baseline:** [ ] No stale marking exists.
- **Arabic and RTL:** The note is Arabic-ready.

### COL-614 Rating prompts

- **Parent / sub-features:** parent COL-610, children COL-614.1 to COL-614.2
- **What it does:** States when members are asked to rate.
- **Rules and edge cases:**
  1. A prompt appears once after a member finishes a session on the deck.
  2. It never appears twice for the same deck within 30 days (proposal).
  3. Dismissing it stops prompts for that deck.
  4. No prompt appears in an exam or timed mode.
  5. Prompts are off by workspace setting.
  6. A test asserts the single prompt and the dismiss rule.
- **Data:** a prompt state per member and deck.
- **API and events:** none.
- **UI:** a dismissible prompt after a session.
- **Repo placement:** `packages/core/src/decks/rating-prompt.ts` (new).
- **Dependencies:** COL-610, HIS-470
- **Acceptance:**
  - [ ] O
  - [ ] n
  - [ ] e
  - [ ]
  - [ ] p
  - [ ] r
  - [ ] o
  - [ ] m
  - [ ] p
  - [ ] t
  - [ ] ;
  - [ ]
  - [ ] d
  - [ ] i
  - [ ] s
  - [ ] m
  - [ ] i
  - [ ] s
  - [ ] s
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] p
  - [ ] e
  - [ ] r
  - [ ] m
  - [ ] a
  - [ ] n
  - [ ] e
  - [ ] n
  - [ ] t
  - [ ]
  - [ ] f
  - [ ] o
  - [ ] r
  - [ ]
  - [ ] t
  - [ ] h
  - [ ] e
  - [ ]
  - [ ] d
  - [ ] e
  - [ ] c
  - [ ] k
  - [ ] ;
  - [ ]
  - [ ] t
  - [ ] i
  - [ ] m
  - [ ] e
  - [ ] d
  - [ ]
  - [ ] m
  - [ ] o
  - [ ] d
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] k
  - [ ] i
  - [ ] p
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 30-day gap is our proposal.
- **Baseline:** [ ] No prompt exists.
- **Arabic and RTL:** The prompt is Arabic-ready.

### COL-615 Rating abuse limits

- **Parent / sub-features:** parent COL-610, children COL-615.1 to COL-615.2
- **What it does:** States limits on rating changes.
- **Rules and edge cases:**
  1. A member can change a rating at most 3 times per day (proposal).
  2. Ratings from accounts newer than 24 hours do not count in the average (proposal).
  3. Owners can hide the rating display for a deck.
  4. Hiding does not delete ratings.
  5. Hide actions appear in the settings record (HIS-220).
  6. A test asserts the change limit and the hide action.
- **Data:** a hide flag on decks.
- **API and events:** none.
- **UI:** a hide toggle for owners.
- **Repo placement:** `packages/core/src/decks/rating-limits.ts` (new).
- **Dependencies:** COL-610, HIS-220
- **Acceptance:**
  - [ ] L
  - [ ] i
  - [ ] m
  - [ ] i
  - [ ] t
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] 3
  - [ ] ;
  - [ ]
  - [ ] n
  - [ ] e
  - [ ] w
  - [ ]
  - [ ] a
  - [ ] c
  - [ ] c
  - [ ] o
  - [ ] u
  - [ ] n
  - [ ] t
  - [ ] s
  - [ ]
  - [ ] e
  - [ ] x
  - [ ] c
  - [ ] l
  - [ ] u
  - [ ] d
  - [ ] e
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] h
  - [ ] i
  - [ ] d
  - [ ] e
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] v
  - [ ] e
  - [ ] r
  - [ ] s
  - [ ] i
  - [ ] b
  - [ ] l
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; the limits are our proposals.
- **Baseline:** [ ] No limits exist.
- **Arabic and RTL:** None.
