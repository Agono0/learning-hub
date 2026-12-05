# 14.35 A time-slot field

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a field that offers stated slots and takes one pick per respondent, with a capacity per slot: sign-up sheets, office hours, interview scheduling. Field types are `02-form-builder-and-fields.md` (FFM-001's family); validation is FFM-003; submissions are `03-form-publishing-and-responses.md` (FRS-001's family); editing a submission is FRS-009's family.

Read in the tree before writing:

- A field is part of the form definition; the slot list and capacities ride the field's config in the form document, and each slot's taken count derives from submissions, so no separate booking table exists (`new` config only, migration number placeholder).
- FFM-003 owns validation; a full slot refusing a pick is a validation outcome with a stated message, not an error.
- FRS-009's edit window exists; a respondent moving their pick to another slot inside the window follows this file's capacity rules.

### TSL-001 The owner defines slots with dates, times and capacities

- **Parent / sub-features:** root of 14.35. Children TSL-002 (picking and capacity), TSL-003 (what changes when plans change).
- **What it does:** A time-slot field lists the slots the owner defines, each with a start, an optional end, a capacity and an optional label; respondents pick one.
- **Rules and edge cases:**
  - 1. A slot is start time, optional end, capacity and optional label; capacity of zero is refused in the builder, and an unlimited slot is an explicit choice, never a blank.
  - 2. Times are stored with the form's stated timezone, and the respondent sees slots in their own locale with the timezone named, because "14:00" without a timezone is a missed appointment.
  - 3. Slots can be reordered and edited in the builder; a slot with responses can have its capacity raised but not its time changed, per TSL-003.
  - 4. The field can require a pick like any required field (FFM-003), and the respondent sees remaining places per slot when the owner turns that display on.
  - 5. A slot in the past is shown as closed and cannot be picked, evaluated at render time, so an old sign-up sheet never accepts new names for yesterday.
  - 6. A test builds a field and asserts the config refuses zero capacity and stores the timezone.
  - 7. A test renders across timezones and asserts the named timezone and the localized times.
  - 8. A test renders a past slot and asserts it is closed.
- **Data:** the field config in the form document (`new` config), migration number placeholder.
- **API and events:** part of the builder save route. No new events.
- **UI:** the slot editor in the builder and the slot picker on the form.
- **Repo placement:** core `packages/core/src/forms/time-slot.ts` (`new`), builder and public form (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-003.
- **Acceptance:**
  - [ ] Slot shape is start, optional end, capacity, optional label.
  - [ ] Timezone stored and named to respondents.
  - [ ] Unlimited is explicit.
  - [ ] Remaining-places display is a setting.
  - [ ] Past slots are closed at render.
- **Test plan:** a config test; a timezone test; a past-slot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no time-slot field exists.
- **Arabic and RTL:** Times and dates use the locale's formats; the picker mirrors.

### TSL-002 A pick is validated against capacity at submit, and races end honestly

- **Parent / sub-features:** TSL-001. Children TSL-002.1 (the pick), TSL-002.2 (the race).
- **What it does:** A submission's pick counts against the slot's capacity; two respondents taking the last place at the same moment produce one success and one stated refusal with the remaining choices intact.
- **Rules and edge cases:**
  - 1. Capacity is checked against submitted rows at submit time, inside the submission write, so the count can never be overtaken by a race.
  - 2. A refused pick re-renders the field with the full slot marked, the respondent's other answers intact, and a stated message, because losing the last seat must never cost the rest of the form.
  - 3. Taken counts derive from submissions, so a deleted or withdrawn response (RDR's file, FRS rules) frees its place immediately, with no separate counter to drift.
  - 4. The respondent's receipt (RCP-002's family) names the picked slot in their timezone, because "you are booked" without "when" is no receipt at all.
  - 5. An edited submission (FRS-009's family) that changes the pick frees the old place and takes the new one inside the same validation, and a full target slot refuses the edit like a new pick.
  - 6. A test races two submits on a capacity-one slot and asserts exactly one succeeds.
  - 7. A test deletes a response and asserts the place reopens.
  - 8. A test edits a pick into a full slot and asserts the refusal and the kept original.
- **Data:** submissions rows carry the picked slot id in the field's answer (existing shape).
- **API and events:** part of the submit route. Events `form.slot.filled` when a slot reaches capacity.
- **UI:** the full-slot mark and the refusal message.
- **Repo placement:** core `packages/core/src/forms/time-slot.ts` (`new`), submit path (`new`), tests (`new`).
- **Dependencies:** TSL-001, FFM-003, FRS-009, RCP-002.
- **Acceptance:**
  - [ ] Capacity is enforced inside the write.
  - [ ] Refusal keeps the rest of the form and says why.
  - [ ] Counts derive from submissions; deletion frees a place.
  - [ ] The receipt names the slot with timezone.
  - [ ] Edits free and take atomically.
- **Test plan:** a race test; a free-on-delete test; an edit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no capacity logic exists.
- **Arabic and RTL:** The refusal and the receipt line are translated.

### TSL-003 When plans change, booked respondents are never silently moved

- **Parent / sub-features:** TSL-001. Children TSL-003.1 (editing slots with bookings), TSL-003.2 (the owner's view).
- **What it does:** A slot with bookings can be cancelled or have its capacity changed under stated rules; changing a slot's time is not an edit but a cancel plus a new slot, and cancelled respondents are visible to the owner with their contact answers.
- **Rules and edge cases:**
  - 1. A slot's time cannot be edited once it has a booking, because moving people in the data while they plan their day in the world is the failure this rule exists to prevent; the builder offers cancel-and-recreate instead.
  - 2. Capacity can be raised freely; lowering it below the taken count is refused with the taken count named, because overbooking by edit is still overbooking.
  - 3. Cancelling a slot with bookings asks once, names the count of affected respondents, and marks their picks as cancelled on their rows; the responses stay in the inbox with the mark, because the owner owes those people a message and needs their answers to send it.
  - 4. The owner sees per-slot rosters: who picked what, from the inbox filtered by slot, so a change or a cancellation starts from a list, not a memory.
  - 5. Cancelled picks cannot be re-picked by the respondent because the slot is gone; their receipt's slot line is honest on their own copy, and the owner's row carries the cancellation mark.
  - 6. A test lowers capacity below taken and asserts the refusal with the count.
  - 7. A test cancels a booked slot and asserts the marks and the kept rows.
  - 8. A test reads the roster filter and asserts it lists the right respondents.
- **Data:** the field config and the cancellation mark on answer values (`new` mark), migration number placeholder.
- **API and events:** part of the builder save route. Events `form.slot.cancelled` with the affected count.
- **UI:** the builder's slot edit rules and the inbox roster filter.
- **Repo placement:** core `packages/core/src/forms/time-slot.ts` (`new`), inbox (`new`), tests (`new`).
- **Dependencies:** TSL-001, TSL-002, FRS-002.
- **Acceptance:**
  - [ ] Booked slot times are immutable; cancel-and-recreate is offered.
  - [ ] Capacity floors at the taken count, named.
  - [ ] Cancellation marks rows and keeps them.
  - [ ] The owner gets a per-slot roster.
- **Test plan:** a floor test; a cancel test; a roster test.
- **Sources:** our design.
- **Baseline:** `[ ]` no slot lifecycle exists.
- **Arabic and RTL:** The builder texts and the cancellation mark are translated.
