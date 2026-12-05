# 55.1 The capture inbox page

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/inbox/page.tsx` (279 lines, read in full), `apps/web/src/server/handlers/capture/items/route.ts` (28 lines, read), the four `[id]` action routes (26 to 36 lines each, read), `packages/db/src/repos/capture-inbox.ts` (279 lines, read in full) and the `apiGet`/`apiSend` import from `@/lib/transport`. Folder 17 owns the triage feature model (ITG-001 to ITG-008); this file records only what the page and its four routes actually do today, and cites ITG instead of restating it.

Reading, not running: every claim in this file comes from reading the code and the spec files. Anything that only a run can settle, and every bug candidate, is marked `[unverified]` and is a note for review, not a finding.

Baseline note for the integrator (UNVERIFIED, from reading two files, not reviewed by the folder 17 owner): the ITG-001 to ITG-005 marks in `17-capture/14-inbox-triage.md` read as stale. That file says `[~]` "there is no triage state" and `[ ]` "no accept flow exists", and places triage in `packages/core/src/capture/triage.ts` (new). The shipped code has four states, accept into a note or a card, defer with a 30 day cap, discard, restore and undo, all in `packages/db/src/repos/capture-inbox.ts`, which the page's own header cites as ITG-001 to ITG-005. The page also renders at `apps/web/app/inbox/page.tsx`, not `apps/web/app/ingest/inbox/`.

### INBX-101 The page shell: state tabs, the local-date query and its states

- **Parent / sub-features:** area 55 as-built web pages. Children INBX-102 (row actions), INBX-103 (discard and undo).
- **What it does:** `/inbox` triages the quick captures that arrive from the HUD, the extension and the CLI. A tab bar filters the list by capture state, and every row offers the actions that are legal for its state.
- **Rules and edge cases:**
  1. The four tabs are New, Deferred, Accepted and Discarded, in that order, rendered by the kit `Tabs` with the accessible label "Capture state". The tab is component state only: it is not in the URL, so a refresh always returns to New.
  2. The read is `GET /api/capture/items?state=<tab>&today=<local date>`. `today` is the browser's own calendar date built by `localDate()`, and it is sent on every read and every mutation, so a deferred capture returns on the user's day rather than the UTC day.
  3. `localDate(offset)` builds `YYYY-MM-DD` from `new Date()` plus an offset in days with zero padding; it never uses `toISOString`, so the value is not shifted by the UTC offset.
  4. The read is cached under the query key `['capture-items', tab]`; every mutation invalidates `['capture-items']` as a prefix, so the active tab and any previously visited tab both refetch.
  5. Loading renders one `Skeleton` block of height 32. There is no error branch: when the request fails, `items.data` is undefined and the page renders the same empty state as an empty tab, with the copy "Captures from the quick HUD, the browser extension and the CLI show up in New." That is an as-built gap, `[unverified]` until the failing-fetch case is run; the per-row actions do surface their own errors.
  6. The empty state uses the `Inbox` icon with `aria-hidden` and the title "Nothing here".
  7. The deck list is fetched on mount (`GET /api/decks`, key `['decks']`) whether or not a card form is ever opened, so the card form opens without a second request.
  8. Page chrome is English literals (title "Inbox", subtitle, tab labels, empty copy) and does not go through the i18n catalog that `/settings/storage` uses. Capture text itself is rendered with `dir="auto"` and `whitespace-pre-wrap break-words`, so Arabic captures keep their direction and their line breaks.
  9. The list is not virtualized and the route caps at 200 items by default (`listInbox` limit, clamped 1 to 500), newest first by `createdAt` then `id`.
- **Data:** `InboxItem { id, text, sourceUrl, sourceTitle, tags, createdAt, state, deferredUntil, acceptedAt, acceptedRef, discardedAt }`; the page's local `Item` type omits `acceptedAt` and `discardedAt`. The effective state is computed on read: a legacy `processed` flag on a state 0 row reads as accepted, and a deferred row whose date is today or earlier reads as new.
- **API and events:** `GET /api/capture/items` validates `state` against the four names and `today` against `^\d{4}-\d{2}-\d{2}$`, answering 400 "state or today is not valid" otherwise; it answers `{ items }`. No events are emitted.
- **UI:** `ClayIn` container, `PageHeader` with the Inbox icon, `Tabs<State>`, `Skeleton`, `EmptyState`, and a `ul` of `CaptureRow`.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (`InboxPage`, `CaptureRow`, `localDate`); `apps/web/src/server/handlers/capture/items/route.ts`; `packages/db/src/repos/capture-inbox.ts` (`listInbox`, `effectiveState`, `toItem`).
- **Dependencies:** ITG-001 (queue model), CAP (capture sources, folder 17), `@learning-hub/db` `listInbox`, the transport seam.
- **Acceptance:**
  - [ ] Each tab reads only its own state, and Discarded is reachable only through its tab.
  - [ ] `today` is the local calendar date, so a deferral to tomorrow reappears at local midnight.
  - [ ] A failed list request is visually distinguishable from an empty tab. (Fails today.)
  - [ ] Switching tabs and returning refetches the first tab.
- **Test plan:** component test with a mocked transport for the four tabs and the empty and loading states; repo test that `listInbox` folds a due deferral into new and honours the 500 cap; a failing-fetch case that today shows the empty state.
- **Sources:** repo verified at ada9df66: `apps/web/app/inbox/page.tsx` (read in full), `apps/web/src/server/handlers/capture/items/route.ts` (read in full), `packages/db/src/repos/capture-inbox.ts` (`effectiveState` and `listInbox`, lines 88 to 133).
- **Baseline:** `[x]` implemented: the page, the list route and the repo ship. `[ ]` for the missing error branch, `[unverified]` as a defect claim.
- **Arabic and RTL:** capture text is `dir="auto"`; the row meta line and the tab bar are English literals; tab order and the flex rows mirror through logical flow, and no physical `left`/`right` utility is used on this page.

### INBX-102 A row: accept as note, accept as card, defer, discard

- **Parent / sub-features:** INBX-101. Children: none.
- **What it does:** A row in New or Deferred carries four actions: accept as note, accept as card, defer, discard. The card form asks for a deck, a front and a back; the defer form asks for a date between tomorrow and 30 days out.
- **Rules and edge cases:**
  1. `open` is true for the new and deferred states only; accepted rows show no action, discarded rows show Restore alone.
  2. Accept as note posts `{ destination: 'note', today }` with no title. The repo titles the note from the first non-empty line of the capture, trimmed and cut to 120 characters, falling back to "Untitled capture", and creates it with body equal to the capture text and status `inbox`, then stamps `acceptedRef = note:<id>`.
  3. Accept as card opens a form with a deck `SelectField` (placeholder "Choose a deck"), a Front `TextArea` and a Back `TextArea`. Submitting without a deck sets the row error "Choose a deck first." and sends nothing.
  4. The card body is `{ destination: 'card', deckId: Number(deckId), front, back, today }`. The route caps front and back at 4000 characters each and requires a positive integer `deckId`; the repo rejects an empty front or back with 400 "Front and back are required." and an unknown deck with 404 "No deck with that id."
  5. A card created from a capture is keyed `sourceKey = capture:<id>`, so a second accept for the same capture answers 409 "A card already exists for this capture." instead of creating a duplicate.
  6. Accepting an accepted capture answers 409 "This capture was already accepted."; accepting a discarded one answers 409 "Restore this capture before accepting it."
  7. Defer posts `{ date, today }`. The form's date input is bounded by `min = localDate(1)` and `max = localDate(30)` and hints "Tomorrow up to 30 days from today." The repo re-checks: the date must be a real calendar date, strictly after `today` and at most `MAX_DEFER_DAYS` (30) ahead, else 400 "Pick a date after today and within 30 days." A second deferral replaces the first, and deferring an accepted or discarded capture answers 409 "Only new or deferred captures can be deferred."
  8. Discard posts `{ today }` with no reason and no confirmation step. The route accepts no reason field; the row disappears from New and the page shows the undo callout (INBX-103).
  9. Success clears the row's local error and its open form, shows a success toast for accept ("Capture accepted") and defer ("Capture deferred"), and refreshes the list. Discard shows no toast; it sets the undo id instead.
  10. A failed action keeps the form open and renders the API's message in a warning `Callout` inside the row.
  11. The meta line under the text reads `sourceTitle ?? sourceUrl ?? 'Quick capture'`, appends `· back on <date>` for a deferred row, and appends `· note #12` style text from `acceptedRef` by replacing the first colon with " #".
  12. All four calls send the same body shape, so the route-safety scan can resolve each literal path; the page never builds a path from a variable beyond the item id.
- **Data:** none stored on the page beyond `mode` (`none` | `card` | `defer`), `deckId`, `front`, `back`, `date`, `error` per row.
- **API and events:** `POST /api/capture/items/[id]/accept`, `.../defer`, `.../discard`, `.../restore`, each answering `{ item }` on success and `{ error }` with 400, 404 or 409 on failure. No events are emitted by these routes.
- **UI:** `Button` variants secondary and ghost, `SelectField`, two `TextArea`s, a `TextField type="date"`, the per-row warning `Callout`, and `useToast`.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (`CaptureRow`); `apps/web/src/server/handlers/capture/items/[id]/{accept,defer,discard,restore}/route.ts`; `packages/db/src/repos/capture-inbox.ts` (`acceptCapture`, `deferCapture`, `discardCapture`, `restoreCapture`).
- **Dependencies:** INBX-101, ITG-002, ITG-004, ITG-005, `createNote` and the `cards` table from `@learning-hub/db`.
- **Acceptance:**
  - [ ] The card form refuses to submit without a deck and says why.
  - [ ] A second card accept for the same capture answers 409 and creates nothing.
  - [ ] The defer input cannot pick today or day 31, and the repo refuses both with 400.
  - [ ] A failed accept leaves the item in the list with its message visible.
- **Test plan:** component test with a mocked transport for each of the four actions and each documented 409; repo test for the note title rules (first line, trim, 120 cut, "Untitled capture"), the duplicate `sourceKey` and the defer boundary at 1 and 30 days.
- **Sources:** repo verified at ada9df66: `apps/web/app/inbox/page.tsx` (`CaptureRow`, lines 48 to 213), the four action routes (read in full), `packages/db/src/repos/capture-inbox.ts` (`acceptCapture` lines 143 to 201, `deferCapture` lines 204 to 231, `discardCapture` lines 233 to 256, `restoreCapture` lines 258 to 275).
- **Baseline:** `[x]` implemented: all four actions and their refusals ship.
- **Arabic and RTL:** front, back and the note title accept any script; the note title falls back to the first line of the capture, so an Arabic capture produces an Arabic title. The forms are English literals and use logical spacing classes.

### INBX-103 Discard undo, the Discarded tab and what discard keeps

- **Parent / sub-features:** INBX-102. Children: none.
- **What it does:** Discarding a capture offers an immediate undo, and the discarded row stays recoverable from the Discarded tab with its own Restore button.
- **Rules and edge cases:**
  1. Discarding sets `undoId` and renders a neutral `Callout` reading "Capture discarded." with an Undo `Button` that posts restore for that id.
  2. `undoId` is cleared only when the undo succeeds. A failed undo leaves the callout in place with the same id, and the callout survives tab switches because it is page state, not row state.
  3. The callout is single slot: discarding a second capture replaces the first undo id, so only the most recent discard is undoable from the callout. The earlier one remains recoverable from the Discarded tab.
  4. The Discarded tab lists discarded rows with a single Restore button, which posts the same restore route.
  5. Restore is legal only from the discarded state; any other state answers 409 "Only discarded captures can be restored." Restore sets the row back to state 0 and `processed = false`, so the legacy HUD list sees it again.
  6. Discard on an accepted capture answers 409 "An accepted capture cannot be discarded."; discarding an already discarded capture is a no-op that returns the row with 200.
  7. Rows are never purged: `discardCapture` sets `triage_state = 3` and `discardedAt` and leaves the text in the table. There is no search field over discarded captures on this page, so the ITG-001 rule "discarded items are kept for 30 days and searchable" is only half met: kept, not searchable from here.
  8. The page sends no reason with a discard and the discard route has no field for one, so a discard cannot record why.
- **Data:** `undoId: number | null` on the page; `quick_captures.triage_state`, `discardedAt`, `processed`.
- **API and events:** `POST /api/capture/items/[id]/restore` with `{ today }`; `POST /api/capture/items/[id]/discard` with `{ today }`.
- **UI:** the neutral `Callout` with its inline ghost Undo `Button`, and the row's secondary Restore `Button`.
- **Repo placement:** `apps/web/app/inbox/page.tsx` (`undo` mutation, `undoId`, the callout block); `packages/db/src/repos/capture-inbox.ts` (`discardCapture`, `restoreCapture`).
- **Dependencies:** INBX-102, ITG-005.
- **Acceptance:**
  - [ ] Undo restores the capture to New and removes the callout.
  - [ ] A failed undo keeps the callout and its id.
  - [ ] A discarded capture is restorable from the Discarded tab after the callout is gone.
  - [ ] Restore on a non-discarded capture answers 409.
- **Test plan:** component test for the callout lifecycle including a rejected undo; repo test for the discard no-op and the restore 409.
- **Sources:** repo verified at ada9df66: `apps/web/app/inbox/page.tsx` (undo mutation lines 224 to 235, callout lines 244 to 251), `packages/db/src/repos/capture-inbox.ts` (`discardCapture` lines 233 to 256, `restoreCapture` lines 258 to 275).
- **Baseline:** `[x]` implemented; `[ ]` for search over discarded captures and for a recorded reason.
- **Arabic and RTL:** the callout sentence and the two buttons are English literals; the capture text keeps `dir="auto"` in every tab.
