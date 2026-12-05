# 07.34 Design marketplace: terms and the publisher agreement

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. This covers the terms a publisher accepts and what the marketplace promises in return, written as product rules rather than legal text.

### MKT-3300 The agreement a publisher accepts

- **Parent / sub-features:** child of MKT-200, children MKT-3300.1 (content), MKT-3300.2 (acceptance), MKT-3300.3 (limits)
- **What it does:** States the small set of things a publisher agrees to before their first submission, in language a publisher can read in one sitting.
- **Rules and edge cases:**
  - 1. The agreement covers five points: the item is theirs to publish, the licence they declare is accurate, the declared dependencies and data kinds are complete, the media shows the item, and they will answer support reports.
  - 2. Each point names the spec entry that enforces it, so the agreement is not a separate rulebook.
  - 3. Acceptance is required once before the first submission, and re acceptance is required when a point changes, with the change named.
  - 4. Acceptance records the date, the version and the account, and nothing else.
  - 5. A publisher can read the agreement at any time from the console, and the version they accepted is shown.
  - 6. Declining means the submission form stays closed, and the item is not created.
  - 7. The agreement is written per language and never machine translated.
- **Data:** agreement version, acceptance record.
- **API and events:** none.
- **UI:** an agreement screen before the first submission.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] Five points, each traced to a spec entry.
  - [ ] Re acceptance on change, with the change named.
  - [ ] Record holds date, version and account only.
  - [ ] Declining keeps the form closed.
- **Test plan:** integration (first submission flow), unit (re acceptance on version change).
- **Sources:** our design.
- **Baseline:** `[ ]` no agreement.
- **Arabic and RTL:** The agreement is written in Arabic by a translator; direction follows the reader.

### MKT-3301 What the marketplace promises the publisher

- **Parent / sub-features:** child of MKT-3300, children MKT-3301.1 (promises), MKT-3301.2 (limits), MKT-3301.3 (no promise)
- **What it does:** States what a publisher gets in return, so the relationship is not one sided and a publisher knows what to expect.
- **Rules and edge cases:**
  - 1. The marketplace promises: a review against published rules, a reason for any refusal, no removal without a stated rule, and a route to dispute a claim.
  - 2. It promises that an item's position in search is never sold and no paid placement exists.
  - 3. It promises that a publisher's contact details are never shown on a listing.
  - 4. It promises nothing about installs, revenue, featuring or promotion, because none of those are offered.
  - 5. Each promise names the entry that implements it (MKT-3104, MKT-2102, MKT-2201, MKT-2100).
  - 6. A promise removed from the product is removed from the page in the same change, and the removal is listed in the agreement changes.
  - 7. A test asserts every promise line maps to an existing spec entry.
- **Data:** promise lines with their entries.
- **API and events:** none.
- **UI:** a promises section beside the agreement.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-3300.
- **Acceptance:**
  - [ ] Four promises named.
  - [ ] No install, revenue or featuring promise.
  - [ ] Each promise traced to an entry.
  - [ ] Removed promises removed in the same change.
- **Test plan:** unit (promise mapping test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no promises section.
- **Arabic and RTL:** Promises are written per language with the same scope.

### MKT-3302 Breaking a rule and what follows

- **Parent / sub-features:** child of MKT-3300, children MKT-3302.1 (steps), MKT-3302.2 (notice), MKT-3302.3 (limits)
- **What it does:** Sets an ordered set of consequences for a publisher who breaks a rule, so enforcement is predictable instead of discretionary.
- **Rules and edge cases:**
  - 1. The steps in order are: a correction request, a paused item, a withdrawn item, and a publisher publishing block.
  - 2. Each step requires the rule that was broken and a stated reason, recorded on the item.
  - 3. A correction request gives the publisher the fix list (MKT-3104) and does not pause anything.
  - 4. A paused item stays visible but cannot be installed; a withdrawn item is hidden and existing installs keep working.
  - 5. A publishing block needs two upheld serious breaches in 12 months and a second reviewer (MKT-3103).
  - 6. No step is applied without a notice to the publisher naming the rule and the step.
  - 7. A step can be reversed by the same reviewer who applied it, with a recorded reason, and a reversal never erases the record.
- **Data:** enforcement records per item and publisher.
- **API and events:** enforcement step events.
- **UI:** a notice to the publisher and an enforcement record.
- **Repo placement:** moderation, publisher console.
- **Dependencies:** MKT-3300, MKT-3103.
- **Acceptance:**
  - [ ] Four ordered steps.
  - [ ] Rule and reason recorded at each step.
  - [ ] Publishing block needs two breaches and a second reviewer.
  - [ ] Reversal recorded, never erased.
- **Test plan:** integration (walk the steps), unit (block threshold).
- **Sources:** our design.
- **Baseline:** `[ ]` no enforcement ladder.
- **Arabic and RTL:** Notices are translated; rule names are translated consistently.

### MKT-3303 Appeals

- **Parent / sub-features:** child of MKT-3300, children MKT-3303.1 (route), MKT-3303.2 (outcome), MKT-3303.3 (limits)
- **What it does:** Gives a publisher one appeal per decision, heard by someone who did not make the decision.
- **Rules and edge cases:**
  - 1. An appeal is available for a paused item, a withdrawn item and a publishing block, within 30 days of the decision.
  - 2. The appeal form asks for one thing: what the publisher thinks was decided wrongly, in up to 1000 characters.
  - 3. The appeal is decided by a person who was not involved in the original decision, and their decision is final.
  - 4. The outcome is one of: upheld, partly upheld with a stated change, or refused with the rule restated.
  - 5. Both the original decision and the appeal outcome appear on the item's record.
  - 6. An appeal never delays a safety related removal, and the removal stands while the appeal runs.
  - 7. A publisher can appeal once per decision, and a second appeal on the same decision is refused with the reason.
- **Data:** appeal records with decision and outcome.
- **API and events:** appeal lifecycle.
- **UI:** an appeal form and an outcome notice.
- **Repo placement:** moderation, publisher console.
- **Dependencies:** MKT-3302.
- **Acceptance:**
  - [ ] Three appealable decisions, 30 day window.
  - [ ] Decided by an uninvolved person.
  - [ ] Three outcomes, recorded on the item.
  - [ ] Safety removals not delayed.
- **Test plan:** integration (appeal each decision), unit (second appeal refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no appeals.
- **Arabic and RTL:** Form and notices translated; free text follows its own direction.

### MKT-3304 Terms that change

- **Parent / sub-features:** child of MKT-3300, children MKT-3304.1 (notice), MKT-3304.2 (effect), MKT-3304.3 (limits)
- **What it does:** Handles a change to the agreement without trapping a publisher or silently rewriting what they accepted.
- **Rules and edge cases:**
  - 1. A change is published with a version, a date and a one line summary of what changed.
  - 2. Publishers are told once, in the console and by one notification, and the changed points are named.
  - 3. The change takes effect 30 days after the notice for existing publishers, and immediately for new submissions.
  - 4. A publisher who does not accept the new version keeps their published items live, but cannot submit new ones until they accept.
  - 5. Nothing already published is removed because a publisher has not accepted a new version.
  - 6. The version history is kept and readable, so a publisher can see what they accepted and when.
  - 7. A test asserts an unaccepted version never blocks an existing item from being installed.
- **Data:** agreement versions with dates.
- **API and events:** none.
- **UI:** a version history and a change notice.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-3300.
- **Acceptance:**
  - [ ] Version, date and summary per change.
  - [ ] 30 day effect for existing publishers.
  - [ ] No removal for non acceptance.
  - [ ] Version history readable.
- **Test plan:** integration (publish a new version), unit (install path unaffected).
- **Sources:** our design.
- **Baseline:** `[ ]` no versioning.
- **Arabic and RTL:** Change notices are written per language; version numbers stay ASCII.

### MKT-3305 When a publisher cannot be reached

- **Parent / sub-features:** child of MKT-3300, children MKT-3305.1 (contact), MKT-3305.2 (consequence), MKT-3305.3 (limits)
- **What it does:** Decides what happens when a decision needs the publisher and the publisher does not respond, without punishing users for it.
- **Rules and edge cases:**
  - 1. A correction request that gets no response for 30 days moves to a paused item, with a notice before it applies.
  - 2. A paused item that gets no response for a further 60 days moves to withdrawn, with a second notice.
  - 3. Existing installs keep working in both cases (MKT-3302 rule 4).
  - 4. A dormant publisher with open safety reports moves to marketplace takeover (MKT-2106) rather than waiting.
  - 5. Notices go to the account's own address and to the console, and the console shows the deadline.
  - 6. A single response, even a question, resets the clock and pauses the ladder.
  - 7. No consequence applies for silence on anything other than a correction request.
- **Data:** response deadlines per item.
- **API and events:** none.
- **UI:** a deadline line in the publisher console.
- **Repo placement:** moderation, publisher console.
- **Dependencies:** MKT-3302, MKT-2903.
- **Acceptance:**
  - [ ] 30 then 60 day ladder with notices.
  - [ ] Installs keep working.
  - [ ] Any response resets the clock.
  - [ ] Silence alone triggers nothing else.
- **Test plan:** time travel test (advance past each deadline), integration (respond and check the reset).
- **Sources:** our design.
- **Baseline:** `[ ]` no response deadlines.
- **Arabic and RTL:** Deadline lines are translated; dates locale formatted.

### MKT-3306 What these terms are not

- **Parent / sub-features:** child of MKT-3300, children MKT-3306.1 (no legal advice), MKT-3306.2 (wording), MKT-3306.3 (review)
- **What it does:** States that the agreement is a product rule set, not legal advice, and keeps the wording from pretending otherwise.
- **Rules and edge cases:**
  - 1. The agreement page says it describes how the marketplace works and is not legal advice.
  - 2. No copy calls the agreement a contract, terms of service or a licence, since it is none of those things here.
  - 3. The licence a publisher declares is theirs and is never described as granted by the marketplace (MKT-2400).
  - 4. No copy says accepting the agreement transfers any right.
  - 5. The wording is checked by the prohibited terms test used in this folder.
  - 6. The statement appears once at the top of the agreement, not as a modal.
  - 7. A test asserts no field on the acceptance record holds a signature, a name or an address.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the agreement.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-3300.
- **Acceptance:**
  - [ ] Not legal advice, stated.
  - [ ] No contract or terms of service wording.
  - [ ] No right transfer implied.
  - [ ] Acceptance record holds no signature or personal detail.
- **Test plan:** copy review, unit (record schema test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
