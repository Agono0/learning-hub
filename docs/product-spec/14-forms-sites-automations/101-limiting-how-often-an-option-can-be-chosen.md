# 14.101 Limiting how often an option can be chosen

Header: repo read at branch head `29e5e2ad` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a capacity on an ordinary choice option: "five people can pick Tuesday's shift, then it is full". The time-slot field is the specialized version (`35-a-time-slot-field.md`, TSL family); this file is the general one for choice questions. One response per respondent is `77-limiting-one-response-per-respondent.md`, a different limit.

Read in the tree before writing:

- `02-form-builder-and-fields.md` (FFM-002's family) for the choice field model

### OPL-001 An option can carry a capacity, and a full option shows as full instead of failing at submit

- **Parent / sub-features:** FFM-002. Children OPL-001.1 (setting), OPL-001.2 (filling).
- **What it does:** Each choice option can have a stated capacity; when an option fills, respondents see it as full and cannot pick it, so nobody writes a whole form and then hits a wall.
- **Rules and edge cases:**
  - 1. Capacity is per option and optional; an option without one is unlimited, and the builder shows the count taken next to each capped option.
  - 2. A full option renders disabled with a "full" mark in the respondent's language, never hidden, because a vanished option looks like a broken form and invites mail.
  - 3. The capacity check runs at pick time and again in the same transaction as the submit, because two respondents can fill the last seat together and only one may win.
  - 4. The loser of the race gets the form back with the option marked full and their other answers intact, per the validation discipline (FFM-003), never a lost form.
  - 5. An in-flight saved response (21's family) holding a now-full option is told at resume, with the option marked, because silence until submit wastes their finish.
  - 6. Raising a capacity later takes effect at once; lowering it below the taken count is refused with the count named, because un-selling seats is a per-case human act through corrections (16's family), not a settings change.
  - 7. The owner sees the taken counts in the builder and in the response summary, and the summary's option bars show capacity where one is set.
  - 8. A respondent's own correction within the edit window (FRS-009's family) that moves off a capped option frees the seat at once; moving onto one follows rule 3.
  - 9. A test response (TSB-001) never consumes capacity, because a rehearsal must not sell a seat.
  - 10. Capacity works with shuffled choices (SLL family) and with the other-option free text (53's family has no capacity; a cap there is meaningless since each entry is unique).
- **Data:** the capacity rides the option's config in the form document; the taken count derives from submissions, matching TSL's no-separate-booking-table stance (`new` config only, no migration).
- **API and events:** none new; the submit transaction gains the capacity check.
- **UI:** the capacity field per option in the builder; the full mark respondent-side; the taken counts in the summary.
- **Repo placement:** the check in the submit path (`packages/core` forms lane, `new` guard); the builder field in the choice editor.
- **Dependencies:** FFM-002, FFM-003; FRS-009's edit window; TSB-001; the families of 21, 53 and 71.
- **Acceptance:**
  - [ ] Full options show as full before submit, and the submit race has one winner.
  - [ ] Lowering below taken is refused with the count.
  - [ ] Test responses never consume capacity.
- **Test plan:** a race test with two submits on the last seat; a resume-with-full-option test; a capacity-lowering refusal test.
- **Sources:** our design; TSL-002's capacity rules are the model, generalized.
- **Baseline:** [ ] verify the submit transaction's current shape before adding the check.
- **Arabic and RTL:** the full mark is a localized word, not a strikethrough alone, because a strike can read as an owner's deletion.

### OPL-002 The owner is told when a capped option fills

- **Parent / sub-features:** OPL-001.
- **What it does:** When a capped option takes its last seat, the owner gets one notice, folded into the response digest when one is set (FRS-003's family).
- **Rules and edge cases:**
  - 1. The notice fires once per option at the fill, never per respondent, because a popular option is not a hundred messages.
  - 2. The notice names the form, the option and the capacity, and links to the summary, so the owner can raise the cap or close the form from one place.
  - 3. When every capped option is full the form is not closed automatically; the owner decides, because a full sign-up sheet is a success state, not an end.
- **Data:** none new.
- **API and events:** the fill event on the forms event stream (`new` kind).
- **UI:** the notice in the owner's chosen channel.
- **Repo placement:** the event emission in the submit path (`new`).
- **Dependencies:** OPL-001; FRS-003's family.
- **Acceptance:**
  - [ ] One notice per option fill, folded into the digest when set.
  - [ ] A fully filled form stays open until the owner acts.
- **Test plan:** a once-only notice test; a digest-folding test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the notice is a full localized sentence with the option name in its own script.
