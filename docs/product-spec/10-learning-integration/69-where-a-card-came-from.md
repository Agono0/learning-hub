# 10.69 Where a card came from

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the card's provenance line: which import, template, share or hand made it, visible on the card and usable as a filter. The card model is CRD-001's family in `05-card-formats-and-authoring.md`; starter decks are DKC-008; shared-deck imports are DKC-007's family.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` carries `source` and `sourceKey` (line 120), and CRD-001 rule 4 already relies on `sourceKey` for re-import updates. The data exists; nothing shows it or filters by it yet.

### PRV-001 Every card carries a human-readable origin, derived from its stored source facts, shown on the card

- **Parent / sub-features:** root of 10.69. Children PRV-002 (filtering by origin), PRV-003 (what the origin never does).
- **What it does:** The card browser and the card's detail view show one line naming the card's origin: made by hand, installed from a named template, imported from a named package or share on a stated date.
- **Rules and edge cases:**
  - 1. The line is derived from the stored `source` and `sourceKey` plus the recorded import or install event, never stored as display text, because a stored label drifts from the facts and the facts are already there.
  - 2. A hand-made card says so plainly ("added by you, March 2025") with its creation date, because "no origin" is itself an origin and should not read as missing data.
  - 3. A template-installed card names the template, per DKC-008's `source` convention, because the learner trusting a starter deck's facts deserves to know which deck they came from.
  - 4. An imported or shared card names the package or channel and the import date, per DKC-007's family, because provenance is the first question when a shared card turns out wrong.
  - 5. The line never shows internal keys: `sourceKey` stays a machine fact, because the line is for people and keys are for re-import matching (CRD-001 rule 4).
  - 6. A test renders each origin kind and asserts the line's content.
  - 7. A test asserts no internal key appears on screen.
- **Data:** reads `cards.source`, `cards.sourceKey`, `cards.createdAt`; no new columns.
- **API and events:** the card read paths.
- **UI:** the origin line on the card detail and in the browser's card info.
- **Repo placement:** core `packages/core/src/cards/provenance.ts` (`new`), the card views, tests (`new`).
- **Dependencies:** CRD-001, DKC-007, DKC-008.
- **Acceptance:**
  - [ ] Derived, never stored as text.
  - [ ] Every origin kind has honest words.
  - [ ] No internal keys shown.
- **Test plan:** a per-kind render test; a no-keys test.
- **Sources:** our design.
- **Baseline:** `[ ]` `source` and `sourceKey` exist; nothing displays them.
- **Arabic and RTL:** The line is translated, dates render in the learner's locale, and it mirrors.

### PRV-002 The card browser filters by origin, so a learner can review, move or forget exactly one import

- **Parent / sub-features:** PRV-001. Children PRV-002.1 (the filter), PRV-002.2 (bulk acts on one origin).
- **What it does:** The browser's filter row offers origin as a dimension - hand-made, each named template, each named import - and the bulk acts (move, tag, forget per FGT-002's family) work on the filtered set.
- **Rules and edge cases:**
  - 1. The filter lists each distinct origin with its card count, because a filter entry with no count is a blind choice, and the count is one query away.
  - 2. Origin filters combine with the browser's existing deck, tag and state filters, because "the cards from that Anki package I never learned" is the real question, and it is an intersection.
  - 3. A bulk act on an origin-filtered set names the origin and count on its confirm, per FGT-002's frozen-scope discipline, because "forget everything from that shared deck" is a reasonable act that deserves an exact confirm.
  - 4. A re-import that updates cards in place (CRD-001 rule 4) leaves the origin pointing at the same import, because updating content does not change where the card came from.
  - 5. A test filters by one import, asserts the count, and moves the set.
  - 6. A test re-imports and asserts the origin is unchanged.
- **Data:** no new storage; the filter reads existing columns.
- **API and events:** the browser query path.
- **UI:** the origin filter with its counts, and the confirm lines on bulk acts.
- **Repo placement:** the browser query beside `17-card-browser-and-search.md`'s family, tests (`new`).
- **Dependencies:** PRV-001, CRD-001, FGT-002, DKC-005.
- **Acceptance:**
  - [ ] Origin as a filter with counts.
  - [ ] Combines with other filters.
  - [ ] Bulk acts name origin and count.
- **Test plan:** a filter test; a re-import test.
- **Sources:** our design.
- **Baseline:** `[ ]` no origin filter exists in the browser.
- **Arabic and RTL:** The filter labels and confirms are translated and mirrored.

### PRV-003 The origin is information, never a cage: editing, moving and grading treat every card the same

- **Parent / sub-features:** PRV-001. Children PRV-003.1 (no behavioral difference), PRV-003.2 (the one stated exception).
- **What it does:** A card's origin changes nothing about how it schedules, edits, exports or grades; the only behavior tied to origin is re-import matching, which is already stated in CRD-001.
- **Rules and edge cases:**
  - 1. Scheduler, grader and export paths never branch on origin, because a card imported from a package is the learner's card now, and second-class treatment is how import features earn distrust.
  - 2. Editing an imported card is always allowed and does not detach its origin, per CRD-001's rule that re-import updates by `sourceKey` keep scheduling, because the learner's fix to a shared card must survive the next sync of that share.
  - 3. The one behavioral tie, re-import matching, is documented on the origin line's detail (a card updated by a re-import says so), because the learner wondering how a card changed deserves the answer.
  - 4. A test edits an imported card, re-imports and asserts the edit-conflict path follows CRD-001's stated rule, not an origin lock.
  - 5. A test asserts grading and export output carry no origin-dependent difference.
- **Data:** no new storage; a `lastImportUpdate` marker on the card's history where the import lane already records it.
- **API and events:** covered by the import lane's events (DKC-007's family).
- **UI:** the "updated by re-import" note on the card detail.
- **Repo placement:** core `packages/core/src/cards/provenance.ts` (`new`), tests (`new`).
- **Dependencies:** PRV-001, CRD-001, DKC-007.
- **Acceptance:**
  - [ ] No origin branches in scheduling, grading or export.
  - [ ] Edits survive re-import per the stated rule.
  - [ ] Re-import updates are visible on the card.
- **Test plan:** an edit-reimport test; a no-branch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no origin behavior rules exist beyond CRD-001 rule 4.
- **Arabic and RTL:** The update note is translated and mirrors.
