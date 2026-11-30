# 10.103 Crossing time zones

Header: repo read at branch head `37f856ab` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the learner who travels: what a time-zone change does to the day key, due counts and streaks. The day key and boundary are SCH-005's family; due comparison is `04-review-session-and-card-state.md` rule 2; streaks are `34-streaks-and-consistency.md`'s family.

Read in the tree before writing:

- `packages/db/src/schema.ts` (line 163 revlog) - no zone is stored on a review; the learner's current zone defines the day key.

### TZX-001 The day key follows the learner's current zone, and a zone change is absorbed without breaking a streak

- **Parent / sub-features:** SCH-005's family.
- **What it does:** Reviews are attributed to days by the learner's zone at the moment of review; when the zone changes, the new zone takes over from that instant, and the streak rule reads across the seam without double-counting or dropping a day.
- **Rules and edge cases:**
  - 1. A review joins the day its local wall clock says, in the zone the learner is in when they review, because the streak is a promise about days as the learner lives them, not as a server meridian sees them.
  - 2. A zone change can make one calendar date hold two day keys' worth of reviews (flying west) or skip one entirely (flying east); neither is an error, and the stats show the reviews as they happened, because correcting the record to a fictional uniform calendar would falsify it.
  - 3. The streak is computed on day keys in the learner's zone sequence, so a skipped date on an eastward flight does not break a streak when the learner reviewed on consecutive days as they experienced them; the rule is "a review on every lived day," stated in the streak entry by reference.
  - 4. Due comparison (04 rule 2) uses the current zone from the moment it changes, so a card due "tomorrow" before the flight may be due now after it; the queue explains nothing special, because due is due and the learner asked for a queue, not an apology.
  - 5. Scheduled future dates (an exam date, a planned session) keep their stated wall time and are re-read in the new zone, because a 9 AM exam the learner flies toward is still a 9 AM exam.
  - 6. A revlog entry records the zone offset active at review time, so a later audit of "which day was this review on" can be answered as recorded, not reconstructed.
  - 7. A test covers an eastward skip, a westward double day and the streak across both.
- **Data:** `revlog` gains `zoneOffsetMinutes` in a new migration `0107_revlog_zone`; user settings already carry the zone (CAL-004's family).
- **API and events:** none; the review write path records the offset.
- **UI:** none new; the streak and queue simply stay right.
- **Repo placement:** the review write path (`packages/core/src/`, `edit`), the day-key computation with CAL-004's family, the migration with the others.
- **Dependencies:** SCH-005's family; 04 rule 2; 34's family; CAL-004.
- **Acceptance:**
  - [ ] A streak survives both flight directions when the learner reviewed every lived day; the revlog carries the offset.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** [ ] revlog has no zone field; the day key uses the current zone only.
- **Arabic and RTL:** no new surface.

### TZX-002 The learner's zone setting is explicit, with an automatic follow offered and never silent

- **Parent / sub-features:** TZX-001.
- **What it does:** The learner's zone is a setting; the app may offer to follow the device's zone, but a change is announced - "your zone changed to X; days now turn at midnight there" - and never applied silently.
- **Rules and edge cases:**
  - 1. Silent zone changes are refused because a streak is a promise: the learner must know when the ground under it moved, matching TWN-001's announce-before-enforce discipline.
  - 2. The follow-the-device option is opt-in per learner; with it off, the zone stays where the learner set it, however far they fly, because some learners keep home time on purpose.
  - 3. The offer appears once per change, dismissible, and never as a modal mid-review.
  - 4. A test covers the announce and the opt-in persistence.
- **Data:** the setting on the learner's profile (CAL-004's family).
- **API and events:** none.
- **UI:** the settings row and the one-line change notice.
- **Repo placement:** with the settings screen (`apps/web`, `edit`).
- **Dependencies:** TZX-001; CAL-004's family; TWN-001's pattern.
- **Acceptance:**
  - [ ] No zone change is silent; follow-device is opt-in.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] no zone-change notice exists.
- **Arabic and RTL:** the notice localizes and mirrors.
