# 07.42 Design marketplace: empty and error states

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `plugin-loader.ts` and the marketplace pages. Everything below is our design unless a Sources line says otherwise.

### MKT-4100 The marketplace with no connection

- **Parent / sub-features:** child of MKT-200, children MKT-4100.1 (state), MKT-4100.2 (what works), MKT-4100.3 (limits)
- **What it does:** Keeps installed items usable and tells the truth about what cannot be loaded when the marketplace is offline.
- **Rules and edge cases:**
  - 1. Offline, the installed section still lists installed items with their names and still frames, since those are local.
  - 2. The available and category sections show one line saying they need a connection, and no spinner.
  - 3. The item page of an installed item opens fully, with its change history limited to what is stored locally.
  - 4. The install action is absent rather than disabled with a tooltip.
  - 5. Nothing is queued for later, since the marketplace has no install queue.
  - 6. The state updates when the connection returns, with no page reload.
  - 7. A test asserts installed items are listed with no network access.
- **Data:** connection state.
- **API and events:** none.
- **UI:** an offline line in the affected sections.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] Installed section works offline.
  - [ ] One line, no spinner.
  - [ ] Install action absent.
  - [ ] No queued installs.
- **Test plan:** integration (offline fixture), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no offline state.
- **Arabic and RTL:** The line is translated; the page mirrors.

### MKT-4101 An item page that fails to load

- **Parent / sub-features:** child of MKT-4100, children MKT-4101.1 (failure), MKT-4101.2 (recovery), MKT-4101.3 (limits)
- **What it does:** Shows a plain failure with one recovery action when an item page cannot be loaded, instead of a blank screen.
- **Rules and edge cases:**
  - 1. A failed item page shows one line naming the failure kind: no connection, item unavailable, or an internal error.
  - 2. It offers one action: try again, except for item unavailable, where it offers the categories link instead.
  - 3. The failure never shows an error code to the user, and the code is written to the app's own diagnostics (AMB-3500 is the ambient equivalent).
  - 4. A failed page never shows partial item facts, since half an item page is misleading.
  - 5. A retry is limited to three attempts in a row, after which the action becomes the categories link.
  - 6. The failure page is reachable by keyboard and announces the failure once to a screen reader.
  - 7. A test asserts a failed page renders no item fields.
- **Data:** failure state.
- **API and events:** none.
- **UI:** a failure line with one action.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4100.
- **Acceptance:**
  - [ ] Three failure kinds named.
  - [ ] One action per kind.
  - [ ] No error codes shown.
  - [ ] No partial facts.
- **Test plan:** failure tests per kind, screen reader pass.
- **Sources:** our design.
- **Baseline:** `[ ]` generic failure.
- **Arabic and RTL:** Failure lines translated.

### MKT-4102 A category with nothing in it

- **Parent / sub-features:** child of MKT-4100, children MKT-4102.1 (empty), MKT-4102.2 (explanation), MKT-4102.3 (limits)
- **What it does:** Makes an empty category an ordinary state rather than a dead end, and says why it is empty.
- **Rules and edge cases:**
  - 1. An empty category shows one line stating there are no items in it yet.
  - 2. It offers two actions: see all items, and see the categories list.
  - 3. It never suggests an item from another category, since that would be a recommendation (MKT-3605).
  - 4. It never shows a "be the first" invitation to publish, since a reader is not necessarily a publisher.
  - 5. The count line shows zero rather than being hidden.
  - 6. The empty state is reachable and readable by keyboard and screen reader.
  - 7. A test asserts no item is listed in an empty category.
- **Data:** empty state.
- **API and events:** none.
- **UI:** an empty line with two actions.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4100.
- **Acceptance:**
  - [ ] One line, no items.
  - [ ] Two actions.
  - [ ] No cross category suggestions.
  - [ ] Zero count shown.
- **Test plan:** integration (empty category fixture), keyboard pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no empty state.
- **Arabic and RTL:** Translated; the layout mirrors.

### MKT-4103 An install that fails partway

- **Parent / sub-features:** child of MKT-4100, children MKT-4103.1 (failure), MKT-4103.2 (cleanup), MKT-4103.3 (limits)
- **What it does:** Leaves nothing half installed when an install fails, and tells the user what state their device is in.
- **Rules and edge cases:**
  - 1. A failed install leaves no files, no settings and no installed marker (AMB-3701 is the storage side of the same rule).
  - 2. The item page shows one line naming the failure kind: no connection, not enough space, or a file that did not match.
  - 3. The install action returns to its original state so a retry is one click.
  - 4. A failed install is never retried automatically.
  - 5. A file that did not match is reported to the marketplace as a defect, once, without the user having to do anything.
  - 6. The failure line states that nothing was installed, so the user does not wonder.
  - 7. A test asserts a failed install writes no files and sets no installed marker.
- **Data:** install failure state.
- **API and events:** defect report.
- **UI:** a failure line with a retry action.
- **Repo placement:** pack loader, marketplace pages.
- **Dependencies:** MKT-4100, MKT-3000.
- **Acceptance:**
  - [ ] Nothing left installed.
  - [ ] Three failure kinds named.
  - [ ] One click retry.
  - [ ] No automatic retry.
- **Test plan:** failure tests per kind, unit (no files written).
- **Sources:** our design.
- **Baseline:** `[ ]` no install failure handling.
- **Arabic and RTL:** Failure lines translated.

### MKT-4104 Errors in the publisher console

- **Parent / sub-features:** child of MKT-4100, children MKT-4104.1 (save), MKT-4104.2 (upload), MKT-4104.3 (limits)
- **What it does:** Keeps a publisher's draft from being lost when a save or an upload fails, since a submission is real work.
- **Rules and edge cases:**
  - 1. A failed save keeps the draft in the console with a state line, and retries on reconnect.
  - 2. A failed upload keeps the file selected and shows the failure kind, with a retry action.
  - 3. A draft is never discarded by a failure, and the console never reloads over it.
  - 4. The failure line states whether anything was saved, in one sentence.
  - 5. An upload over the size limit is refused before it starts, with the limit named.
  - 6. A publisher can copy their description text out of the console at any time, including from a failed state.
  - 7. A test asserts a failed save keeps the draft fields intact.
- **Data:** draft state.
- **API and events:** none.
- **UI:** state lines with retry actions.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4100, MKT-2900.
- **Acceptance:**
  - [ ] Draft kept on failure.
  - [ ] Upload retry keeps the file selected.
  - [ ] States whether anything was saved.
  - [ ] Text can be copied out.
- **Test plan:** failure tests, unit (draft intact).
- **Sources:** our design.
- **Baseline:** `[ ]` no console failure handling.
- **Arabic and RTL:** The console mirrors; text fields follow their own direction.

### MKT-4105 What error states do not do

- **Parent / sub-features:** child of MKT-4100, children MKT-4105.1 (no blame), MKT-4105.2 (wording), MKT-4105.3 (limits)
- **What it does:** Keeps error copy from blaming the user or promising a fix it cannot make.
- **Rules and edge cases:**
  - 1. No error copy tells the user they did something wrong, or asks them to check their connection as the first line.
  - 2. No error copy promises a fix, a retry time or a resolution.
  - 3. No error copy says the problem is on our side or theirs, since neither is known at that point.
  - 4. Error copy names what failed and what the user can do, in that order.
  - 5. No error copy uses an exclamation mark or a sad illustration.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no error string contains a blame phrase from the list.
- **Data:** error copy.
- **API and events:** none.
- **UI:** all error lines.
- **Repo placement:** strings.
- **Dependencies:** MKT-4100.
- **Acceptance:**
  - [ ] No blame.
  - [ ] No fix promise.
  - [ ] What failed, then what to do.
  - [ ] No exclamation marks.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no copy rules.
- **Arabic and RTL:** Error copy is written in Arabic, not translated word for word from English.
