# 06.30 Page designer: error and recovery states

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3000 A page that fails to load says which part failed

- **Parent / sub-features:** child of DSG-100, children DSG-3000.1 (states), DSG-3000.2 (retry), DSG-3000.3 (limits)
- **What it does:** Loads a page in parts, so one failing block or one unreachable data source does not replace the whole page with an error screen.
- **Rules and edge cases:**
  - 1. Page shell, block layout and block data load separately; a failure in one never blanks the others.
  - 2. A block whose data failed shows its own error state in place, with a retry action on that block.
  - 3. The page header states how many blocks are in an error state, in one line, without a modal.
  - 4. A retry re-fetches only the failed blocks, never the whole page.
  - 5. A page whose layout itself cannot load shows a plain error with the page title, a retry and a link to the workspace list.
  - 6. Error states never show a stack trace, a request id or an internal path in the interface.
  - 7. An error state is never cached as content; a reload always tries again.
- **Data:** per block load status.
- **API and events:** none.
- **UI:** in place block error states, a header count, a page level error screen.
- **Repo placement:** page renderer, block loader.
- **Dependencies:** DSG-100.
- **Acceptance:**
  - [ ] Parts load independently.
  - [ ] Retry scoped to failed blocks.
  - [ ] One line header count.
  - [ ] No internal details shown.
- **Test plan:** failure injection (fail one block, then the layout), integration (retry only refetches failed blocks).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` renders widget data; per block error isolation is not confirmed.
- **Arabic and RTL:** Error text translated; the header count uses locale digits.

### DSG-3001 Recovering unsaved design work

- **Parent / sub-features:** child of DSG-3000, children DSG-3001.1 (autosave), DSG-3001.2 (crash), DSG-3001.3 (conflict)
- **What it does:** Keeps design changes safe when a save fails or the browser dies, with a recovery offer that states exactly what will be restored.
- **Rules and edge cases:**
  - 1. Design changes are written locally as a draft within 2 seconds of the last edit, before any save to the server.
  - 2. A failed save keeps the local draft, shows a persistent unsaved marker, and retries on a backoff up to 30 seconds.
  - 3. Reopening after a crash offers the local draft with the time of the last local edit, and applying it is one action.
  - 4. Declining the draft discards it only after the user confirms once, because it may be the only copy.
  - 5. If the page changed on the server since the draft was written, the offer says so and applying the draft overwrites with a stated conflict note in page history.
  - 6. A draft older than 7 days is not offered and is deleted, and the offer text says the window.
  - 7. Leaving the page with an unsaved draft asks once, and the ask names the block count that would be lost.
- **Data:** local design draft with timestamps.
- **API and events:** none.
- **UI:** unsaved marker, recovery offer, leave confirmation.
- **Repo placement:** designer canvas, page service.
- **Dependencies:** DSG-3000, DSG-2200.
- **Acceptance:**
  - [ ] Draft within 2 seconds.
  - [ ] Save retries with backoff.
  - [ ] Conflict stated when applying over newer server state.
  - [ ] 7 day draft window.
- **Test plan:** failure test (kill the browser mid edit), integration (server change then apply draft), unit (draft expiry).
- **Sources:** our design.
- **Baseline:** `[ ]` no design drafts.
- **Arabic and RTL:** Recovery text translated; times locale formatted; the offer mirrors.

### DSG-3002 When a data source disappears

- **Parent / sub-features:** child of DSG-3000, children DSG-3002.1 (states), DSG-3002.2 (repair), DSG-3002.3 (limits)
- **What it does:** Tells a designer that a block's data source was deleted, renamed or made private, and offers a repair rather than a silent empty block.
- **Rules and edge cases:**
  - 1. States are: source deleted, source renamed, source not accessible to this reader, and source type changed.
  - 2. A renamed source is followed automatically when the rename left a redirect, and the block stays healthy.
  - 3. A deleted source shows the last known name and the deletion date when available, with a repair action for the page editor.
  - 4. A source that became inaccessible shows a placeholder and, to the page editor only, a note that access is the likely cause without naming who removed it.
  - 5. Repair lets the editor point the block at a new source and keeps the block's position and style.
  - 6. Every block in this state is counted in the page header line from DSG-3000.
  - 7. A reader without edit rights sees only the placeholder, never the repair controls or the cause.
- **Data:** source reference and state per block.
- **API and events:** none.
- **UI:** placeholder states and a repair action.
- **Repo placement:** block model, page renderer.
- **Dependencies:** DSG-3000, DSG-1200.
- **Acceptance:**
  - [ ] Four states.
  - [ ] Renames followed automatically.
  - [ ] Repair keeps position and style.
  - [ ] Causes hidden from readers.
- **Test plan:** integration (delete and rename a source), permission test (reader view).
- **Sources:** our design.
- **Baseline:** `[ ]` no source state handling.
- **Arabic and RTL:** State text translated; source names keep their own direction.

### DSG-3003 Recovering a deleted page

- **Parent / sub-features:** child of DSG-3000, children DSG-3003.1 (window), DSG-3003.2 (restore), DSG-3003.3 (limits)
- **What it does:** Gives a page owner a clear window and a plain restore path after deleting a page, including its blocks and properties.
- **Rules and edge cases:**
  - 1. A deleted page is recoverable for 30 days from the workspace trash, restorable by an owner or an editor with delete rights.
  - 2. Restoring brings back the page, its blocks, its properties and its anchors, so old links resolve again (DSG-2400).
  - 3. Restoring does not bring back comments or history entries made after deletion, since there are none.
  - 4. A page restored into a location where the title now exists is placed with a numbered suffix and the conflict is stated.
  - 5. A page deleted from a tree restores with its children only if they were deleted in the same action.
  - 6. The trash lists pages with title, deleting person, deletion date and the days remaining.
  - 7. Emptying the trash is a workspace admin action with a typed confirmation and a stated count, and it is final.
- **Data:** trash records with deletion metadata.
- **API and events:** restore event.
- **UI:** a trash list with restore actions.
- **Repo placement:** page service, workspace trash.
- **Dependencies:** DSG-3000, DSG-2200.
- **Acceptance:**
  - [ ] 30 day window.
  - [ ] Anchors restored.
  - [ ] Title conflict handled with a suffix.
  - [ ] Emptying the trash is final and confirmed.
- **Test plan:** integration (delete, restore, follow an old link), permission test (restore rights).
- **Sources:** our design.
- **Baseline:** `[ ]` no trash.
- **Arabic and RTL:** Trash list translated and mirrored; dates and day counts locale formatted.

### DSG-3004 Degraded mode when the app is offline

- **Parent / sub-features:** child of DSG-3000, children DSG-3004.1 (view), DSG-3004.2 (edit), DSG-3004.3 (sync)
- **What it does:** Keeps a page readable and lets small edits happen offline, then says clearly what has not synced yet.
- **Rules and edge cases:**
  - 1. A page that was opened before is readable offline from its cached content.
  - 2. Offline editing is allowed for text and layout changes and is stored in the local draft (DSG-3001 rule 1).
  - 3. Edits that need the server, such as changing permissions or deleting a page, are disabled offline with the reason on the control.
  - 4. A page never opened is not readable offline and says so, rather than showing an empty page.
  - 5. Pending changes are listed in one place with their age, and a failed sync keeps them rather than discarding.
  - 6. Coming back online syncs in order and reports conflicts per block, not per page.
  - 7. The offline banner states that the content may be out of date and gives the cached date.
- **Data:** cached page content, local draft, sync queue.
- **API and events:** none.
- **UI:** an offline banner and a pending changes list.
- **Repo placement:** page renderer, offline cache.
- **Dependencies:** DSG-3000, DSG-2300.
- **Acceptance:**
  - [ ] Cached pages readable offline.
  - [ ] Server only actions disabled with a reason.
  - [ ] Pending changes listed with age.
  - [ ] Conflicts reported per block.
- **Test plan:** offline test (read, edit, reconnect), unit (sync order).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline page mode.
- **Arabic and RTL:** Banner and list translated; the cached date is locale formatted.

### DSG-3005 Errors a reader should never see

- **Parent / sub-features:** child of DSG-3000, children DSG-3005.1 (wording), DSG-3005.2 (leaks), DSG-3005.3 (review)
- **What it does:** Sets the rule that error states describe what the reader can do and never what went wrong inside the system.
- **Rules and edge cases:**
  - 1. Error text uses plain words: could not load, not available, try again, ask the page owner.
  - 2. No error state shows a status code, a request id, a service name, a file path or a stack trace.
  - 3. An error never reveals whether a page exists when the reader has no access; both cases show the same unavailable state.
  - 4. An error never names another person as the cause.
  - 5. A technical reference is available only in a support bundle the user can copy deliberately, never on screen by default.
  - 6. The wording is checked by the same prohibited terms test used elsewhere in this folder.
  - 7. A test asserts the error renderer receives no internal error object, only a typed state.
- **Data:** typed error states.
- **API and events:** none.
- **UI:** plain error text only.
- **Repo placement:** page renderer, strings file.
- **Dependencies:** DSG-3000.
- **Acceptance:**
  - [ ] Plain wording only.
  - [ ] No codes, ids, paths or traces.
  - [ ] Existence never revealed.
  - [ ] Typed states only in the renderer.
- **Test plan:** unit (renderer input test), copy review, permission test (nonexistent versus unreadable page).
- **Sources:** our design.
- **Baseline:** `[ ]` no error wording rules.
- **Arabic and RTL:** Wording translated with the same restraint; no code strings added in translation.

### DSG-3006 Telling the page owner that something broke

- **Parent / sub-features:** child of DSG-3000, children DSG-3006.1 (summary), DSG-3006.2 (frequency), DSG-3006.3 (limits)
- **What it does:** Gives a page owner a quiet summary of repeated failures on their page, without turning every failed request into a notification.
- **Rules and edge cases:**
  - 1. A page owner sees a health summary in page settings: blocks in error now, blocks that failed more than 10 times in 24 hours, and the last failure time.
  - 2. The summary is computed from typed error states, never from raw request logs.
  - 3. No notification, email or message is sent about block errors; the summary is pull only.
  - 4. A block that fails intermittently is listed with its failure count, not marked broken.
  - 5. The summary is visible only to editors of the page, never to readers.
  - 6. Failure records are kept for 7 days and then dropped, and the summary says the window.
  - 7. The summary never includes who was reading the page when a block failed.
- **Data:** typed failure counters per block.
- **API and events:** none.
- **UI:** a health summary in page settings.
- **Repo placement:** page settings, block loader.
- **Dependencies:** DSG-3000, DSG-3005.
- **Acceptance:**
  - [ ] Summary with current and recent failures.
  - [ ] Pull only, no notifications.
  - [ ] Editors only.
  - [ ] No reader identity in the data.
- **Test plan:** integration (force failures and read the summary), unit (retention), permission test.
- **Sources:** our design.
- **Baseline:** `[ ]` no health summary.
- **Arabic and RTL:** Summary labels translated; counts and times locale formatted.
