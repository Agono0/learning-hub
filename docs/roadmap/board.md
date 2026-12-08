# Roadmap board: every unfinished task, one PR each

Every unfinished feature in this tree, everything not wired, everything that does not work and everything that needs UI, as tasks large enough to be one PR each. Opened 2026-12-04 from the owner's instruction, and built from six area reports read on main the same night.

**The full detail for each area is in the comment below it, in this order:**
1. Reading, ambient and the three bundle costs (17 tasks)
2. Billing, automations, exam surfaces and the security underneath, part 1: automations and billing (`A1`-`A5`, `B1`-`B6`)
3. The same area, part 2: exam, the security-shaped work and the screens (`C1`-`C11`, `D1`-`D4`, `E1`)
4. Focus: sessions, overlays, notes, plan handoff (25 tasks)
5. Capture: share sheet, mail-in, scan, outbox, storage, consent, settings, part 1 (`CAP-1`-`CAP-22`)
6. The same area, part 2: consent, the extension, the settings screen, provenance (`CAP-23`-`CAP-36`)
7. Design, motion and render verification (23 tasks, each labelled broken, missing or unseen)
8. Product areas nobody else is covering (settings, search, page workspace, admin, operator, subscriptions, platform twins, authoring, ink, snapshot, library, print, onboarding)

This body is the index: every task with its id, title, size and dependencies. Each comment carries the same tasks in full: the why with file paths and line numbers, what to change, how it is verified, and what it must not break. When a task becomes a PR, its text moves into the PR body from there, and the box here gets ticked.

**How this board is worked**

- **One task, one PR.** The PR body carries the task's text verbatim, so a reviewer never needs this page to know what was asked, and two tasks cannot collide because each one names its own files.
- **Tick the box when the PR is merged**, not when it opens: `- [x] CAP-18 ... (#2061)`.
- **Merge oldest PR first.** A new PR queues behind anything older that is open and mergeable.
- **Large means one coherent piece of work**, about three files or more, with its own PR. If a task turns out to be one file, fold it into a neighbour rather than opening another PR.
- **Never regenerate a baseline to make a gate pass.** A ratchet row comes down in the PR that fixes its finding. Re-measuring is correct only when the findings it counts are ones that PR actually fixed.
- **The local gate is the gate while CI is paused** (AGENTS.md 15 and 17): `npm run typecheck`, `npm run lint`, `npm run format:check`, and the tests for what changed. Never build locally. A check the box killed is reported as killed, with its peak, never as a pass.
- **Migration numbers are read from `origin/main` immediately before choosing and again at merge.** 621 is claimed by the automation drop path on another branch, and 623/624 are taken. Two branches racing for one number is a merge that looks fine and fails on deploy.
- **Where the spec and the tree disagree, the tree is what is true**, and the spec entry is corrected in the same PR that touches it.
- **A task is done when its screen has been looked at**: 360 and 1280, light and dark, and Arabic at 360. A DOM test is evidence about behaviour, not about layout. Three lanes could not merge tonight for want of a rendered page, and the runner in RV-10 is what makes it cheap.
- **Sizes** describe the PR, not the feature: `S` about a day, `M` two to three days, `L` a week or more or a schema change.

## Start here: the ten things that are worse than unfinished

Each is a screen or a build telling someone something untrue. They are first because a wrong answer costs more than a missing feature.

| # | what | task |
| --- | --- | --- |
| 1 | 19 files on main do not typecheck, one of them the exam packs screen (TS2300). Nothing merges onto a tree that does not compile. | `C1` (exam) |
| 2 | Main is red on `check:design-laws` at `ExamSelfCheck.tsx:72`, which blocks every lane's merge. | `DEF-1` |
| 3 | A held capture is lost on reload, and the share sheet never says how much room it needed. | `CAP-1` |
| 4 | The device queue lives in `localStorage` and dies at 5 MB, with no warning before the device is full. | `CAP-4`, `CAP-5` |
| 5 | "Keep it" on held mail creates no capture: the body is stored and the route only marks the row released. | `CAP-18` |
| 6 | The shipped share target is GET with title/text/url only while the sheet reads mime, file, bytes and app, so a shared photo or PDF lands as text or nothing. | `CAP-9` |
| 7 | `/settings/capture` renders "destinations: 3 remembered, 1 pinned" with the key as the label, and every other string on that page is an English literal. | `CAP-30` |
| 8 | The automation quota's cap fails open when the limit key is missing: the shape the resolver removed by making the key required. | `A1` (automations) |
| 9 | The vault's revocation writes audit rows reporting zero wraps deleted, because no wrap is ever created. A record of a revocation that did not happen is worse than none. | `D1` (security) |
| 10 | The quota branch is 20 commits behind and diverged, so it cannot merge as it stands. | `A1` (automations) |
- [x] C1 (Start here item 1) — cleared by `eb1308ac` (Dec 4, 02:25 UTC), which removed the duplicate import block from the 18 real files. The 19th file the board named, `lib/local-graph-layout.ts`, was a false positive: a duplicate import inside a worker template string, not code.


## What this board corrects

A board that inherits stale numbers is not trustworthy, so these are stated with where they came from. Most were quoted at the owner tonight and are wrong.

1. **Reading is not "37 modules with no reader".** The studio wired them: 85 of 85 have a reader path. The real gap is 371 exports with no caller, and 651 of the reading spec's 1,139 rule ids in no source file at all.
2. **The English catalog cost is a named chain, not a suspicion.** `app-translator` passes `undefined` into `createTranslator`'s default, the registry imports `en`, `en` spreads `LANE_EN`, `lanes/index` assigns `LANE_EN_MAPS`, and `en-lanes.ts` is a generated static import of 194 lane files totalling 1,093,848 bytes. The Arabic half was split months ago and the English half never was, and both waived routes in the route-bytes baseline name this split as their own removal condition.
3. **zod is 257.6 KB of 443.3 KB in locale tables**, 64 files, Czech strings visible in the minified output, and no import path avoids them, `zod/mini` and `zod/v4/core` included. What is still unmeasured is a real Next build, so BUNDLE-1 is a measurement with an exact probe and the fix follows it.
4. **`docs/wiring-backlog.md` line 16 is stale**: `plans/enforce.ts` is wired now.
5. **The spec 24 anchor is stale in every header of that area.**
6. **Focus rooms are not absent.** A room client exists at `/rooms/[code]` with seats, a queue and chat, and the room object in the worker owns an authoritative shared timer. What is missing is the bridge: the client never reads `room.timer` and no session ever joins a room. An earlier reading that "no room exists" was wrong, and repeating it would cost someone a week rebuilding a room that is already there.
7. **The spec baselines are stale in both directions.** Several things the spec calls unbuilt are built now (the wrap-up panel, the note panel, the notes list), and two are stale the other way. Where they disagree, the tree wins.
8. **Capture is 23 modules with no reader, not 24**: the quoted 24 came from counting the directory as one module. That domain also carries six stale spec baselines, including a settings section claimed in `CaptureMailPanel.tsx` that does not exist, and caps claimed absent that do exist.
9. **Focus is 27 of 73 modules with no reader**, measured today with the callers script, not the backlog's older number.
10. **Almost nothing has been looked at.** `scripts/ux-shots.mjs` audits 19 routes; the route-bytes baseline measures 253; `LIGHT_PAGES` on main is four names (`dashboard`, `review`, `settings`, `decks`). So 15 of the 19 audited routes have never been shot in light mode, and 234 routes are in no shot list at all.

## The task index

156 tasks in six areas. Ids are unique across the whole board: section 1 uses `BUNDLE-`, `READ-`, `AMB-`; section 2 keeps its own bare `A1`-`E1`, which are its automations, billing, exam, security and screens groups in that order; section 3 uses `F`; section 4 uses `CAP-`; section 5 uses `DT-`, `MO-`, `RV-`; the product areas use `DEF-`, `SET-`, `SRCH-`, `PAGE-`, `WS-`, `OPS-`, `SUB-`, `PLAT-`, `LEARN-`, `INK-`, `SNAP-`, `LIB-`, `PRINT-`, `ONB-`, `AUDIO-`, `CONV-`, `MOTION-`. Labels `[broken]`, `[missing]`, `[unseen]` are section 5's own reading of the three kinds.

### Reading, ambient and the three bundle costs (17 tasks)

| id | task | size | depends on |
| --- | --- | --- | --- |
| BUNDLE-1 | Measure what `zod` actually ships before anyone changes an import | S | — |
| BUNDLE-2 | A route carries the catalog lanes it renders, not all 194 | L, and it splits into three PRs: (a) `ensureLanes` + the eager core + the lane gate, with no surface changed (no byte change, all gates green); (b) the reading surface's lane manifest and hook; (c) `/scene` and the remaining surfaces, then the two baseline entries deleted | The lane gate (step 4) must land before the split, or the split ships visible keys. BUNDLE-4 and BUNDLE-5 measure on the same instrument and should not be rebaselined in the same PR. |
| BUNDLE-3 | Delete the 56 namespace exports in the core barrel that nothing outside core uses | M | — |
| BUNDLE-4 | The shell imports the barrel for a symbol it never uses | S | — |
| BUNDLE-5 | Get `zod` out of the five client routes that reach it - done 2026-12-08 in #7391, see the area note (the five libs are clean; the ratchet it left behind was counting type-only clauses) | M | BUNDLE-1 (the number decides whether this is worth doing at all). |
| READ-1 | The reading studio and the reader tools have no way in | S | READ-2 if the link labels are to be translated at the same time. |
| READ-2 | The reading surface types its copy in English | M | — |
| READ-3 | 651 of the reading spec's 1,139 rule ids appear in no source file | L overall, S-to-M per spec file | — |
| READ-4 | The reading surface is reachable but 371 of its exports are never called | L, and it splits per module group | — |
| READ-5 | A reader's lists, tabs and pairs live in nine localStorage keys nothing can export or reset | M | — |
| READ-6 | No reading or ambient route is in any shot list, and the sweep keeps no record | M | — |
| AMB-1 | The motion law is in core and the app animates from somewhere else | M | — |
| AMB-2 | "One session, three shells" has no surface at all | M-L depending on how much of the shortcut sheet exists | — |
| AMB-3 | The four ambient modules left over from #2008 | S-M | — |
| AMB-4 | The ambient screen's failure and edge states have specs and no surface | L overall, S-M per group | READ-6 for the baseline. BUNDLE-2 if the copy lands in lanes. |
| AMB-5 | `/scene` types two strings in English and has no empty state worth seeing | S | READ-6 for the shot. |
| AMB-6 | `/scene` is the heaviest route in the app, and the ambient components are why | M | BUNDLE-3 first if it lands - both change the same bytes, and measuring one change at a time is the only way to attribute the drop. |

### Billing, automations, exam surfaces, and the security underneath (27 tasks)

| id | task | size | depends on |
| --- | --- | --- | --- |
| A1 | The monthly run quota is built and never lands, and its one hole makes the cap fail open | One PR, mostly rebase plus the two fixes | — |
| A2 | The run count does not count what the spec says it counts | One PR, small and testable | A1 (the quota reads this number). |
| A3 | Nobody can see automation usage, the drops, or the reset date | One PR for the route plus the panel, one for the notification if you keep it separate | A1 (table and resolver), A2 (the number it prints). |
| A4 | The plan's automation count limit is never checked, so a plan limit is decorative | One small PR | — |
| A5 | The bus runtime attributes every automation event to one workspace called `local` | One PR | A1 if you touch the same dispatch signatures in the same week; otherwise independent. |
| B1 | The seller block has no form, so no invoice can be numbered | One small PR | — |
| B2 | Invoices are rows, not documents, and there is no mail path at all | Two PRs: document rendering, then archive and delivery honesty | B1 (an invoice with no seller block cannot be issued, so you cannot test a document |
| B3 | Money marks accept a session cookie as proof of identity | One PR | — |
| B4 | Two modules answer "how long do we keep this invoice", with different answers | One small PR | — |
| B5 | The other half of the billing spec has no prerequisite in this tree: decide it once, in writing | One doc PR plus, if approved, one migration PR and one wiring PR per module group | The owner's decision on the subscription row. This is the one task in this section |
| B6 | Usage and limits have routes and no screen, and the over-limit refusal has no state | One PR for the usage section, one for the orphan plan routes | A1 and A3 for the automation meter to have anything true to show. |
| C1 | `/exam-sim/packs` does not compile, and 18 other files do not either | One PR, mechanical | — |
| C2 | Exam statistics and analytics: 8 of 15 rules have no code | Two PRs: the core numbers, then the route and screen | — |
| C3 | Exam notifications and reminders: 14 of 21 rules have no code | Two PRs | — |
| C4 | Grading disputes, regrade and appeals: 11 of 15 rules have no code | Two PRs: schema and rules, then surfaces | C10 (results) for where a decided dispute appears; agree the score shape first. |
| C5 | Oral and practical exams: 15 of 24 rules have no code | Three PRs at least (rubric core, sitting, grading) | C4 if the grader surface is shared with disputes; otherwise independent. |
| C6 | Import, export, exchange and templates: 8 of 11, 11 of 14, 14 of 20 rules have no code | One PR per direction (import, export, templates, exchange) | C1 (the packs screen must compile before you add to that area). |
| C7 | Integrity and proctoring: 11 of 19 rules have no code | Two PRs | C4 if the teacher surface is shared. |
| C8 | Teacher board, class analytics, peer practice: 16 of 21, 17 of 21, 11 of 15 rules have no code | Two PRs (board, analytics), a third for peer practice | The capability decision in D3: the board is a capability-gated route, so decide the |
| C9 | Practice modes, session recovery and portability: 18 of 24, 10 of 15, 13 of 15 rules have no code | Two PRs | C1 for the packs route; C6 for the export half. |
| C10 | Results, certificates and print: 14 of 16 and 12 of 13 rules have no code | Two PRs | C4 if a disputed score must be marked on the result page. |
| C11 | The profile duplication rule exists twice, once in core and once in the repo | One small PR | — |
| D1 | The vault epoch revokes nothing: no wrap is ever written, no content carries an epoch | Three PRs: wraps written, content epoch, read enforcement | The vault write path owner: whoever owns `private-vault-controller.ts` must agree where |
| D2 | The owner cannot see the epoch, the wraps, or the device that never came back | One PR | D1 (otherwise the section is empty on every install, which is a worse state than not |
| D3 | An API key's scopes bound nothing, and the capability names do not line up with them | Two PRs: the vocabulary and the mapping, then enforcement route by route | — |
| D4 | Workspace personal access tokens: rules with no table, no route, no screen | Small (delete) or two PRs (build) | D3, because if a token is a key then it must be bounded the same way. |
| E1 | No studio screen has ever been shot at 360, and the shot helper has no phone look | One PR, mechanical, but expect it to find real layout bugs in the billing table and the exam | C1 for the packs screen. |

### Focus: sessions, overlays, notes, plan handoff (25 tasks)

| id | task | size | depends on |
| --- | --- | --- | --- |
| F1 | One start control: pressing Start never runs the session lifecycle | S, one PR | — |
| F2 | One length: the summary's length and the timer's length are two different numbers | S, one PR, can land with F1 | F1 (both touch the same start path). Size. S, one PR, can land with F1. |
| F3 | The wrap-up tells the truth about interruptions, including how many today | M, one PR (repo function + route field + panel + tests) | — |
| F4 | An interrupted session offers its remaining minutes, defaulting to no | S | F3 (same branch, same data). Size. S. |
| F5 | Discard must know about a room and a strict lock | S | F1 (same component, same start/end path). Size. S. |
| F6 | Attach a note to its subject, and thread the subject through the session | M, one PR | — |
| F7 | The break offers the movement prompt the user opted into | M (copy is the bulk), one PR | — |
| F8 | Notes that survive offline | L, one PR, or two (store, then list surfacing) | — |
| F9 | Notes on a shared or borrowed device are session-scoped and cleared | M | F8 (same store). Size. M. |
| F10 | A restored session says so on its record and in the wrap-up | M | — |
| F11 | A start that fails says why, and offers a retry | M | F1. Size. M. |
| F12 | The weekly review | M | — |
| F13 | The plan link: a migration that carries block state, and a replace that does not wipe it | M, one PR | — |
| F14 | Start a session from a plan block | L, one PR | F13. Size. L, one PR. |
| F15 | The session writes itself back to the block, once | L | F13, F14. Size. L. |
| F16 | The plan strip on the focus screen | M | F13 (for `status`). Size. M. |
| F17 | Plan changes during a session, applied quietly | M | F16. Size. M. |
| F18 | A suggestion when the day has no block | M | F16 for placement (or place it in the summary). Size. M. |
| F19 | Planned versus done, the week view | M | F13, F15. Size. M. |
| F20 | Paired sessions: two people, one start moment | L, several PRs | A deployed realtime endpoint (prerequisite, not a task here). Size. L, several PRs. |
| F21 | A room should be a session | L, several PRs | The deployed worker (same prerequisite as F20). Size. L, several PRs. |
| F22 | Moving a running session to another device | L | Sync transport (prerequisite). Size. L. |
| F23 | Shoot the session states at 390 and in Arabic, then fix what the shots show | M for the spec, plus follow-ups | F1, F2, F3, F10 (the states are being changed). Size. M for the spec, plus follow-ups. |
| F24 | The start screen at 390: one primary action, no overflow | M | F1, F2, F23. Size. M. |
| F25 | The empty and broken states nobody has rendered | S | F16, F17, F10. Size. S. |

### Capture: share sheet, mail-in, scan, outbox, storage, consent, settings (36 tasks)

| id | task | size | depends on |
| --- | --- | --- | --- |
| CAP-1 | broken: a held capture is lost on reload, and the share sheet never says how much room it needed (CRL-005) | M, one PR (store + page + worker message + two tests) | — |
| CAP-2 | missing: a capture made offline on one account drains under the next account (SWK-002, CAP-007) | M, one PR | CAP-1 for the held record shape. |
| CAP-3 | broken: the queue console is a demo that writes to a second queue nothing else uses (CST-007, CRL-007, OFL-008) | M, one PR | CAP-1 (held rows) if the console shows held items; CAP-2 for the account id. |
| CAP-4 | missing: the queue lives in `localStorage` and dies at 5 MB, not in the local database (CAP-004, CRL-007) | L, one PR, and it should land before CAP-3's UI is called finished | CAP-1, CAP-3. This is the largest single item in the section. |
| CAP-5 | missing: no storage warning before the device is full (OFL-002, CRL-005 rule 4) | S, one PR | CAP-30 for the row model; CAP-1 for the freed-bytes wording. |
| CAP-6 | missing: nothing reconciles after a long offline period (CRL-008) | M, one PR | CAP-4. |
| CAP-7 | broken: the capture write path has no transaction, and CRL-002's module must not be wired to fake one (CRL-002) | M, one PR | — |
| CAP-8 | missing: no queue table and no retry route on the server (CRL-007) | L with (a), S with (b) | CAP-4 (client queue first). |
| CAP-9 | broken: the installed app cannot receive a file, and the manifest does not pass the fields the sheet reads (SHR-001, SNB-001) | M, one PR | — |
| CAP-10 | missing: the share handoff container is `localStorage`, not the bounded platform container (SHR-003) | M, one PR, can ship with CAP-4 | CAP-4 (same IndexedDB setup). |
| CAP-11 | gap: a queued or failed share never notifies, and the sheet's own privacy rules are unrendered (SHR-009, CST-008) | M, one PR | The notification permission plumbing in `apps/web/src/platform/permissions.ts`; nothing else. |
| CAP-12 | missing: a share that fails is retried three times by rules with no scheduler (SHR-010) | M, one PR | CAP-1, CAP-4. |
| CAP-13 | missing: there is no mobile capture sheet for a screen reader to announce (CAX-007, `a11y/sheet.ts`) | S, one PR | — |
| CAP-14 | missing: there is no camera scan of a code, only a paste box (QRS-001, QRS-002, CAP-011) | L, one PR | CAP-1/CAP-4 for the outbox path. |
| CAP-15 | missing: no scan history, no QR creation, no barcode note, no contact capture (QRS-003 to QRS-008) | M each; four PRs, or two if history and fixtures ship with CAP-14 | CAP-14. |
| CAP-16 | broken: the camera scan loses the image, drops the client id and posts one capture per page (OCR-001, CRL-001, OCR-004) | L, one PR for 1, 2, 5; a second for 3 and 4 | CAP-1, CAP-4, CAP-9 (if attachments reuse the share container). |
| CAP-17 | missing: scan defaults are per-scan toggles that forget (CST-006, `scan-defaults.ts`) | M, one PR | CAP-30. |
| CAP-18 | broken: "Keep it" on held mail keeps nothing (CST-005 rule 3, EML-004) | S, one PR | — |
| CAP-19 | missing: mail-in cannot be reached from the internet, and nothing in the app says so (EML-001, EML-004) | S in code, plus an infrastructure step that is not code | — |
| CAP-20 | broken: an alias cannot carry its destination, and the receiver drops the one it has (WFD-007 rule 2) | M, one PR | — |
| CAP-21 | missing: nobody is told when mail is held (EML-004 rule 4, CST-008) | S, one PR | CAP-11, CAP-23. |
| CAP-22 | gap: the address panel never says the thing that matters about the address (EML-001 rule 5, rule 6) | S, one PR | — |
| CAP-23 | missing: no consent step for the microphone, the camera or the clipboard outside dictation (CAP-008) | M, one PR | CAP-14 for the camera half. |
| CAP-24 | missing: a capture never notifies, including the failures the console is supposed to explain (CST-008) | M, one PR | CAP-3 (the console is where the record lives), CAP-11 (the send path). |
| CAP-25 | broken: the extension asks for every site at install and has no options page at all (CPA-001, CST-009) | L, one PR, and it is the largest remaining piece of the extension | CAP-26. |
| CAP-26 | missing: no access request, no denial memory, no capability rows (CPA-002, CPA-004, CPA-008) | M, one PR | CAP-25 for the popup and the manifest. |
| CAP-27 | missing: a private window is captured as if it were not (CPA-005) | M, one PR | CAP-25. |
| CAP-28 | gap: the extension's own words are English literals in a product that ships Arabic (CST-009, CAX-002) | M, one PR | CAP-25. |
| CAP-29 | gap: the blocked page and the lock are the extension's real surface and neither has been looked at (17.73, 17.74) | M, one PR (harness) plus the defects it finds | CAP-25, CAP-28. |
| CAP-30 | broken: the settings home shows two rows, labels them with their keys, and is English-only (CST-001) | M, one PR | — |
| CAP-31 | missing: per-surface default mode and preview (CST-004, `surface-defaults.ts`) | M, one PR | CAP-30. |
| CAP-32 | missing: audio retention and audio's share of storage (VOX-003, `audio-retention.ts`) | M, one PR | CAP-30. |
| CAP-33 | missing: capture settings cannot be exported or imported on their own (CST-010, `settings-transfer.ts`) | M, one PR | CAP-30. |
| CAP-34 | missing: a guest or a kiosk on a shared device has no capture rules (CAP-007, `shared-device.ts`) | M, one PR | CAP-2. |
| CAP-35 | missing: an item does not say where it came from, and an export does not carry it (CAP-005, `provenance.ts`) | M, one PR | CAP-20 for the mail half. |
| CAP-36 | gap: none of the four capture screens has ever been rendered (17.03, 17.07, 17.34, 17.65) | M, one PR | CAP-30 for the settings page's keys; the rest can be shot as they are and fixed in place. |

### Capture: what traces, and what is still open

Checked against `origin/main` at `67c2691b` (2026-12-08 08:15 EET), not against the counts in the
2026-12-04 reports. Thirty-four of the thirty-six trace to the file that does the work and the test
that tests it. Two are open, each saying what was looked for and what was found.

Nothing here was measured by running a gate. Every line below is read from the tree: a file that
exists, the symbol in it, and a test file whose test names assert that behaviour. The gates that
measure this section are reported as read-not-run, not as green.

- [x] CAP-1 - `apps/web/src/lib/capture-outbox-store.ts:161-271`: the held row carries `neededBytes`,
  `availableBytes` and `freedBytes`, `guardCapture` runs before the write, the offline cache is
  cleared once and the guard re-run, and `retryHeld` re-runs the write; `apps/web/public/sw.js`
  answers the `lh-cache-bytes` message; `apps/web/app/capture/share/page.tsx` renders the held row
  with both numbers, Copy and Retry (`heldNumbers`, line 264). Tests:
  `apps/web/tests/capture-outbox-held.test.ts` (8), `apps/web/tests/dom/capture-share-held.test.tsx`.
  The held-row picture the task also asks for is CAP-36's open item, not a second one.
- [x] CAP-2 - `apps/web/src/lib/capture-outbox-store.ts`: `currentOutboxAccount()` reads the
  principal (`local` only as the anonymous fallback), `drainOutbox` takes an account id and leaves
  other accounts' rows, and sign-out removes `CAPTURE_SIGNOUT_KEYS` plus that account's rows,
  naming the guest items. Test: `apps/web/tests/capture-outbox-account.test.ts` (7).
- [x] CAP-3 - `apps/web/src/components/capture/CaptureQueuePanel.tsx` is rebuilt over
  `localOutboxStore.list()` and `.held()`, with `consoleRow`, `retrySelection` (50 cap), `discard`
  and `parkedReason` wired and the counts row from `queueCounts`. Tests:
  `apps/web/tests/capture-queue-console-map.test.ts`, `apps/web/tests/dom/capture-queue-panel.test.tsx`.
- [x] CAP-4 - `apps/web/src/lib/capture-outbox-idb.ts`: IndexedDB `outbox` and `share_handoff`
  stores, oldest first on `queuedAt`, the legacy `lh.capture.outbox.v1` rows migrated on first read
  and the key deleted, localStorage kept only as the no-IndexedDB fallback. Test:
  `apps/web/tests/capture-outbox-idb.test.ts` (8).
- [x] CAP-5 - the storage row on `/settings/capture` reads `assessQuota` (thresholds in
  `packages/core/src/platform-storage/quota.ts`, not hardcoded in the component), warns above 80%,
  links to the offline-cache clear and reports the freed bytes. Test:
  `apps/web/tests/dom/capture-settings-storage.test.tsx` (5, including 79% and 81%).
- [x] CAP-6 - `apps/web/app/capture/share/page.tsx:117-156` reconciles a drain that follows a gap
  over an hour, sends an item whose destination is gone to the inbox and prints the four counts once.
  Tests: `apps/web/tests/capture-reconcile.test.ts`, `apps/web/tests/dom/capture-share-reconcile.test.tsx`.
- [x] CAP-7 - the item, the loss columns and the idempotency record commit together in
  `apps/web/src/server/handlers/hud/capture/route.ts:230`, and the link route stores nothing and says
  why in its header. The fault injection is
  `apps/web/tests/capture-reliability-api.test.ts:193` (a trigger that aborts the record write leaves
  zero items and no idempotency record).
- [x] CAP-8 - option (a) was taken: `packages/db/src/migrations/629-capture-queue.ts`,
  `apps/web/app/api/capture/queue/route.ts` and `.../queue/retry/route.ts`, with the retry moving an
  item to the front. Tests: `apps/web/tests/capture-queue-retry-api.test.ts`,
  `apps/web/tests/capture-queue-api.test.ts`.
- [x] CAP-9 - `apps/web/public/manifest.webmanifest` declares the share target as POST,
  `multipart/form-data`, with a `file` param and the MIME list; `apps/web/app/capture/share-target/route.ts`
  stores the payload and redirects with a handoff id; the GET path still works; the shortcut points
  at `/capture/share`. Test: `apps/web/tests/capture-share-target-route.test.ts` (7).
- [x] CAP-10 - `apps/web/src/lib/share-handoff-idb.ts` moves the payload bodies into the same
  IndexedDB database under `share_handoff`, keeps the index in localStorage as a pointer list and
  enforces the 20 MB total with the refused count. Tests:
  `apps/web/tests/capture-share-handoff.test.ts`, `apps/web/tests/dom/capture-share-handoff-drain.test.tsx`.
- [x] CAP-11 - `apps/web/src/lib/share-attachment.ts:20,76` sends `waitingNotification` and the
  failure line; `/inbox` is in `NOTIFICATION_ROUTES` in `apps/web/public/sw.js:37-50` and
  `capture_waiting: '/inbox'` is in `packages/core/src/notification-center/gate.ts`. Test:
  `apps/web/tests/sw-notification-capture.test.ts` (7, including "never carries the capture text").
- [x] CAP-12 - `apps/web/src/lib/share-retry-schedule.ts` runs the 2 s, 8 s and 30 s budget, stores
  `nextAttemptAt` on the row (read by `capture-outbox-store.ts:33`) and keeps the payload for
  `SHARE_FAILED_KEEP_DAYS`. Test: `apps/web/tests/capture-outbox-retry-rules.test.ts`.
- [x] CAP-13 - `/capture/share` has one `h1`, the panel titles demoted to `h2`, a polite live region
  carrying the arriving count (`apps/web/app/capture/share/page.tsx:296`) and controls named as
  actions. Test: `apps/web/tests/dom/capture-share-sheet-a11y.test.tsx`.
- [x] CAP-14 - `apps/web/src/components/capture/CodeScanPanel.tsx` opens the rear camera with
  `getUserMedia`, decodes with `BarcodeDetector`, renders `decodeQr`'s answer and `classifyScan`'s
  warnings, saves through `scanToCapture` with `scanProvenance`, keeps manual entry, and says in one
  line when the browser has no detector. Test: `apps/web/tests/dom/capture-scan-decode.test.tsx`.
- [x] CAP-15 - `ScanExtrasPanel.tsx` (history with one clear button, secrets never kept, ISBN to a
  note with no lookup fetched) and `QrCreatePanel.tsx` (on-device encode, size and level named).
  Test: `apps/web/tests/dom/capture-scan-extras.test.tsx`.
- [x] CAP-16 - `apps/web/src/components/capture/intake/CameraScanPanel.tsx` queues each page to the
  outbox before sending (line 379), reports one batch line, and opens a live camera behind
  `permissionPrompt`, with `framingGuide` as the overlay and the file-import fallback on denial
  (lines 243-248). Test: `apps/web/tests/capture-scan-batch.test.ts`.
- [x] CAP-17 - the Scanning section on `/settings/capture` uses `scan-defaults.ts` (`tryOrder`,
  `handwritingDefault`, the locked keep-image switch, the pack size). Tests:
  `apps/web/tests/dom/capture-settings-scan.test.tsx`, `apps/web/tests/dom/capture-camera-defaults.test.tsx`.
- [x] CAP-18 - `apps/web/src/server/handlers/capture/mail/settings/route.ts:317-345`: `release-held`
  creates the capture through `createQuickCaptureOnce` with `clientId: mail-release:<heldId>`,
  records the message row with the capture id, marks the row released and answers with the id; a row
  with no stored body is refused `409 body_missing` and left in place. Tests:
  `apps/web/tests/capture-mail-settings-api.test.ts`, `apps/web/tests/dom/capture-mail-panel.test.tsx`.
- [x] CAP-19 - `packages/core/src/capture/mail-live.ts` is the one helper both the receiver and the
  settings GET read (`route.ts:197`), the panel says mail-in is off instead of offering an address to
  copy (`CaptureMailPanel.tsx:289`), and `.env.example:32-38` documents the flag and the shared
  secret. Test: `apps/web/tests/capture-mail-inbound-api.test.ts`.
- [x] CAP-20 - `add-alias` accepts and stores `destinationId` and tags (route schema, lines 55-62),
  the receiver files by `filing.destinationId` and names the deck
  (`handlers/capture/mail/inbound/route.ts:340-342`), and the alias row shows both. Test:
  `apps/web/tests/capture-mail-settings-api.test.ts` ("stores the destination and tags, and refuses a
  deck that does not exist").
- [x] CAP-21 - `allowListNotice` is called at the hold path with `recordNotified`
  (`handlers/capture/mail/inbound/route.ts:325-331`) and the cadence is the digest; migration
  `631-capture-mail-notified.ts` holds the per-address time. Test:
  `packages/core/tests/capture-held-notice.test.ts`.
- [x] CAP-22 - `CaptureMailPanel.tsx:313` renders `capture.mail.addressWarning` under the masked
  address, `:321` renders a rotating address with its expiry, and a domain rule's count carries its
  sender addresses (`ruleRow`, settings route lines 128-133). Test:
  `apps/web/tests/dom/capture-mail-panel.test.tsx`.
- [x] CAP-23 - `apps/web/src/lib/capture-consent-store.ts` holds the three prompts and the revoked
  path; the microphone prompt sits before the first `getUserMedia` in `VoiceCapturePanel`, the camera
  prompt before the scan view's, and a paste button is the only clipboard reader. Test:
  `apps/web/tests/dom/capture-consent-prompts.test.tsx` (5).
- [x] CAP-24 - `apps/web/src/lib/capture-notify.ts` decides with `shouldNotify`, one notice per
  failed item (not per retry), the daily digest and the notification centre's quiet hours, and the
  settings row carries `notificationsOff`'s consequence line. Test: `apps/web/tests/capture-notify.test.ts` (8).
- [x] CAP-25 - the manifest moves `<all_urls>` to `optional_host_permissions`, keeps loopback, and
  declares `options_page: options.html`; the options page runs `accessModes`, `allowList`,
  `wideningConfirmation`, `shortcutEdit` and `versionState`. Test:
  `apps/extension/tests/options-page.test.ts` (5).
- [x] CAP-26 - the popup explains access before the browser prompt and requests one origin from that
  click (`apps/extension/src/site-access.ts:144,233`), remembers a second denial for 30 days, and
  shows the capability rows; `apps/extension/src/audit-doc.ts` generates
  `docs/security/capture-capability-audit.md`. Test: `apps/extension/tests/capability-audit-doc.test.ts` (5).
- [x] CAP-27 - migration `640-capture-private-context.ts`, `markPrivate` on the extension's capture
  path, the sync refusal, the badge and the export switch. Tests:
  `apps/extension/tests/private-capture.test.ts`, `apps/web/tests/capture-private-context-api.test.ts`,
  `apps/web/tests/dom/capture-private-badge.test.tsx`.
- [x] CAP-28 - the extension reads the app's catalogs (`packages/core/src/i18n/catalogs/lanes/a16-extension-screens.ts`
  and `.ar.ts`, 92 keys each) with the browser locale and the account setting as the override. Test:
  `apps/extension/tests/i18n-catalog.test.ts` (same keys both languages, every asked key resolves, no
  key reads back as itself).
- [ ] CAP-29 - the harness landed and the shots exist: `apps/extension/render/shoot-extension.mjs`,
  and 16 images in `docs/assets/screenshots/extension/` (popup and blocked page, 390 and 1280, light
  and dark, English and Arabic). Both defects those images show were fixed after they were taken, so
  the images are stale rather than showing the current popup: the "save page" card's blank heading
  (`apps/extension/src/popup.html:316` carries the key, both catalogs hold it, `popup.ts:39` localizes
  on load, and `apps/extension/tests/i18n-catalog.test.ts:88` fails when a key a page asks for stops
  resolving) and the fixed 320 width at 390 (`popup.html:66-72` grows the column above a 360 px
  viewport). The key family behind that heading is #6910. `docs/render-verdicts/capture.md` records
  the row as "rendered, images stale". The box
  stays empty until a re-shoot matches the tree, and that re-shoot rides the next release build
  (`node apps/extension/build.mjs`, then `node apps/extension/render/shoot-extension.mjs`).
- [x] CAP-30 - every row on `/settings/capture` has a catalog label and a consequence line, no key is
  rendered as text, and the page reads in Arabic. Tests:
  `apps/web/tests/dom/capture-settings-sections.test.tsx` ("renders no raw catalog key anywhere on the
  screen"), `apps/web/tests/dom/capture-i18n-ar.test.tsx`.
- [x] CAP-31 - `apps/web/src/components/capture/settings/DefaultsSection.tsx` (mounted at
  `CaptureSettingsPanel.tsx:615`) sets a default per surface through `setDefault`, and
  `CaptureClipStudio.tsx` takes a mode. Test: `apps/web/tests/dom/capture-settings-sections.test.tsx`
  ("a surface default is stored for that surface only").
- [x] CAP-32 - `apps/web/src/components/capture/settings/AudioSection.tsx:56-63` runs
  `runRetentionPass` with the stored choice, and `audio-ledger.ts:168` keeps the monthly summary; the
  total, the per-note size and a delete that keeps the transcript are on the same screen. Test:
  `apps/web/tests/dom/capture-settings-sections.test.tsx`. The pass runs when the settings screen
  opens with a choice set, not on a timer.
- [x] CAP-33 - `handlers/capture/settings/export/route.ts` and `.../import/route.ts` with
  `settings/TransferSection.tsx` (mounted at `CaptureSettingsPanel.tsx:627`). Test:
  `apps/web/tests/capture-settings-transfer-api.test.ts` (7, including "never the address, an alias or
  a sender" and "previews what would change and changes nothing").
- [x] CAP-34 - `shared-device.ts` gates the capture surfaces and marks guest items, the kiosk flag is
  the launch address (`?kiosk=1`, read by `apps/web/src/lib/capture-session.ts`), a guest is offered
  no deck, and the sign-in screen states both rules. Tests:
  `apps/web/tests/dom/capture-shared-device.test.tsx`, `apps/web/tests/dom/capture-kiosk-switch.test.tsx`.
- [x] CAP-35 - migration `641-capture-provenance.ts` with `surface`, `source_app`, `sender_address`
  and `captured_at`, written once on the share and mail paths, shown by
  `apps/web/src/components/capture/ProvenanceRow.tsx` and carried in the export metadata. Tests:
  `apps/web/tests/capture-provenance-api.test.ts` (4), `apps/web/tests/dom/capture-provenance-row.test.tsx`.
- [ ] CAP-36 - three of the four screens were rendered and 24 images are kept in
  `docs/assets/screenshots/capture/` (share with a waiting and two failed items, settings loaded, no
  address, held mail and rotated, and the queue console; 390 and 1280, light and dark, English and
  Arabic). The five states that were missing are in the preset now, reached by acting rather than
  only declared: `share-held`, `share-scan`, `share-offline`, `ingest-camera` and `ingest-pages` per
  language in `apps/web/render-preview/presets.mjs`, each pressed into place (Save on a device with
  no room, Save with the capture request failing, the Scan tab with a code typed into it, a file
  picked in the camera panel) and each with a probe that fails the shot when the state was not
  reached. What keeps this box empty is that none of the five has been run: `/ingest` and those three
  share states have no image, so no verdict is claimed for them. One run of the capture preset
  produces them, and that run is what closes this box.

### Design, motion and render verification (23 tasks)

| id | task | size | depends on |
| --- | --- | --- | --- |
| DT-1 | The Complex Problem Solving studio paints light in light mode [broken] | one PR, mechanical but long; ~1.5 hours of reading plus the gate | — |
| DT-2 | The template renderer stops painting dark cards on light pages [broken] | one PR | — |
| DT-3 | The three HUDs answer to the theme [broken] | one PR | — |
| DT-4 | The template studio's four panels paint light [broken] | one PR | — |
| DT-5 | The dashboard shell and the planner paint light [broken] | one PR | — |
| DT-6 | The learning-method routes paint light (18 pages, 47 sites) [broken] | one PR for the code, one for the shots if the PR gets large | — |
| DT-7 | The focus, reading, analytics and settings pages paint light (6 pages, 16 sites) [broken] | one PR | — |
| DT-8 | The reading panels paint light (11 files, 17 sites) [broken] | one PR | RV-2 if the panels are behind tabs and you want one shot per state; otherwise the |
| DT-9 | The nineteen single-use files paint light (21 sites) [broken] | one PR | DT-1 to DT-8 for the "baseline is empty" ending; the file itself is independent. |
| MO-1 | The motion report tells the truth about the 26 ids it calls unrendered [broken] | one PR | — |
| MO-2 | The six ids that claim a render site they do not have [broken] | one PR for ingest/pretest, one for the `gsap.reveal` registration and the blueprint rows | MO-1 (the audit rule and the three-bucket report). |
| MO-3 | The motion law has no gate for its own numbers [missing] | one PR | — |
| RV-1 | One sweep that covers every route, at 360 and 1280, in both themes [missing] | one PR for the sweep and the manifest; expect the first full run to take a while (258 | — |
| RV-2 | The states the sweep cannot reach: tabs, empty, error, e-ink, reduced motion, Arabic, dynamic routes [missing] | two PRs: the mechanism, then the first pass of states over the ten routes that matter most | RV-1. |
| RV-3 | The settings cluster, 30 routes, shot and judged at 360 and 1280 in both themes [unseen] | one PR, and it is mostly looking | RV-1 (and RV-2 for the sections behind a tab: `/settings` itself renders sections |
| RV-4 | The courses and reading clusters, 44 routes [unseen] | two PRs (courses, reading), or one with the verdict table split in two | RV-1, RV-2. |
| RV-5 | The exam, practice and public-share clusters, 27 routes [unseen] | two PRs | RV-1, RV-2 (fixtures for the token routes). |
| RV-6 | The system, admin and diagnostics clusters, 41 routes [unseen] | two PRs | RV-1. |
| RV-7 | The canvas, 3D and world cluster, 18 routes [unseen] | one PR | RV-1, RV-2. |
| RV-8 | The learning-method long tail, 80 routes [unseen] | four PRs of about 20 routes each | RV-1. Overlaps DT-6: the 18 method pages in DT-6 are 18 of these 80, so land DT-6 |
| RV-9 | A render job that runs in CI and keeps the pictures [missing] | two PRs: the job plus artifact, then the baseline and the manifest check | RV-1 (the sweep and the manifest). |
| RV-10 | One runner for the component harness, and the four entries that never shoot 360 [missing] | one PR | — |

### Product areas nobody else is covering (28 tasks)

| id | task | size | area |
| --- | --- | --- | --- |
| SET-1 | The settings registry becomes the only source, and every row explains itself. | L | Settings |
| SET-2 | The state rules: apply, announce, depend, restore, revert, sync, wording. | L | Settings |
| SET-3 | Simple mode and the form rules. | L | Settings |
| SET-4 | The settings that exist only as spec text. | M | Settings |
| SRCH-1 | One search that covers documents, highlights, ink, attached-file text and the states. | L | Search |
| PAGE-1 | The editor: clipboard, paste, autoformat, preferences, and the bidi set. | L | Page workspace |
| PAGE-2 | The page shell: tree, bulk actions, change summary, history, links, footnotes, note surgery. | L | Page workspace |
| WS-1 | Workspace rules the settings and admin screens should read. | L | Workspaces and administration |
| WS-2 | Admin operations: backups, duplication, invitations, limits, offboarding, runbooks, support actions, sign-in history, retention. | L | Workspaces and administration |
| OPS-1 | The operator console, and the rules it must not break. | L | Operator and support surfaces |
| SUB-1 | A subscription row with a period end and a renewal date. | L | Subscriptions and period ends |
| PLAT-1 | One host and origin guard. | S | Platform twins and the host guard |
| PLAT-2 | The spec-25 twins. | L | Platform twins and the host guard |
| LEARN-1 | Courses, terms, databases, exam profiles and planner reminders. | L | Learning content and authoring |
| LEARN-2 | Authoring that has no surface at all. | M | Learning content and authoring |
| INK-1 | The pen: pressure, hover, shapes, and handwriting in search. | M | Ink and local-first |
| INK-2 | Local-first: sync, presence, the knowledge graph and deep links. | M | Ink and local-first |
| SNAP-1 | Keep the cleaned source, and delete it at thirty days. | L | The snapshot schema |
| LIB-1 | Sharing that leaves the device. | L | Library and collaboration |
| LIB-2 | Onboarding a shared workspace. | M | Library and collaboration |
| PRINT-1 | The deck print sheet. | L | Print |
| ONB-1 | The first run that exists, against the spec that describes it. | M | Onboarding |
| DEF-1 | Main is red on `check:design-laws`. | S | Defects these areas own |
| DEF-2 | `/print` renders inside the app shell. | S | Defects these areas own |
| DEF-3 | Route-bytes: the strict failures that are code, and the one that is not. | M | Defects these areas own |
| AUDIO-1 | Audio layering, and packs behind a marketplace route. | M for layering, L for packs | Audio, conversion and motion |
| CONV-1 | The conversion report on the inbox row. | M | Audio, conversion and motion |
| MOTION-1 | Motion legacy removal. | S | Audio, conversion and motion |
## Merge order

Oldest first among mergeable PRs, stack respected, read at 2026-12-04 04:03 EET.

| # | opened | state now | note |
| --- | --- | --- | --- |
| 1 | #1914 | **draft** | Was open when this board started and is a draft now. It merges first the moment its own body stops declaring unfinished work. |
| 2 | #1986 | **draft** | Same: draft now, and it is second because it is older than everything below it. |
| 3 | #1987 | open | Blocked on its own harness shots; the runner in RV-10 is what unblocks it. Migrations 623 and 624 are its claim. |
| 4 | #2018 | open | Focus notice decisions. |
| 5 | #2024 | open | **Stacked on #2018**: retarget to `main` after #2018 lands, never merge it before. |
| 6 | #2037 | open | Focus plan handoff on the screen. |

**#1977 is not in this list and does not merge until its work is finished and reviewed.** It converted 117 files and 1,139 class tokens, and its own body records two panels that went from readable to near-invisible; the DT tasks replace it file by file.

`C1` (the 19 files that do not typecheck) lands before any of these, because every one of them inherits a red tree.

## Decisions only the owner can make

Six things are not a lane's call. Each is stated with the two readings and what each costs, inside the task named.

| decision | where | why it is not ours |
| --- | --- | --- |
| The auth shape: pairing issues an owner session, or routes pass `allowMember` and check a seat | #1458 §6 | Two different security shapes, one session per owner versus members admitted with a per-route check. |
| `/print` gets a shell-free layout, or the spec narrows to print media | `DEF-2` (PRK-001) | It changes what the product promises about printing. |
| A subscription row with a period end | `SUB-1` | It decides eight billing modules at once and adds a renewal date the product does not have. |
| The other half of the billing spec, decided once in writing | `B5` (billing) | Price book, discounts, refunds and disputes all need a prerequisite that is deliberately absent (PLN-005). |
| Ink region marking | the zones note in the product areas | A region is a rectangle with a kind and a label and nothing in the tree marks one; the eight rules are already written. |
| Source snapshot retention at thirty days | `SNAP-1` | It stores a copy of the person's source for thirty days, which is a privacy decision before it is a schema one. |

## What this board does not claim

- **The per-group module counts are upper bounds.** `docs/wiring-backlog.md` was counted when the ratchet stood at 607; it says 468 now. Each task says to measure its own group with `node scripts/module-callers.mjs --json --dir <path>`.
- **Reachability is name-level.** A module can look unreachable because a name collision hides its reader, or reached by a route that never exercises it. Check before deleting, and never delete a module whose rule a live file already enforces without a parity test.
- **The route-bytes numbers are esbuild's static eager-reach**: an upper bound on first-load JS, not a browser measurement. A ceiling derived from an over-counting instrument is too lenient, which is why `/reading/studio` stays red with its reason instead of being chased to green.
- **The automation quota branch is 20 commits behind and diverged**, so nothing in that group is measured against current main.
- **No task here carries a date.** Sizes describe the PR, not a schedule.
- **Section 5's own "what I could not verify" list stands** and is carried at the end of its comment: where a number there is an estimate, the task that depends on it says so.

### What is done in this section, and what the record is worth

The sixteen ticks below were kept in a comment on #2065 (the old body) while this file carried one. They
are carried here after checking each one against the tree at `67c2691b5`, because a tick is what the next
reader acts on and an unverifiable one is worse than an empty box. Where a tick did not trace, the task is
open again and says what was looked for and what was found.

Carried, with the evidence that carries them:

- [x] SET-2 - `packages/core/src/state/` holds all seven modules (`apply`, `announce`, `depend`, `restore`, `revert`, `sync`, `wording`) and the settings components read them (`components/settings/SettingRowMeta.tsx`, `UnsavedChanges.tsx`, `SettingsStateShell.tsx`).
- [x] SRCH-1 - `packages/core/src/search/` holds `attachment-text.ts`, `highlights.ts` and `ink.ts` beside the library search.
- [x] PAGE-1 - `packages/core/src/blocks/clipboard.ts`, `paste.ts` and `autoformat/index.ts` all exist.
- [x] PAGE-2 - `packages/core/src/pages/tree-selection.ts`, `bulk-plan.ts` and `change-count.ts` all exist.
- [x] WS-2 - `packages/core/src/admin/backups.ts` and `duplicate-workspace.ts` exist beside the invitations, limits, offboarding and retention modules.
- [x] LEARN-2 - `apps/web/app/curriculum/` carries the authoring route and its lanes.
- [x] INK-1 - `packages/core/src/penhints/pressure.ts` and `hover.ts` exist.
- [x] INK-2 - `packages/core/src/local-sync/` exists and `components/NearbyPanel.tsx` reads it.
- [x] LIB-1 - `apps/web/app/share/plan/page.tsx` exists: a study plan can be shared and opened.
- [x] DEF-1 - `components/exam-profiles/ExamSelfCheck.tsx` now uses `border-danger-strong`; the unbaselined `border-rose-500` the task named is gone.
- [x] CONV-1 - `components/capture/ConversionReport.tsx` exists.
- [x] MOTION-1 - the legacy names are gone from `apps/web/src/lib/motion.tsx`, and the file says so in its own header.

Open again, because the tick did not trace:

- [ ] PRINT-1 - never built. No `DeckPrintSheet` and no `deck-print` file exists anywhere in `apps` or `packages`, and `git log -S DeckPrintSheet` returns only the roadmap document that names it. The task's own premise was that the file does not exist; the tick said it had been built.
- [ ] PLAT-1 - built and then removed. The guard landed at `4f2042c2f` (#1981), and `apps/web/src/proxy.ts` - the file the task says should import the core guard - was deleted in `6f4f102f5` (#2088), the section-6 PR that also carried this tick. So the rule may live somewhere else now, but the change the task names cannot have landed as written, and the file it named is gone.
- [ ] DEF-2 - half-true, and the half that is wrong is the one the task named. `apps/web/app/print/page.tsx` exists, but `components/AppShell.tsx` still renders its nav with `print:hidden` (lines 307, 447, 701, 751), so the `navigation` landmark the task says `print-shots.spec.ts` finds is still in the DOM on `/print`. The screen exists; the defect is still there.
- [ ] LIB-2 - not verified in this pass: the onboarding-a-shared-workspace flow the task describes was not found as a surface, and I would rather leave the box empty than carry a tick I did not check.

The board now carries seventeen ticks in one place: these sixteen and C1.

## What traces in sections 1, 2, 3 and 5, and what is still open

Checked against `origin/main` at `e269c12b13` on 2026-12-08, not against the counts in the 2026-12-04
reports. Fifty-five of the ninety-two tasks in these four sections trace to the file and the line that
do the work. Twenty-five are still gaps and say what is missing. Eleven need one measurement that
this box cannot run. One is deleted. No task in these four sections is left without a usable Verify
line.

Nothing below was measured by running a gate, except where a line names a command and quotes its
output. Every other line is a read of the tree: a file that exists, the symbol inside it, and where a
test exists, the test that asserts it. The gates that measure these sections are reported
read-not-run, not green.

| section | tasks | built | gap | needs a measurement | Verify unusable | deleted |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Reading, ambient, bundle costs | 17 | 8 | 7 | 2 | 0 | 0 |
| 2 Billing, automations, exam, security | 27 | 14 | 4 | 9 | 0 | 0 |
| 3 Focus | 25 | 19 | 6 | 0 | 0 | 0 |
| 5 Design, motion, render | 23 | 14 | 8 | 0 | 0 | 1 |
| **total** | **92** | **55** | **25** | **11** | **0** | **1** |

### Section 1: reading, ambient and the bundle costs

- [x] BUNDLE-1 - `scripts/check-perf-budget.mjs` lists zod in its heavy table with its route and
  importer counts and fails when the reach grows. Today's run reports zod direct at 261 routes and 29
  importers against an accepted 258 and 57, and fails on the difference: the measurement exists and
  it measures.
- [x] BUNDLE-2 - `apps/web/src/lib/lib-lanes.ts:1-22` is a per-surface lane manifest,
  `ensureLanes` lives in `packages/core/src/i18n/catalogs/registry.ts`, `npm run check:surface-lanes`
  fails a call site whose key its surface does not name, and
  `apps/web/tests/surface-lane-manifests.test.ts` holds the other direction, a lane paid for and
  never painted.
- [x] BUNDLE-3 - `packages/core/src/index.ts` has no `export * as` line at all, so the 56 namespace
  exports are gone rather than trimmed; `scripts/check-core-barrel-imports.mjs` is the gate that
  keeps them out.
- [x] BUNDLE-4 - `apps/web/src/components/AppShell.tsx:34` imports
  `@learning-hub/core/print-route/shell`, a subpath, not the barrel.
- [x] READ-1 - `apps/web/src/components/reading/ReadingSubNav.tsx:25` carries `/reading/studio`, and
  the file's own comment records the defect it closes: the href appeared nowhere and
  `/reading/tools` linked to itself.
- [x] READ-2 - `apps/web/src/components/reading/reading-lanes.ts` and
  `apps/web/src/components/reading/reading-lane-catalogs.ts` give the reading surface its own lanes,
  so its copy resolves through the catalog rather than being typed in English.
- [x] READ-6 - `apps/web/render-preview/sweep/baseline.json` holds 68 shots over 12 pages: 11 reading
  routes and `/scene`, at 1280 and 360 in both themes.
- [x] AMB-5 - `apps/web/app/scene/page.tsx:32,78` renders through `useAppTranslator` with 26 `t()`
  calls and no English literal left on the page.
- [ ] BUNDLE-5 - gap: zod reaches 261 routes against an accepted 258. Six routes joined
  (`/focus/max`, `/pages`, `/pages/print`, `/search/result`, `/secrets`, `/settings/text-display`) and
  three left (`/feynman`, `/private-vault`, `/settings/account-deletion`). The accepted numbers stay
  where they are; the six come back down.
- [ ] READ-5 - gap: the keys are still device-only and still unexportable.
  `apps/web/src/components/reading/lists/use-lists.ts:30-31` holds `reading.lists.pinned` and
  `reading.lists.skipped` beside a main `KEY`; `ListsState` has `replaceAll` and there is no export
  or import pair anywhere; the only reset is the guest sign-out sweeping all of localStorage
  (`apps/web/src/lib/reading-guest.ts:76-81`). Missing: an export/import round trip and the screen
  controls that use it.
- [ ] AMB-1 - gap: `node scripts/module-callers.mjs --dir packages/core/src/motion --json` reports 2
  modules and 2 with no reader (`claims.ts`, `cues.ts`). The task asks for 7 to 0; it is 2, so the app
  still does not animate from the core law.
- [ ] AMB-2 - gap: no surface renders the shortcut sheet, and there is no statement of what the
  desktop build shows. Missing: the sheet, and the recorded target it was built for.
- [ ] AMB-3 - gap: `node scripts/module-callers.mjs --dir packages/core/src/ambient --json` reports 37
  modules and 7 with no reader (`fallbacks.ts`, `image-provenance.ts`, `image-rules.ts`,
  `presets.ts`, `scene-engine.ts`, `scene-meta.ts`, `storage-budget.ts`). The leftover set was neither
  deleted nor wired, and it is seven now rather than the four the task names.
- [ ] AMB-4 - gap: the sweep carries `/scene` in its default state only, so the failure and edge
  states still have specs and no surface.
- [ ] AMB-6 - gap: `/scene` reads 1,356,460 bytes in `scripts/route-bytes-baseline.json:33`, and no
  before-and-after in the tree shows it come down.
- [ ] READ-3 - needs a measurement: the rule-id scan over the reading spec. Its Verify line names a
  script by description rather than by path, so the instrument has to be found before it can run.
- [ ] READ-4 - needs a measurement: the callers ratchet. `scripts/callers-baseline.json`, which its
  Verify line names, is not in the tree.

### Section 2: billing, automations, exam and the security underneath

- [x] C1 - `eb1308ac2e` on main: the files that import the same name twice compile again.
- [x] A1 - `packages/db/src/repos/automation-quota.ts:14-25`: a limit table with no
  `automation_runs_monthly` key, or a value that is not a number, comes back `unreadable` and the
  engine refuses the run, so a cap that cannot be read is never silently unlimited. `quotaFromLimit`
  is exported so a test can hand it the key-less table.
- [x] A2 - `apps/web/src/server/automation-usage.ts:1-25`: the count is `countRunsSince` from the
  period start, which is the same set of rows the engine refuses on, and a quota that cannot be read
  answers null rather than zero. The count was made the enforced one rather than the spec's, which is
  why a reading and a refusal cannot disagree. Do not "fix" this back to a separate meter.
- [x] A3 - `apps/web/src/components/automations/OverviewPanel.tsx:14-17,50-61` renders
  `fetchAutomationUsage` and `runsFor`: the runs used, the drops and the reset date.
- [x] A4 - `packages/core/src/plans/automation-limit.ts`: the plan's `automations_enabled` cap refuses
  at the moment a rule is switched on, with the `automation_limit` code, and a cap that cannot be
  read refuses rather than allows.
- [x] A5 - `packages/db/tests/l7-engine.test.ts` carries the multi-workspace fixture (`w2`), so a
  dispatch is attributed to its own workspace rather than to `local`.
- [x] B1 - `apps/web/src/components/BillingSettings.tsx` is the seller block form, and
  `apps/web/src/server/handlers/billing/records/route.ts:197-202` reads the four seller settings the
  document prints, in one place so the preview and the write cannot drift apart.
- [ ] B2 - gap, half built: invoices are documents now
  (`apps/web/src/server/handlers/billing/invoices/document-source.ts` and
  `decideDocument` in `packages/core/src/billing/invoice-document`), and the mail path does not
  exist. The tree says so itself at
  `apps/web/src/server/handlers/billing/invoices/[id]/document/route.ts:7-8`: the download always
  works whatever the mail did, because there is no mail. Missing: the mail path, and the buyer
  reference and mail language the records route still fills with null
  (`records/route.ts:203-204`).
- [x] B3 - `apps/web/src/server/handlers/billing/settlements/route.ts:17,70-72` takes its identity
  from `requirePrincipal` and `resolveBillingWorkspace`, and gates the write on
  `requireKeyHolds(principal, 'billing.manage')`, so a session cookie is not proof of anything.
- [x] B6 - `apps/web/app/billing/page.tsx:2,16` renders `BillingUsageSection` beside the subscription
  section, and `apps/web/tests/plans-usage-api.test.ts` covers the routes behind it.
- [x] C11 - one copy rule, in one place: `packages/core/src/exam-profiles/duplicate.ts` holds
  `copyNames` and `draftFromSnapshot`, `lifecycle.ts:11` names it as the only one, and
  `packages/db/src/repos/exam-profiles.ts:395-401` points at `duplicateDraft` in core instead of
  keeping a second rule.
- [x] D1 - `packages/db/src/repos/workspace-vault-epochs.ts:234-281`: `recordUnlockWrap` is the caller
  `saveWrap` never had, and it calls `saveWrap` at `:272`; `apps/web/src/lib/vault-epoch-reporter.ts`
  supplies the bytes at unlock, and `packages/db/tests/workspace-vault-epoch-wraps.test.ts` opens with
  the defect it closes. Content epochs came with migration 622.
- [x] D2 - `apps/web/app/settings/vault-erasure/vault-epoch-section.tsx` is the screen that shows the
  epoch, the wraps and the device that never came back.
- [x] D3 - `packages/core/src/auth/principal.ts:222-227`: scopes translate through
  `SCOPE_CAPABILITIES` before a route asks for a capability, and the comment records the old failure,
  a key that answered no to every capability so no route could be gated by a scope at all.
- [x] E1 - `.github/workflows/ui-shots.yml:3,191,210` shoots the studio screens at 1280 and 360, light
  and dark, English and Arabic, and uploads them as an artifact.
- [ ] B4 - gap: two modules still answer "how long do we keep this invoice" and still disagree. The
  surviving test file has to cover an invoice inside its period, one at the boundary, one past it, and
  a jurisdiction with no stated period; the tree has one answer, not one rule.
- [ ] B5 - gap: the second half of the billing spec still has no prerequisite in this tree. The
  decision has to be written once, in the PR that takes it, and the unread count in
  `packages/core/src/billing` has to drop by exactly the modules the row unblocks.
- [ ] D4 - gap: workspace personal access tokens have rules and no table, no route and no screen.
  Either they are deleted, and `check:callers` drops by one with the key model's tests still passing,
  or they are built with a route test for mint, use and revoke and a screen test for the one-time
  reveal.
- [ ] C2 to C10 - needs a measurement: nine tasks, one rule-coverage scan of the exam spec per task.
  The instrument exists in the tree (840 test titles already carry spec rule ids); what is unknown is
  how many rules each of the nine areas still lacks.

### Section 3: focus

- [x] F2 - one length: the input at `apps/web/src/components/focus/SessionStartSummary.tsx:85-101`
  writes `draft.plannedMinutes`, and both start paths send it
  (`apps/web/app/focus/page.tsx:952`, `:1104`).
- [x] F3 - the interruption count is summed in `packages/core/src/focus` and asserted by
  `packages/core/tests/focus-interruption-record.test.ts` and `focus-interrupted-end.test.ts`; the
  wrap-up's interrupted shape is `apps/web/tests/dom/focus-wrap-up.test.tsx`.
- [x] F4 - `apps/web/src/components/focus/FocusLifecycle.tsx:1329-1330`: an interrupted session
  offers `remainingMinutes(wrapUp.plannedMinutes, wrapUp.focusedSeconds)` through `continueOffer`,
  and the offer defaults to no.
- [x] F5 - `FocusLifecycle.tsx:1046` discards through `discardPlan`, with the room membership and its
  `roomId` at `:163-171`, where the comment records the rule: a discard leaves the room and says only
  that (AMB-2706 rule 4).
- [x] F6 - `apps/web/src/components/focus/SessionNotes.tsx:81-83,265` carries `subjectLabel`,
  `subjectId` and `subjectKind` from `@learning-hub/core/focus/notes/note-subject` (`:32-34`), so a
  note is attached to its subject.
- [x] F7 - `packages/core/src/focus/session.ts:92` carries `movementPrompts`, and
  `FocusLifecycle.tsx:80,304-305` walks the prompts with `nextPrompt` and `promptAt` from
  `@learning-hub/core/focus/breaks/movement`.
- [x] F8 - `apps/web/src/components/focus/SessionNotes.tsx:104,122-137`: a note written offline
  stays queued, a failed send stays queued, and two callers at one moment share one run.
- [x] F9 - `SessionNotes.tsx:185,192` clears the shared device's notes through `clearSharedNotes` on
  session end and on sign-out, and the cleared count it reports at `:614` is the number it shows
  back.
- [x] F10 - `FocusLifecycle.tsx:76,197,237-251`: `restoredSession` from
  `@learning-hub/core/focus/resume/restore-notes` sets the record's `restored` flag, and the wrap-up
  prints the restored line beside the scene fallback and the day's count.
- [x] F11 - `FocusLifecycle.tsx:124-129` gives each device problem its own catalog line
  (`START_PROBLEM_KEYS`, AMB-2704 rule 2), `:920` carries the `retry` flag into the notice, and
  `:1008-1016` is `retryStart`, which asks the device again and drops the line when it answers clean
  (AMB-2704 rule 5).
- [x] F12 - `apps/web/src/components/focus/WeeklyReviewCard.tsx` with
  `apps/web/app/focus/review/page.tsx`.
- [x] F13 - `packages/db/tests/planned-block-zone.test.ts`, `planned-block-moved-survives.test.ts` and
  `planned-block-moved-marker-migration.test.ts`: the migration carries block state and the replace
  does not wipe it.
- [x] F14 - `apps/web/app/focus/page.tsx:478-489`: `blockId` from the query starts a session from a
  plan block, read through `/api/planner/blocks/${blockId}`.
- [x] F15 - `apps/web/src/components/focus/FocusLifecycle.tsx:583-605`: the record writes itself back
  to its block once through `blockWriteBackSender`, and a failed write is queued and retried on the
  next open (`retryPending`).
- [x] F16 - `apps/web/src/components/focus/FocusPlanStrip.tsx`, mounted at
  `apps/web/app/focus/page.tsx:978`.
- [x] F17 - `apps/web/src/lib/focus-plan.ts:193,253`: `applyPlanRefresh` is what a session applies
  when the plan changes under it, and the hook form at `:262` refreshes the day's blocks quietly.
- [x] F18 - `FocusPlanStrip.tsx:211-224` calls `suggest` from
  `packages/core/src/focus/plan-handoff/suggestion` through `suggestionStateKey`, and
  `apps/web/tests/dom/focus-plan-hook.test.tsx` covers the hook.
- [x] F23 - `apps/web/tests/ui/focus-session-states.spec.ts` shoots the session states at 390 and in
  Arabic.
- [x] F24 - the same spec at `:95`, with `check:direction` and `check:touch-targets` in
  `package.json`: the start screen has one primary action and no overflow at 390.
- [ ] F1 - gap: there are still two start paths. `apps/web/app/focus/page.tsx:952` starts from the
  standard tab and `:1104` from the legacy one, and the lifecycle runs on neither until the session
  exists. Missing: one start control, and the case in `apps/web/tests/focus-start-summary.test.ts`
  that asserts a single element carries the start accessible name.
- [ ] F19 - gap: there is no planned-versus-done week view, so there is nothing to hold a parity test
  against the stats aggregates and no empty or busy week to shoot.
- [ ] F20 - gap: paired sessions have no code under `packages/core/src/focus` or
  `apps/web/app/focus`. Missing: a realtime transport, and the decision on the pairing model that
  area 4's own closing note says this task waits on.
- [ ] F21 - gap: the room is not a session. `apps/web/tests/dom/online-room-host-tools.test.tsx`
  covers the host tools, and nothing joins a room to a session: no `joinRoom` or room code reaches
  `apps/web/src/lib/focus` or `packages/core/src/focus`, and no client reads `room.timer`. Missing:
  the bridge, its DOM test with a stubbed socket, and the shot at 390.
- [ ] F25 - gap: the empty and broken states are still unrendered. `focus-session-states.spec.ts` names
  empty, error and broken once each and shoots none of them; F23's spec has to grow the four states.
- [ ] F22 - gap: the client half is built and tested (`apps/web/tests/dom/focus-moved-session.test.tsx`
  makes the moved line appear from the flag and clear itself, and
  `packages/core/tests/focus-device-move.test.ts` reconciles a moved session's breaks once), and
  nothing in the tree moves a session between two devices, so the flag has no writer in production.
  Missing: the transport. Its Verify line, which this audit found absent, was written by another lane
  while the audit ran.

### Section 5: design, motion and render

- [x] DT-1 - the debt read file by file, which is how the other eight were grouped: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-2 - the template renderer, which painted dark cards on light pages: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-3 - the three HUDs: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-4 - the template studio's four panels: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-5 - the dashboard shell and the planner: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-6 - the 18 learning-method routes and their 47 sites: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-7 - the six focus, reading, analytics and settings pages and their 16 sites: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-8 - the 11 reading panels and their 17 sites: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] DT-9 - the nineteen single-use files and their 21 sites: no unprefixed `--hub-*` token survives there.
  `apps/web/tests/design-laws-dark-token-baseline.json` is `{}`, so the ratchet fails the next
  one anywhere in the tree rather than accepting a row for it.
- [x] MO-1 - `node scripts/motion-report.mjs` prints `unrendered: 0`: the report no longer calls 26
  ids unrendered.
- [x] MO-2 - `node scripts/motion-map.mjs --check` reports "1 route(s) with no row, 0 row(s) with no
  route": the six ids that claimed a render site are gone, and `/focus/max` is a route waiting for a
  row rather than a row claiming a route.
- [x] MO-3 - the motion law has a gate for its own numbers: `check:motion-numbers`
  (`scripts/check-motion-numbers.mjs`) and `check:motion`
  (`scripts/check-motion-adoption.mjs --strict`) in `package.json:169,183`.
- [x] RV-9 - `.github/workflows/route-shots.yml:16-17` shoots the named routes and uploads the shots
  and the manifest it rewrote as artifacts, with the full sweep in `release-ci.yml`.
- [x] RV-10 - `scripts/check-shot-manifest.mjs` and its test are the one runner for the component
  harness, and `apps/web/render-preview/sweep/sweep.cjs:307` shoots 360 by 800.
- [ ] RV-1 - gap: the sweep exists and its baseline covers 16 pages, not every route, and no run
  against a dev server has been read by a person.
- [ ] RV-2 - gap: the baseline is 68 shots over 16 pages at 1280 and 360 in both themes, plus four
  small frames. There is no Arabic shot, no empty or error state, no e-ink, no reduced motion and no
  dynamic-route shot anywhere in it.
- [ ] RV-3 - gap: the 30 settings routes are unshot and unjudged at either width in either theme.
- [ ] RV-4 - gap: the 44 courses and reading routes are unshot and unjudged.
- [ ] RV-5 - gap: the 27 exam, practice and public-share routes are unshot, and no print layout has
  been opened as a PDF.
- [ ] RV-6 - gap: the 41 system, admin and diagnostics routes are unshot, and no palette has been
  shot through `/themes/harness`.
- [ ] RV-7 - gap: the 18 canvas, 3D and world routes are unshot, and the reduced-motion shots that
  matter most there do not exist.
- [ ] RV-8 - gap: the 80-route learning-method tail is unshot and unjudged.

### Deleted

- **MO-4 deleted.** It asks for a decision on "seven motion rule modules" with no reader. Five of the
  seven it named (`budget`, `degradation`, `reduced-motion`, `shared-display`, `transitions`) are gone
  from `packages/core/src/motion`, and the two that remain (`claims.ts`, `cues.ts`) still have no
  production reader. A task about seven modules in a directory of two is a task about a world that no
  longer exists, so it is deleted rather than replaced: replacing it would invent a task nobody asked
  for. If the last two modules need a decision, that is a new task with its own Verify line, and it
  should be written when someone can say what the decision is.
