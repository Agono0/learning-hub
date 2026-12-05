# 55.6 The retrieval forgetting guard page

Header: repo checked at commit ada9df660bd5523b1b1ab20bf23e788acc38651b of `main` (the spec branch tip is 192ce38cd3b77dec2de552a7c3e86206d047998e). Template: `../00-entry-template.md`. Grounded in `apps/web/app/retrieval-forgetting/page.tsx` (276 lines, read in full) and `apps/web/src/server/handlers/retrieval-forgetting/route.ts` (90 lines, read in full). The route contract is PLAT-1496 and the suite that names the page is PLAT-1208, both in `25-platform-specific/`; DISC-662 owns the interference model. This file records the page flow those entries do not describe.

Everything here comes from reading the code, not from a run. Statements that only a run can settle carry `[unverified]`.

### RFG-101 The audit filters, the automatic re-run and the states

- **Parent / sub-features:** area 55 as-built web pages. Children RFG-102 (rescue queue), RFG-103 (saved audits).
- **What it does:** `/retrieval-forgetting` shows which cards look suppressed by their siblings, why, and how to rescue them, over a chosen deck and look-back window.
- **Rules and edge cases:**
  1. The page holds two filters: deck (`All decks` or one deck) and look-back (7, 14, 21, 45 or 90 days, default 21). There is no Apply button: `load` is a `useCallback` over `[windowDays, deckId]` and an effect runs it, so changing either filter re-runs the audit immediately.
  2. The read is `GET /api/retrieval-forgetting?windowDays=&deckId=`, and the route validates `windowDays` as an integer from 3 to 120 (default 21) and `deckId` as a positive integer.
  3. The response is `{ audit, report, rescue, dismissed, history }` plus, from the route, `dismissed` as a flat id list and `history` as the last 10 saved audits mapped to `{ id, deckId, atRisk, watch, meanRisk, createdAt }`.
  4. The deck list comes from `GET /api/decks` on mount and a failure is swallowed, so a failed deck list leaves the select with only "All decks" and no message.
  5. The route's `plan` action (a balanced session over due ids with a budget of 0 to 50) is never called by this page: there is no balanced-session control.
  6. While the first audit is running the page shows the single line "Running the audit…" with no skeleton; after a successful load that line never appears again, because `busy` is only read when `data` is null.
  7. An audit failure sets the page error in a `role="alert"` paragraph and keeps the previous results on screen.
  8. A `save` success sets a "Saved to history." note that is never cleared, so it stays for the rest of the session even after later saves and reloads.
  9. The results block is `aria-live="polite"`, so a filter change announces the whole audit again.
  10. The band colours are fixed light-theme classes (`bg-rose-100`, `bg-amber-100`, `bg-neutral-100` with dark text) and carry no dark-mode variants, so a band badge keeps a light background in the dark theme. `[unverified]` until looked at on a dark theme.
- **Data:** `AuditResponse { audit, report, rescue, dismissed, history }` from `@learning-hub/core/retrieval-forgetting` types `RifAudit`, `RifReport`, `RescueItem`.
- **API and events:** `GET /api/retrieval-forgetting`; `GET /api/decks`. No events.
- **UI:** the header, the filter panel with the deck select, the look-back select and Save this audit, the error line, and the live results block.
- **Repo placement:** `apps/web/app/retrieval-forgetting/page.tsx` (`load`, the filters panel); `apps/web/src/server/handlers/retrieval-forgetting/route.ts` (`GET`).
- **Dependencies:** PLAT-1496, DISC-662, `runRifAudit`, `listRifAudits`.
- **Acceptance:**
  - [ ] Changing the deck or the window re-runs the audit without a second click.
  - [ ] A window outside 3 to 120 is refused by the route.
  - [ ] A failed audit keeps the previous results and shows the message.
  - [ ] A failed deck list is visible to the user. (Not implemented.)
- **Test plan:** component test with a mocked transport for filter changes, a rejected audit and a rejected deck list; handler test for the window bounds.
- **Sources:** repo verified at ada9df66: `apps/web/app/retrieval-forgetting/page.tsx` (lines 35 to 100, 110 to 155), `apps/web/src/server/handlers/retrieval-forgetting/route.ts` (`querySchema` lines 16 to 19, `GET` lines 22 to 34).
- **Baseline:** `[x]` implemented: the filters, the automatic re-run and the audit read ship. `[ ]` for a deck-list error and for the plan action.
- **Arabic and RTL:** all labels are English literals; card cues and reasons are rendered as given; the filter row is flex-wrap and mirrors through logical flow.

### RFG-102 The rescue queue, the reverse probe and dismiss or restore

- **Parent / sub-features:** RFG-101. Children: none.
- **What it does:** Each at-risk card appears in a rescue queue with its band, its risk, the reason, a reverse probe the learner can open, and a Dismiss action; dismissed cards can be restored from the competing-groups list.
- **Rules and edge cases:**
  1. The queue renders `rescue` in order. Each row shows the band and the risk as a percentage, the card cue from the audit's cluster members (falling back to "Card <id>"), the reason, a Reverse probe toggle and Dismiss.
  2. Reverse probe toggles the card's `reverseProbe` text in place; only one probe is open at a time, because the page keeps a single `probe` id.
  3. Dismiss posts `{ action: 'dismiss', cardId }`. The route accepts an optional `reason` of at most 200 characters and the page never sends one, so no dismissal reason is ever recorded from this screen.
  4. A dismiss answers `{ ok: true }`, or 404 "Card not found", or 409 when `dismissRifCard` raises `RifLimitError` (the cap on dismissals).
  5. After any action other than `save` the page re-runs `load`, so the dismissed card leaves the queue and its cluster member gains a Restore button.
  6. Restore posts `{ action: 'restore', cardId }` and answers `{ ok }` with the result of `restoreRifCard`.
  7. The competing-groups panel lists each cluster with its shared cue (or "Shared cue"), a balance percentage, and its members with their risk, cue, recent successes, and Restore where the member is dismissed.
  8. An empty queue shows the `EmptyState` "Nothing to rescue" with the body "No card looks crowded out by its siblings."; an empty cluster list shows the plain line "No groups of cards share a cue and differ in answer."
  9. Nothing on this page changes a card or a schedule: the route header states the audit is read-only and the actions only record dismissals and saved audits.
  10. Every action disables the Dismiss button through `busy`, but the probe toggle and the Restore buttons are only disabled on the same flag, so a slow request leaves the list interactive. `[unverified]` in practice.
- **Data:** `rescue: RescueItem[]`, `audit.clusters[].members[]`, `dismissed: number[]`.
- **API and events:** `POST /api/retrieval-forgetting` with `action: 'dismiss'` or `'restore'`.
- **UI:** the rescue panel, the band badges, the probe toggle, the Dismiss and Restore buttons, the competing-groups panel.
- **Repo placement:** `apps/web/app/retrieval-forgetting/page.tsx` (`act`, the rescue and cluster panels); `packages/db` `dismissRifCard`, `restoreRifCard`, `RifLimitError`.
- **Dependencies:** RFG-101, DISC-662.
- **Acceptance:**
  - [ ] One probe is open at a time.
  - [ ] Dismiss removes the card from the queue and adds Restore to its cluster row.
  - [ ] Restore puts the card back in the queue on the next load.
  - [ ] A dismissal reason can be recorded. (Not implemented.)
- **Test plan:** component test with a mocked transport for dismiss, restore and the probe toggle; repo test for the dismissal cap mapping to 409.
- **Sources:** repo verified at ada9df66: `apps/web/app/retrieval-forgetting/page.tsx` (lines 155 to 250), `apps/web/src/server/handlers/retrieval-forgetting/route.ts` (`POST` lines 60 to 88).
- **Baseline:** `[x]` implemented: the queue, the probe, dismiss and restore ship.
- **Arabic and RTL:** cue, reason and probe text are rendered as given; the band label is an English word; the row uses flex with `justify-between`, which mirrors.

### RFG-103 Saved audits, the truncation notice and the report copy

- **Parent / sub-features:** RFG-101. Children: none.
- **What it does:** A learner can save the current audit into a history of ten, and the page states how much was scanned, whether the scan was truncated, and what the report advises.
- **Rules and edge cases:**
  1. Save this audit is disabled while a request runs and while no audit is loaded; it posts `{ action: 'save', windowDays }` plus `deckId` when one is chosen, and the route answers 201 with `{ id, atRisk, watch }`.
  2. The save branch recomputes the audit server-side before storing it, so a saved row never reflects a client-supplied summary.
  3. The summary panel shows the report headline, then "<scanned> cards scanned, <clustered> in competing groups, mean risk <n>%", then the advice list, then the caveats list.
  4. When `audit.truncatedScope` is set the page shows a `role="status"` line: "Only the first <scanned> cards were checked. Pick a deck to check the rest."
  5. The Saved audits panel appears only when `history` is non-empty, lists up to 10 rows as "<date>: <n> high, <n> watch, mean <n>%", and has no way to open, compare or delete a saved audit.
  6. The history is re-read on every load, so a save is visible immediately after the automatic re-run that follows it. `[unverified]` because the save branch does not call `load` itself and relies on the `saved` flag only.
  7. Percentages are rounded with `Math.round` on a 0 to 1 value and rendered with a literal `%`, so the digit style does not follow the interface locale.
  8. The page has no empty state for a report with no advice or no caveats; those lists simply render nothing.
- **Data:** `report.headline`, `report.advice[]`, `report.caveats[]`, `audit.scanned`, `audit.clustered`, `audit.meanRisk`, `audit.truncatedScope`, `history[]`.
- **API and events:** `POST /api/retrieval-forgetting` with `action: 'save'`; `listRifAudits(10)` inside the GET.
- **UI:** the summary panel, the truncation status line, the advice and caveat lists, the Saved audits panel.
- **Repo placement:** `apps/web/app/retrieval-forgetting/page.tsx` (the summary and history panels, the save button); `packages/db` `saveRifAudit`, `listRifAudits`.
- **Dependencies:** RFG-101, DISC-662.
- **Acceptance:**
  - [ ] Save is refused while no audit is loaded.
  - [ ] The saved row matches a server-side recomputation.
  - [ ] The truncation line appears only when the scope was truncated.
  - [ ] History shows at most ten rows, newest first.
- **Test plan:** component test with a mocked save response and a canned history; handler test that a save stores the recomputed values, not the client's.
- **Sources:** repo verified at ada9df66: `apps/web/app/retrieval-forgetting/page.tsx` (lines 100 to 110, 158 to 200, 245 to 276), `apps/web/src/server/handlers/retrieval-forgetting/route.ts` (`save` branch lines 61 to 66).
- **Baseline:** `[x]` implemented: saving, history and the truncation notice ship. `[ ]` for opening or deleting a saved audit.
- **Arabic and RTL:** the headline, advice and caveats come from core in English; percentages use Latin digits; the panels mirror through the container.
