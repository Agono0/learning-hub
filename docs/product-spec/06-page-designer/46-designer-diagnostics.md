# 06.46 Page designer: diagnostics and reporting a problem

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the board and error handling code plus `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. What a failed save says to the designer is DSG-4003; this covers the record the app keeps and how a problem is reported.

### DSG-4600 What the designer records when something breaks

- **Parent / sub-features:** child of DSG-3000, children DSG-4600.1 (record), DSG-4600.2 (contents), DSG-4600.3 (limits)
- **What it does:** Keeps a small local record of designer failures, so a problem can be described without the user having to reproduce it from memory.
- **Rules and edge cases:**
  - 1. A failure record holds: the time, the block kind, the action attempted, the error kind and the app version.
  - 2. It never holds page content, block text, image data, source values or a user identifier.
  - 3. At most 50 records are kept, oldest dropped first, and the record is local to the device.
  - 4. A record is written only for a failure the user saw, not for a handled condition such as an empty source.
  - 5. Records are deleted when the user clears them, and clearing is one action with no confirmation.
  - 6. Records survive an app restart so a report can be made after the fact.
  - 7. A test asserts a record contains none of the excluded fields.
- **Data:** local failure records.
- **API and events:** none.
- **UI:** a diagnostics list in the designer settings.
- **Repo placement:** board, diagnostics.
- **Dependencies:** DSG-3000.
- **Acceptance:**
  - [ ] Five fields per record.
  - [ ] No content, values or identifiers.
  - [ ] 50 record cap, local only.
  - [ ] Only user visible failures.
- **Test plan:** unit (record schema), integration (restart and read records).
- **Sources:** our design.
- **Baseline:** `[ ]` no designer failure records.
- **Arabic and RTL:** Times use locale formats; the list mirrors.

### DSG-4601 Reporting a page problem

- **Parent / sub-features:** child of DSG-4600, children DSG-4601.1 (form), DSG-4601.2 (attachment), DSG-4601.3 (limits)
- **What it does:** Turns a failure record into a report the user can send with two clicks, without attaching their page.
- **Rules and edge cases:**
  - 1. The report form is prefilled from the selected record and asks for one thing: what the user expected, in up to 300 characters.
  - 2. The page is never attached, and the form says so in one line.
  - 3. A page's structure can be attached only if the user explicitly chooses it, and then it is attached without block text or source values.
  - 4. The report goes through the app's own support route, not an email address shown to the user.
  - 5. The form states what will be sent, as a list, before the send action.
  - 6. A user can copy the record's details out as text instead of sending a report.
  - 7. A test asserts the default report payload has no page content.
- **Data:** report payload.
- **API and events:** none.
- **UI:** a prefilled report form.
- **Repo placement:** diagnostics, support.
- **Dependencies:** DSG-4600.
- **Acceptance:**
  - [ ] Prefilled from the record.
  - [ ] Page never attached by default.
  - [ ] Structure optional and stripped.
  - [ ] Payload listed before sending.
- **Test plan:** unit (payload contents), integration (send a report).
- **Sources:** our design.
- **Baseline:** `[ ]` no report route.
- **Arabic and RTL:** The form is translated; free text follows its own direction.

### DSG-4602 When the designer is slow

- **Parent / sub-features:** child of DSG-4600, children DSG-4602.1 (detection), DSG-4602.2 (advice), DSG-4602.3 (limits)
- **What it does:** Notices when editing has become sluggish and tells the user what is making the page heavy, without a score.
- **Rules and edge cases:**
  - 1. Slowness is detected from a drag or a scroll that misses its frame budget repeatedly, measured on the device (DSG-4104 gives the facts).
  - 2. The notice names the heaviest two things on the page: block count, image storage or bound block count.
  - 3. It offers one action: open the page settings facts line.
  - 4. It is shown at most once per page per day, and dismissed for good per page.
  - 5. No copy claims a speed improvement, and no automatic change is made to the page.
  - 6. The detection is off in a development build only if a flag says so, and on for users.
  - 7. A test asserts the notice never modifies the page.
- **Data:** frame timing samples, notice state.
- **API and events:** none.
- **UI:** a notice line with one action.
- **Repo placement:** board, page settings.
- **Dependencies:** DSG-4600, DSG-4104.
- **Acceptance:**
  - [ ] Detected from missed frames.
  - [ ] Heaviest two facts named.
  - [ ] Once per page per day.
  - [ ] Never modifies the page.
- **Test plan:** unit (threshold), integration (heavy page fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no slowness notice.
- **Arabic and RTL:** The notice is translated; counts use locale digits.

### DSG-4603 A block that keeps failing

- **Parent / sub-features:** child of DSG-4600, children DSG-4603.1 (repeat failures), DSG-4603.2 (action), DSG-4603.3 (limits)
- **What it does:** Handles a block that fails repeatedly on a page, so the page stays usable and the designer is not asked the same question each time.
- **Rules and edge cases:**
  - 1. After three failures of the same block in one editing session, the block shows a plain failed frame with its kind and one line saying it keeps failing.
  - 2. The block can be removed, replaced or left in place, and leaving it in place is the default.
  - 3. A failed block never blocks saving the page, and the saved page records the block as failed rather than dropping it.
  - 4. The block's settings stay reachable, so the designer can change what it reads.
  - 5. One failure record is written for the group of three, not one per attempt (DSG-4600 rule 3 keeps the list short).
  - 6. A failed block never renders a stale value as if it were current.
  - 7. A test asserts a page with a failed block still saves and reopens with the block present.
- **Data:** per block failure count.
- **API and events:** none.
- **UI:** a failed frame with a stated reason.
- **Repo placement:** board, block rendering.
- **Dependencies:** DSG-4600.
- **Acceptance:**
  - [ ] Three failures then a stated frame.
  - [ ] Page still saves.
  - [ ] Settings reachable.
  - [ ] One record per group.
- **Test plan:** unit (failure counting), integration (save and reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no repeated failure handling.
- **Arabic and RTL:** The line is translated; the frame mirrors.

### DSG-4604 Diagnostics and the user's privacy

- **Parent / sub-features:** child of DSG-4600, children DSG-4604.1 (scope), DSG-4604.2 (sharing), DSG-4604.3 (limits)
- **What it does:** Keeps the diagnostics from becoming a record of what the user designs, since a page can hold personal writing.
- **Rules and edge cases:**
  - 1. No diagnostic field ever holds block text, image data, source values or page titles.
  - 2. Diagnostics are not uploaded automatically, ever, including after a crash.
  - 3. A crash report covers the app's own state and never a page's content (AMB-3500 is the ambient equivalent).
  - 4. Diagnostics are not shared between devices or synced.
  - 5. The diagnostics list shows exactly what a report would contain, from the same fields.
  - 6. Turning diagnostics off is possible, and the app still works with them off.
  - 7. A test asserts no automatic upload path exists.
- **Data:** diagnostics settings.
- **API and events:** none.
- **UI:** a diagnostics toggle and the list.
- **Repo placement:** diagnostics, settings.
- **Dependencies:** DSG-4600.
- **Acceptance:**
  - [ ] No content, values or titles.
  - [ ] Never uploaded automatically.
  - [ ] Not synced.
  - [ ] Can be turned off.
- **Test plan:** unit (field check), integration (toggle off path).
- **Sources:** our design.
- **Baseline:** `[ ]` no privacy rules.
- **Arabic and RTL:** The toggle and labels are translated.

### DSG-4605 What diagnostics do not promise

- **Parent / sub-features:** child of DSG-4600, children DSG-4605.1 (no fix), DSG-4605.2 (wording), DSG-4605.3 (limits)
- **What it does:** Keeps the diagnostics from promising a fix, a response or a diagnosis.
- **Rules and edge cases:**
  - 1. No copy promises that a report leads to a fix, a reply or a timeline.
  - 2. No copy asks the user to diagnose the cause, only to say what they expected.
  - 3. The form states that reports are read and that a reply is not guaranteed, in one line.
  - 4. No copy calls the diagnostics a log the user can interpret, since it is a short list of failures.
  - 5. No copy says the app is monitoring the user's pages.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no diagnostics string promises a fix or a reply.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the report form.
- **Repo placement:** strings.
- **Dependencies:** DSG-4600.
- **Acceptance:**
  - [ ] No fix or reply promise.
  - [ ] No diagnosis asked.
  - [ ] Not called a log.
  - [ ] No monitoring claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
