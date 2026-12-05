# 06.400 Page designer: the tuned for banner and an undo that undoes half

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The banner is `ProfileTunedBanner` in `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`, shown at the top of the home page `apps/web/app/page.tsx`. Its record is written by `applyPreset` in `apps/web/app/settings/page.tsx` (line 1226) and by `apps/web/src/components/OnboardingWizard.tsx`, and the knob logic is `applyProfile`, `describeChanges` and `knobsToRecord` in `packages/core/src/learner-profile`. Widget layout in general is DSG-100 and its neighbours.

### DSG-40000 A banner built from a note in one browser

- **Parent / sub-features:** child of DSG-100, children DSG-40000.1 (the record), DSG-40000.2 (the read), DSG-40000.3 (limits)
- **What it does:** Records that the banner reads a record from the browser's local storage, and sets what that means for a second device.
- **Rules and edge cases:**
  - 1. The banner reads `lh-profile-applied` after mount, so the first render matches the server and shows nothing, as the file comment says.
  - 2. A record that is missing a list of changes, a label or the two previous numbers counts as no record.
  - 3. The record lives in one browser, so a second device or a cleared browser never shows the banner, and the spec states this as a limit.
  - 4. The banner is a note about what just changed and is never the source of the profile, which is saved on the server.
  - 5. A failure to write the record, such as a full or blocked storage, shows no error, as the writer says the banner is cosmetic.
  - 6. The record is replaced by the next preset change, so only the latest change can be undone.
  - 7. A test stores a record with a missing field and finds no banner.
- **Data:** the local record with changes, label and previous values.
- **API and events:** none for the read.
- **UI:** the banner at the top of the home page; states: none, with changes, with no changes.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Dependencies:** DSG-100.
- **Acceptance:**
  - [ ] Read after mount.
  - [ ] Bad record is no record.
  - [ ] One browser stated.
  - [ ] Not the source of the profile.
  - [ ] Latest change only.
- **Test plan:** component test (a bad record, a good one), manual script (apply a preset, open the home page in a second browser).
- **Sources:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`, `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` `readAppliedRecord` returns null for a missing key, bad JSON or a record without `changes`, `archetypeLabel` or the two numbers in `previous`, and `applyPreset` writes the record in a try block that ignores failure; the banner text does not say it is local to this browser, at commit 37105ab.
- **Arabic and RTL:** The close button sits on the end side.

### DSG-40001 An undo that leaves the profile applied

- **Parent / sub-features:** child of DSG-40000, children DSG-40001.1 (the undo), DSG-40001.2 (the profile), DSG-40001.3 (limits)
- **What it does:** Records what Undo writes and what it leaves, and sets what the two states agree on afterward.
- **Rules and edge cases:**
  - 1. Undo sends `sessionMinutes` and `desiredRetention` to `PUT /api/settings` and nothing else.
  - 2. The preset's change had also saved `learnerProfile` with the label and the applied knobs, and Undo does not send that back.
  - 3. After Undo the settings page can still show the preset's archetype as the person's profile, with knobs the person has just taken back.
  - 4. Undo also sends the previous `learnerProfile` as it was, or clears it when there was none.
  - 5. The previous profile is kept in the record, next to the two numbers, for this purpose.
  - 6. A failure shows the toast "Undo failed" with the message and keeps the banner, as the code does.
  - 7. A test applies a preset, undoes it, and finds the profile as it was before.
- **Data:** the previous profile in the record.
- **API and events:** `PUT /api/settings`.
- **UI:** the Undo button; states: idle, loading, failed.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx` and `apps/web/app/settings/page.tsx`.
- **Dependencies:** DSG-40000.
- **Acceptance:**
  - [ ] Two knobs restored.
  - [ ] Profile restored.
  - [ ] Previous profile kept in the record.
  - [ ] Failure keeps the banner.
  - [ ] Test finds the same profile.
- **Test plan:** component test (apply, undo, read settings), route test (the put with a null profile).
- **Sources:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`, `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` `undoMutation` puts only `sessionMinutes` and `desiredRetention`, clears the record and invalidates the settings query on success, and `applyPreset` puts `learnerProfile: applied` with the two knobs; `[ ]` the put in Undo has no `learnerProfile`, and the record holds no previous profile, at commit 37105ab.
- **Arabic and RTL:** The toast text is translated.

### DSG-40002 Changes listed that Undo cannot restore

- **Parent / sub-features:** child of DSG-40000, children DSG-40002.1 (the list), DSG-40002.2 (the gap), DSG-40002.3 (limits)
- **What it does:** Records that the banner can list more knobs than Undo puts back, and sets what each line says.
- **Rules and edge cases:**
  - 1. A knob change has a key, a from value, a to value and a reason, and the banner prints each as one line.
  - 2. The knob set also has `reviewDefaultLimit`, `questMaxReviews` and `maxPerDay`, with their own limits in `CLAMP`.
  - 3. The preset change writes the two settings knobs, as `applyPreset` picks only the two keys out of the changes.
  - 4. A line about a knob that Undo does not touch says so, "not changed by Undo", or the banner lists only the two knobs that were changed.
  - 5. The lines use the person's words, "session length 25 to 15 minutes", and not the key `sessionMinutes` with an arrow sign.
  - 6. The reason text of each knob is kept in the line, as the code does.
  - 7. A test lists a change to `maxPerDay` and finds the line marked or left out.
- **Data:** the list of changes.
- **API and events:** none.
- **UI:** the banner lines.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx` and `packages/core/src/learner-profile`.
- **Dependencies:** DSG-40001.
- **Acceptance:**
  - [ ] Each line from a change.
  - [ ] Unrestorable lines marked or left out.
  - [ ] Plain words for the knob.
  - [ ] Reason kept.
  - [ ] Test finds the mark.
- **Test plan:** unit (`describeChanges` with five knobs), component test (a `maxPerDay` change).
- **Sources:** `packages/core/src/learner-profile`, `apps/web/app/settings/page.tsx`.
- **Baseline:** `[x]` `describeChanges` maps every change to `${key} ${from} -> ${to} (${rationale})` and `applyPreset` sends `sessionMinutes` and `desiredRetention` only; `[ ]` whether `applyProfile` returns changes for the other three knobs was not read in this pass, so the gap in rule 4 is a possibility to test and not a confirmed bug, at commit 37105ab.
- **Arabic and RTL:** The arrow follows the reading direction and the knob words are translated.

### DSG-40003 Undo after the person changed the setting again

- **Parent / sub-features:** child of DSG-40000, children DSG-40003.1 (the stale), DSG-40003.2 (the check), DSG-40003.3 (limits)
- **What it does:** Records that Undo writes the old numbers without looking at the current ones, and sets a guard.
- **Rules and edge cases:**
  - 1. A person who applied a preset and then set session length by hand finds Undo overwrites the hand setting with the old value.
  - 2. Before Undo the banner reads the current settings and compares them with the `to` values in the record.
  - 3. When a current value is different from the one the preset set, the banner says "you changed this since" and offers to leave that knob alone.
  - 4. A knob that still matches is restored as before.
  - 5. The banner goes away when the person has changed both knobs, since there is nothing of the preset to undo.
  - 6. The check reads the settings query that the page already holds, and makes no extra call.
  - 7. A test changes session length after a preset and finds Undo leaves it.
- **Data:** none new.
- **API and events:** `PUT /api/settings`.
- **UI:** the banner note and the Undo button.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Dependencies:** DSG-40001.
- **Acceptance:**
  - [ ] Current values read.
  - [ ] Changed knob left alone.
  - [ ] Note shown.
  - [ ] Banner gone when both changed.
  - [ ] No extra call.
- **Test plan:** component test (preset, hand change, undo), manual script (apply a preset, change session length, undo).
- **Sources:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Baseline:** `[x]` `undoMutation` takes the stored record and sends `prev.previous` values with no read of current settings; the lost hand change in rule 1 follows from that code and was not run, at commit 37105ab.
- **Arabic and RTL:** The note is translated.

### DSG-40004 Limits of the tuned for banner

- **Parent / sub-features:** child of DSG-40000, children DSG-40004.1 (the limits), DSG-40004.2 (the dismiss), DSG-40004.3 (checks)
- **What it does:** Holds the limits of the banner.
- **Rules and edge cases:**
  - 1. The dismiss button clears the record and hides the banner without changing any setting, and the banner never comes back for that change.
  - 2. Dismiss and a successful Undo both remove the key, so the two ends look alike to the home page.
  - 3. A record whose changes are empty shows "Your settings already matched this profile, nothing was changed", and Undo still shows.
  - 4. Undo with no changes would write the same numbers, so the button is hidden in that state.
  - 5. The title reads "Tuned for" and the archetype label, taken from the record.
  - 6. The banner has no timer and stays until dismissed or undone.
  - 7. A test opens a record with no changes and finds no Undo button.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the banner; states: with changes, no changes.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Dependencies:** DSG-40001.
- **Acceptance:**
  - [ ] Dismiss changes nothing.
  - [ ] Same end for dismiss and undo.
  - [ ] Empty case worded.
  - [ ] Undo hidden when empty.
  - [ ] No timer.
- **Test plan:** component test (empty changes, dismiss), manual script (dismiss and reload).
- **Sources:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Baseline:** `[x]` the dismiss button calls `clearRecord`, an empty `lines` list shows the "already matched" text, and the title is built from `archetypeLabel`; `[ ]` the Undo button shows in the empty case too, at commit 37105ab.
- **Arabic and RTL:** The dismiss icon button has a label, "Dismiss tuning summary", that is translated.
