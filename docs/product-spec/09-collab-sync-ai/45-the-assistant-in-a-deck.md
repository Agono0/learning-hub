# 09.45 The assistant inside a shared deck

Repo facts checked at commit 37105ab against `packages/core/src/ai/*`, `packages/core/src/collaborative/*`, COL-040 to COL-060 (AI actions, chat about pages, provider settings, streaming, context packing, prompt library, preview and undo, guardrails, caps, offline, storage, citations, accessibility), COL-100 to COL-107 (shared-content context), COL-160 to COL-165 (shared decks). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

The assistant works on a page and on a deck, and a deck is the shared surface where a generated slide becomes visible to a group at once. These entries state what the assistant may do in a deck, what it may read, and what a group sees.

### COL-480 What the assistant may read in a deck

- **Parent / sub-features:** parent COL-100, children COL-480.1 to COL-480.3
- **What it does:** States the deck material an AI request may include, per member.
- **Rules and edge cases:**
  1. The request may include the slides the member can open, the deck's speaker notes they can read, and attached files they can open.
  2. A slide the member cannot open is excluded and the answer says how many were excluded.
  3. A deck in a workspace where AI is off refuses the request (COL-134).
  4. Material from another deck is included only when the member has it open and can read it.
  5. An answer built from a deck cites the slide numbers it used (COL-101).
  6. A test asserts the exclusion count and the slide citations.
- **Data:** none.
- **API and events:** `POST /api/ai/ask` with `deck_context`; no new event.
- **UI:** the assistant panel in the deck editor with a citation list.
- **Repo placement:** `packages/core/src/ai/deck-context.ts` (new).
- **Dependencies:** COL-100, COL-101, COL-134.
- **Acceptance:**
  - [ ] Readable slides and notes may be included.
  - [ ] Excluded slides are counted.
  - [ ] AI off refuses.
  - [ ] Slide citations appear.
- **Test plan:** unit tests per rule; a permission test with two roles.
- **Sources:** none external.
- **Baseline:** [~] AI context packing exists for pages; decks are not packed.
- **Arabic and RTL:** The panel and citations are Arabic-ready; slide text keeps its own direction.

### COL-481 A generated slide in a shared deck

- **Parent / sub-features:** parent COL-480, children COL-481.1 to COL-481.2
- **What it does:** States how a generated slide enters a deck other members are editing.
- **Rules and edge cases:**
  1. A generated slide is a draft visible only to its requester until they insert it (COL-047).
  2. Inserting writes one version and the slide is attributed to the requester, with the model named in the version note.
  3. Inserting while another member edits the same slide position does not overwrite their text; the generated slide goes after the current slide.
  4. A member without edit access cannot insert.
  5. Undo removes the inserted slide and keeps the version note as a record of what happened.
  6. A test asserts the draft privacy and the insert-after rule.
- **Data:** none.
- **API and events:** insert path; event `deck.slide_inserted`.
- **UI:** an insert action on the draft slide.
- **Repo placement:** `packages/core/src/ai/deck-insert.ts` (new).
- **Dependencies:** COL-480, COL-047, HIS-029.
- **Acceptance:**
  - [ ] A draft is private to the requester.
  - [ ] Insert writes one attributed version.
  - [ ] A busy position inserts after, not over.
  - [ ] Undo keeps the record.
- **Test plan:** unit tests per rule; a concurrent-insert test.
- **Sources:** none external.
- **Baseline:** [ ] Generated slides have no stated path into a shared deck.
- **Arabic and RTL:** The version note is Arabic-ready.

### COL-482 The assistant asked about a slide someone else wrote

- **Parent / sub-features:** parent COL-480, children COL-482.1 to COL-482.2
- **What it does:** States what an answer may repeat about another member's slide text.
- **Rules and edge cases:**
  1. The answer may quote slide text the requester can read, with the slide number.
  2. The answer never names the author of a slide unless the requester can see authorship in the deck.
  3. A quote longer than 300 characters is shortened with an ellipsis and the slide number (proposal).
  4. The answer never reproduces a slide from a deck the requester cannot open.
  5. An answer that quotes a slide is marked as containing quoted material in its metadata (COL-107).
  6. A test asserts the author-naming rule and the quote limit.
- **Data:** none.
- **API and events:** answer metadata; no new event.
- **UI:** quotes render with the slide number.
- **Repo placement:** `packages/core/src/ai/deck-quote.ts` (new).
- **Dependencies:** COL-480, COL-107, COL-101.
- **Acceptance:**
  - [ ] Quotes carry a slide number.
  - [ ] Authors are not named unless visible.
  - [ ] Long quotes are shortened.
  - [ ] No slide from an unreadable deck is reproduced.
- **Test plan:** unit tests per rule; a two-role author test.
- **Sources:** none external; the 300-character limit is our proposal.
- **Baseline:** [ ] No quoting rule exists for another member's slide text.
- **Arabic and RTL:** Quoted slide text keeps its own direction inside an Arabic answer.

### COL-483 Study material generated for a group

- **Parent / sub-features:** parent COL-480, children COL-483.1 to COL-483.2
- **What it does:** States what happens when a member generates study material from a shared deck for a group.
- **Rules and edge cases:**
  1. The generation reads only slides the requesting member can open (COL-056).
  2. The material is private until the member shares it, and sharing follows the deck's member list.
  3. The material names the deck and the slide range it came from.
  4. A member who leaves the workspace keeps material already generated and loses access to the deck.
  5. Regenerating from a changed deck produces new material and leaves the old set intact.
  6. A test asserts the private default and the slide range line.
- **Data:** none.
- **API and events:** generation path; no new event.
- **UI:** a generate action in the deck with the range stated.
- **Repo placement:** `packages/core/src/ai/deck-study.ts` (new).
- **Dependencies:** COL-480, COL-056, COL-164.
- **Acceptance:**
  - [ ] Only readable slides are read.
  - [ ] Material is private by default.
  - [ ] The range is named.
  - [ ] Regeneration keeps the old set.
- **Test plan:** unit tests per rule; a regeneration test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for study material generated from a shared deck.
- **Arabic and RTL:** Generated material is Arabic-ready; slide text keeps its own direction.

### COL-484 Cost of AI work in a shared deck

- **Parent / sub-features:** parent COL-480, children COL-484.1 to COL-484.2
- **What it does:** States whose usage cap a deck AI request counts against.
- **Rules and edge cases:**
  1. A request counts against the requesting member's cap, never the deck owner's (COL-049).
  2. A workspace-level cap applies on top when the owner set one (COL-134).
  3. A request refused by the member's cap names the reset time.
  4. A request refused by the workspace cap names the owner and the reset time.
  5. A generated slide inserted into a shared deck does not charge the deck owner.
  6. A test asserts the two refusal messages and that the owner is not charged.
- **Data:** none.
- **API and events:** cap check in the request path; no new event.
- **UI:** the refusal message in the assistant panel.
- **Repo placement:** `packages/core/src/ai/deck-caps.ts` (new).
- **Dependencies:** COL-480, COL-049, COL-134.
- **Acceptance:**
  - [ ] The requester's cap is charged.
  - [ ] A workspace cap applies on top.
  - [ ] Both refusals name a reset time.
  - [ ] The owner is never charged.
- **Test plan:** unit tests per rule; a two-member cap test.
- **Sources:** none external.
- **Baseline:** [~] Caps exist per member; no rule covers a request made inside a shared deck.
- **Arabic and RTL:** The refusal message is Arabic-ready; times use Western digits.

### COL-485 The assistant while a session is running

- **Parent / sub-features:** parent COL-480, children COL-485.1 to COL-485.2
- **What it does:** States what the assistant does in a deck during a live group session.
- **Rules and edge cases:**
  1. The assistant answers the member who asked and never posts into the session for them.
  2. A generated slide inserted during a session appears for everyone on the next presence update.
  3. The presenter can hide the assistant panel for the session, which hides it for participants only.
  4. An answer never contains material from a slide the presenter hid.
  5. A request during a session counts against the member's cap as usual.
  6. A test asserts the no-auto-post rule and the hidden-slide exclusion.
- **Data:** none.
- **API and events:** session state read by the request path; no new event.
- **UI:** a presenter toggle for the panel.
- **Repo placement:** `packages/core/src/ai/deck-session.ts` (new).
- **Dependencies:** COL-480, COL-164, COL-082.
- **Acceptance:**
  - [ ] Answers go to the asker only.
  - [ ] Inserted slides reach everyone.
  - [ ] Hiding affects participants only.
  - [ ] Hidden slides are excluded from answers.
- **Test plan:** unit tests per rule; a hidden-slide test.
- **Sources:** none external.
- **Baseline:** [ ] No rule covers the assistant during a live deck session.
- **Arabic and RTL:** The presenter toggle label is Arabic-ready.
