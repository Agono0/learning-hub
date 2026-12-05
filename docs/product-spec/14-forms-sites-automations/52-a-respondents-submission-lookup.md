# 14.52 A respondent's submission lookup

Header: repo read at branch head `d24e5a05` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the page where a respondent, holding their response's code, can see their own submission's state. The unique code on every response is `24-a-unique-code-on-every-response.md`; what a submitter can and cannot see is FRS-009; the receipt email is `28-a-receipt-email-for-the-respondent.md`; withdrawal and correction requests are `16-withdrawing-and-correcting-responses.md`.

Read in the tree before writing:

- 24's file owns the code itself: its shape, its secrecy, its place on the confirmation page and the receipt. This file owns the page the code unlocks, and changes nothing about the code.
- FRS-009's boundaries are the ceiling: the lookup shows the respondent their own response's facts, never the owner's workspace, never another response.
- The code is the credential: the page treats a valid code as proof for this response only, and states that on its face, because a code in a forwarded mail is a key in a forwarded mail.

### RSL-001 A response's code opens a page showing that response's own state, and nothing else

- **Parent / sub-features:** root of 14.52. Children RSL-002 (the brute-force and privacy bounds), RSL-003 (the actions the page offers).
- **What it does:** The form's submit link carries a lookup path; entering a response's code shows that response's submitted state: when it was received, whether it was corrected or withdrawn, and the receipt's own summary when the owner allows one.
- **Rules and edge cases:**
  - 1. The page answers one code at a time and shows one response's state: received with its time and timezone, corrected with its stated note, or withdrawn with the withdrawal's stated meaning (16's file), because a lookup that lists is a leak.
  - 2. What the page shows is exactly what the respondent was already told on the confirmation page and the receipt (FRS-009, 28's file): the lookup is a memory aid, never a new disclosure, because a code page that reveals more than the receipt changes what a forwarded receipt means.
  - 3. A wrong or malformed code gets the same answer as a code that does not exist, with no hint which part failed, because a code-guessing oracle is a response-listing oracle with patience.
  - 4. The page states plainly that the code is the key and anyone holding it can see this page, because a respondent who learns that here forwards the receipt with open eyes.
  - 5. A closed form (FRS-008's family) keeps the lookup working, because "my submission's state" outlives the form's appetite for new ones.
  - 6. A test opens the page with a valid code and asserts only that response's state shows.
  - 7. A test tries wrong, malformed and nonexistent codes and asserts one identical answer.
  - 8. A test closes the form and asserts the lookup still answers.
- **Data:** no new tables; the page reads the response's state through a code-keyed path.
- **API and events:** a public `GET /api/forms/:id/lookup` (`new`) keyed by code. No new events.
- **UI:** the lookup page linked from the confirmation page and the receipt.
- **Repo placement:** core `packages/core/src/forms/lookup.ts` (`new`), server route (`new`), tests (`new`).
- **Dependencies:** FRS-009, FRS-008.
- **Acceptance:**
  - [ ] One code, one response, its state only.
  - [ ] Nothing beyond what was already disclosed.
  - [ ] Wrong and unknown codes are indistinguishable.
  - [ ] The key warning is on the page.
- **Test plan:** a scope test; an oracle test; a closed-form test.
- **Sources:** our design.
- **Baseline:** `[ ]` no lookup page exists; the code lives on the receipt and the confirmation page only.
- **Arabic and RTL:** The page is translated and mirrors.

### RSL-002 The lookup is rate-limited per address and per code, and it never becomes a search

- **Parent / sub-features:** RSL-001. Children RSL-002.1 (the limits), RSL-002.2 (the no-search rule).
- **What it does:** The lookup endpoint is rate-limited so codes cannot be harvested, and it offers no partial matching, no listing and no enumeration of any kind.
- **Rules and edge cases:**
  - 1. Lookups are rate-limited per caller address with a stated bound, and the failure page after the bound says to come back later, never how the limit works, per FRS-005's abuse-control discipline that limits are enforced, not documented for their enemies.
  - 2. A code is checked as a whole, exactly: no prefix matching, no "did you mean," no fuzzy help, because every helpful approximation is a bit of the keyspace handed back.
  - 3. The page never accepts an email address or a name as a key: the code is the only credential, because an email-keyed lookup is a "who submitted to this form" service, and that list is the owner's (FRS-002's inbox), never the public's.
  - 4. Failed and successful lookups are logged in aggregate for abuse review (FRS-005's family), with no per-respondent trail that would itself become a list, because watching the door must not build the directory the door protects.
  - 5. A test hammers the endpoint and asserts the bound and its wording.
  - 6. A test tries partial and email keys and asserts refusal.
  - 7. A test asserts the abuse log holds aggregates only.
- **Data:** rate-limit counters (`new`, ephemeral), migration number placeholder.
- **API and events:** the lookup route. No new events.
- **UI:** the after-limit message.
- **Repo placement:** core `packages/core/src/forms/lookup.ts` (`new`), tests (`new`).
- **Dependencies:** RSL-001, FRS-005, FRS-002.
- **Acceptance:**
  - [ ] A stated, silent-mechanism rate limit.
  - [ ] Whole-code checks only.
  - [ ] No email or name keys, ever.
  - [ ] Aggregate abuse logging only.
- **Test plan:** a rate test; a partial-key test; a log-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no lookup bounds exist.
- **Arabic and RTL:** The messages are translated.

### RSL-003 From the lookup, the respondent reaches the withdrawal and correction requests, pre-filled with their code

- **Parent / sub-features:** RSL-001. Children RSL-003.1 (the handoff), RSL-003.2 (what the page never offers).
- **What it does:** The lookup page links the form's withdrawal and correction request flows (16's file) with the code carried over, so a respondent acts on their own submission without re-typing the key.
- **Rules and edge cases:**
  - 1. The handoff carries the code into 16's request flows, which run exactly as if the code were typed there, because the lookup is a door, not a second withdrawal path with different rules.
  - 2. The page offers those requests only when the form's owner enabled them (16's file owns the enablement), and their absence is the absence of a feature, never a broken link, per BLR-001's discipline that a site must not point at what it does not have.
  - 3. The page never offers to edit the response in place: correction is a request the owner answers, per 16's file, because a public edit path would make the code a master key to the owner's data.
  - 4. The page never shows the owner's identity beyond what the form's public face already shows (FRS-006's family), because the lookup is not a directory of form owners.
  - 5. A test follows the withdrawal handoff and asserts the pre-filled, unchanged flow.
  - 6. A test with requests disabled asserts no dead links.
- **Data:** none.
- **API and events:** none beyond RSL-001.
- **UI:** the request links under the state.
- **Repo placement:** core `packages/core/src/forms/lookup.ts` (`new`), tests (`new`).
- **Dependencies:** RSL-001, FRS-006, BLR-001.
- **Acceptance:**
  - [ ] The handoff is 16's own flow, unchanged.
  - [ ] Disabled features leave no dead links.
  - [ ] No in-place editing.
  - [ ] No owner directory.
- **Test plan:** a handoff test; a disabled test.
- **Sources:** our design.
- **Baseline:** `[ ]` no lookup actions exist.
- **Arabic and RTL:** The links are translated.
