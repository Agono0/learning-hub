# 08.145 Ambient focus: the record when the device has no room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record is AMB-9100 and taking the record out is AMB-9900. Sessions are written by the app's own store and a full device is the case here.

### AMB-14500 A session that cannot be written

- **Parent / sub-features:** child of AMB-9100, children AMB-14500.1 (the session), AMB-14500.2 (the words), AMB-14500.3 (limits)
- **What it does:** Keeps a session running when the device has no room to write its record.
- **Rules and edge cases:**
  - 1. A session that cannot be written keeps running and the app never ends it for want of room.
  - 2. The app keeps the session in memory and writes it when room comes back, and the app never drops it on the spot.
  - 3. The app shows one short line at the end of the session saying the record could not be written and the app never shows a code.
  - 4. The app never asks the user to free space in the middle of a session.
  - 5. A session lost this way is not counted in a week's total, on the rule in AMB-13700.
  - 6. The app never writes a partial session and never writes a zero.
  - 7. The app never shows a line about room while the session runs.
- **Data:** none; the session is held in memory until it can be written.
- **API and events:** none.
- **UI:** the session screen and the record; states: written, not written, written later.
- **Repo placement:** core focus module (new), db repo for sessions (path unknown at 37105ab), strings.
- **Dependencies:** AMB-9100, AMB-13700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] One short line at the end.
  - [ ] Nothing asked mid session.
  - [ ] No partial record.
  - [ ] Not in the week's total.
- **Test plan:** unit (write failure), manual script (fill the device and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and carries no rule for a session that cannot be written.
- **Arabic and RTL:** The line is translated and sits at the session screen's own edge.

### AMB-14501 The record when the device is full

- **Parent / sub-features:** child of AMB-14500, children AMB-14501.1 (the view), AMB-14501.2 (the words), AMB-14501.3 (limits)
- **What it does:** Shows the record a device already holds when no new session can be written.
- **Rules and edge cases:**
  - 1. The record opens with the sessions the device holds and the app never shows an empty record because a write failed.
  - 2. The app never clears old sessions to make room for new ones.
  - 3. The app never shows a line about room in the record and shows one only when a session ends.
  - 4. A user who frees room sees the next session written and the app never reorders the record.
  - 5. The app never marks a session as missing and never shows a gap.
  - 6. The app never counts a session it could not write.
  - 7. The app never offers to delete the record to make room.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: record shown, write failing.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14500, AMB-9100.
- **Acceptance:**
  - [ ] Record still opens.
  - [ ] Old sessions kept.
  - [ ] No line in the record.
  - [ ] No gap drawn.
  - [ ] Nothing offered for deletion.
- **Test plan:** unit (record read with a failed write), manual script (fill the device, open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a full device exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14502 A record taken out when the device is full

- **Parent / sub-features:** child of AMB-14500, children AMB-14502.1 (the export), AMB-14502.2 (the words), AMB-14502.3 (limits)
- **What it does:** Says plainly that a record cannot be taken out when there is no room for the file.
- **Rules and edge cases:**
  - 1. A record taken out when the device is full fails and the app says in one line that there was no room for the file.
  - 2. The app never writes a half file and never leaves a file the user cannot open.
  - 3. The app never deletes the record to make room for its own file.
  - 4. A user who frees room and takes the record out again gets the whole record, on the rule in AMB-9900.
  - 5. The app never sends the record to a service as a fallback.
  - 6. The app never shows a code or a file path in the line.
  - 7. The app never shows a line after a failed export beyond the one line.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: export failed, exported.
- **Repo placement:** core focus module, export path for the record (path unknown), strings.
- **Dependencies:** AMB-14500, AMB-9900.
- **Acceptance:**
  - [ ] One short line.
  - [ ] No half file.
  - [ ] Record not deleted.
  - [ ] Works after freeing room.
  - [ ] Nothing sent.
- **Test plan:** unit (export failure), copy review, manual script (fill the device, take the record out).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an export on a full device exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### AMB-14503 A session written after room comes back

- **Parent / sub-features:** child of AMB-14500, children AMB-14503.1 (the write), AMB-14503.2 (the record), AMB-14503.3 (limits)
- **What it does:** Writes a session the app held in memory as soon as the device has room again.
- **Rules and edge cases:**
  - 1. A session held in memory is written once room comes back and the app never asks the user to press anything.
  - 2. The app writes the session's own start and end times and the app never writes the time of the write as the start.
  - 3. The app never writes the session twice when two chances come.
  - 4. The app never keeps a held session after the app is closed and never loses one that fits in memory.
  - 5. A held session reaches the week's total when it is written, on the rule in AMB-13700.
  - 6. The app never shows a line when a held session is written.
  - 7. The app never reorders the record to put a late session at the end.
- **Data:** sessions row written with the session's own times.
- **API and events:** none.
- **UI:** the record; states: held, written, written late.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-14500, AMB-13700.
- **Acceptance:**
  - [ ] Written without a press.
  - [ ] Own times kept.
  - [ ] Written once.
  - [ ] In the week's total.
  - [ ] Order by start time.
- **Test plan:** unit (held session written), manual script (free room after a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no held session rule exists at commit 37105ab.
- **Arabic and RTL:** The session's times follow the device's own day and numerals.

### AMB-14504 What a full device never changes

- **Parent / sub-features:** child of AMB-14500, children AMB-14504.1 (no delete), AMB-14504.2 (no report), AMB-14504.3 (limits)
- **What it does:** Keeps a full device from changing what the app holds or telling anyone about the user's storage.
- **Rules and edge cases:**
  - 1. The app never deletes a session, a scene or a habit because the device is full.
  - 2. The app never clears its own cache to make room without the user asking.
  - 3. The app never reports the device's free space to a service.
  - 4. The app never shows the user a number of megabytes or a percentage.
  - 5. The app never stops a scene playing because the record cannot be written.
  - 6. The app never turns off a feature to save room.
  - 7. The help states in one sentence that a session keeps running when the record cannot be written.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14500.
- **Acceptance:**
  - [ ] Nothing deleted.
  - [ ] No cache cleared.
  - [ ] Nothing reported.
  - [ ] No size shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (fill the device, run a session with a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a full device exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
