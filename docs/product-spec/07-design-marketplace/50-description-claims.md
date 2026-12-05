# 07.50 Design marketplace: what an item description may claim

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 19e12154. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the submission form. Everything below is our design unless a Sources line says otherwise. The review checklist is MKT-3101; this covers the words in a description.

### MKT-5000 A description says what the item does

- **Parent / sub-features:** child of MKT-200, children MKT-5000.1 (shape), MKT-5000.2 (length), MKT-5000.3 (limits)
- **What it does:** Sets the shape of a description, so a reader gets facts rather than a sales page.
- **Rules and edge cases:**
  - 1. A description is 20 to 400 characters and describes what the item shows or does, in the present tense.
  - 2. It may name the sources it reads, the kind of item it is, and what a user will see after installing.
  - 3. It may not include a list of features in bullet form, since the install sheet already lists facts (MKT-3000).
  - 4. It may not include a call to action, an invitation to install, or a request to rate.
  - 5. It may not include contact details, links or a publisher name (MKT-3604 keeps contact out of listings).
  - 6. A description with formatting beyond plain text and line breaks is refused, and the form says plain text only.
  - 7. A test asserts a description with a link is refused.
- **Data:** description text.
- **API and events:** none.
- **UI:** a plain text description field.
- **Repo placement:** submission, moderation.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] 20 to 400 characters.
  - [ ] Present tense, what it does.
  - [ ] No bullets, calls to action, links or contact details.
  - [ ] Plain text only.
- **Test plan:** unit (validation), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no description rules.
- **Arabic and RTL:** Descriptions are written per language; plain text keeps its own direction.

### MKT-5001 Claims a description may not make

- **Parent / sub-features:** child of MKT-5000, children MKT-5001.1 (banned claims), MKT-5001.2 (refusal), MKT-5001.3 (limits)
- **What it does:** Lists the claims that are refused, since a listing is where an overstated promise would reach a user.
- **Rules and edge cases:**
  - 1. A description may not claim a health, medical or therapeutic benefit, including for sleep, anxiety, stress or concentration (AMB-4303 rule 1 is the scene side).
  - 2. It may not claim to improve grades, productivity, memory or focus as an outcome.
  - 3. It may not claim to be official, endorsed, verified, recommended or the best.
  - 4. It may not claim a compatibility it does not have, such as working with another app.
  - 5. It may not claim to be free of a cost if it needs another item to work.
  - 6. A description using a banned claim is refused with the sentence quoted and the rule named.
  - 7. A test asserts each banned claim kind is refused.
- **Data:** claim checks.
- **API and events:** none.
- **UI:** a refusal quoting the sentence.
- **Repo placement:** moderation, submission.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] Five banned claim kinds.
  - [ ] Refusal quotes the sentence and names the rule.
  - [ ] Compatibility claims checked.
  - [ ] Dependency cost claims checked.
- **Test plan:** unit (claim fixtures), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no claim rules.
- **Arabic and RTL:** Claim checks run in the description's own language, with Arabic phrasing reviewed by a reader.

### MKT-5002 Describing what an item reads

- **Parent / sub-features:** child of MKT-5000, children MKT-5002.1 (wording), MKT-5002.2 (mismatch), MKT-5002.3 (limits)
- **What it does:** Keeps the description's account of data use consistent with the declared kinds, since a mismatch is the one a reader would miss.
- **Rules and edge cases:**
  - 1. If a description mentions what the item reads, it must name only declared kinds, using the install sheet's words.
  - 2. A description that mentions a read the item does not declare is refused, and the fix is to correct the declaration or the sentence.
  - 3. A description that stays silent about reads is allowed, since the install sheet carries that information.
  - 4. No description may say an item reads nothing when it declares a kind.
  - 5. A description may not say data stays on the device unless the item declares no network use, which the review checks.
  - 6. The refusal names the sentence and the declaration that disagrees.
  - 7. A test asserts a description mentioning an undeclared read is refused.
- **Data:** description and declarations.
- **API and events:** none.
- **UI:** a refusal naming the sentence.
- **Repo placement:** moderation.
- **Dependencies:** MKT-5000, MKT-3000.
- **Acceptance:**
  - [ ] Only declared kinds named.
  - [ ] Silence about reads allowed.
  - [ ] No reads nothing claim when a kind is declared.
  - [ ] No local only claim without a check.
- **Test plan:** unit (mismatch fixtures), integration (submit a mismatch).
- **Sources:** our design.
- **Baseline:** `[ ]` no description and declaration check.
- **Arabic and RTL:** The check runs per language, using that language's kind names.

### MKT-5003 A description that changes after publication

- **Parent / sub-features:** child of MKT-5000, children MKT-5003.1 (change), MKT-5003.2 (history), MKT-5003.3 (limits)
- **What it does:** Treats a description change as a reviewed change, since the description is what a reader relied on.
- **Rules and edge cases:**
  - 1. A description change goes through review as part of a new version (MKT-4903 rule 2).
  - 2. The previous description is kept in the item's change history, attached to the version it belonged to.
  - 3. The item page always shows the description of the version a reader would install.
  - 4. A description change is never applied silently to a published version.
  - 5. A refusal of a description change leaves the published description in place.
  - 6. No copy says descriptions can be updated at any time without review.
  - 7. A test asserts the live description does not change while a new version is in review.
- **Data:** description per version.
- **API and events:** none.
- **UI:** the description on the version row.
- **Repo placement:** moderation, marketplace pages.
- **Dependencies:** MKT-5000, MKT-4000.
- **Acceptance:**
  - [ ] Reviewed with the version.
  - [ ] Previous description kept in history.
  - [ ] Live version keeps its description during review.
  - [ ] No silent change.
- **Test plan:** integration (change a description), unit (version binding).
- **Sources:** our design.
- **Baseline:** `[ ]` no description change rule.
- **Arabic and RTL:** Each version keeps the description per language it had.

### MKT-5004 A description written for search

- **Parent / sub-features:** child of MKT-5000, children MKT-5004.1 (search), MKT-5004.2 (stuffing), MKT-5004.3 (limits)
- **What it does:** Keeps a description from being written to game the name order search, since search has no relevance score to game.
- **Rules and edge cases:**
  - 1. Search matches names and descriptions by substring (MKT-3602), so there is no ranking to influence.
  - 2. A description that repeats a word more than three times or lists unrelated terms is refused as stuffing, with the repeated word named.
  - 3. A description may not list the names of other items or other publishers.
  - 4. A description may not include a block of keywords separated by commas.
  - 5. The review checks the same rule in every language, including Arabic where word repetition is less visible.
  - 6. No copy promises that a description affects where an item appears, because it does not.
  - 7. A test asserts a keyword list is refused.
- **Data:** description checks.
- **API and events:** none.
- **UI:** a refusal naming the repeated word.
- **Repo placement:** moderation.
- **Dependencies:** MKT-5000, MKT-3602.
- **Acceptance:**
  - [ ] No ranking to influence, stated.
  - [ ] Repetition and keyword lists refused.
  - [ ] Other item names refused.
  - [ ] Checked in every language.
- **Test plan:** unit (stuffing fixtures), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no stuffing rule.
- **Arabic and RTL:** The check runs on Arabic text too, by a reader rather than a word list alone.

### MKT-5005 What description review does not do

- **Parent / sub-features:** child of MKT-5000, children MKT-5005.1 (no editing), MKT-5005.2 (wording), MKT-5005.3 (limits)
- **What it does:** States that the marketplace does not write or rewrite a publisher's description, so a refusal is always the publisher's to fix.
- **Rules and edge cases:**
  - 1. A reviewer refuses and names the problem, and never edits the description.
  - 2. The marketplace does not translate a description (MKT-3701 rule 1 keeps translation with the publisher).
  - 3. No copy says a description was improved or rewritten by the marketplace.
  - 4. The refusal gives the rule and the sentence, and no suggested replacement wording.
  - 5. A publisher can ask what was wrong through the fix list, and the answer is the rule and the sentence again.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no refusal payload contains replacement text.
- **Data:** refusal payload.
- **API and events:** none.
- **UI:** the fix list.
- **Repo placement:** moderation, strings.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] No editing by reviewers.
  - [ ] No translation by the marketplace.
  - [ ] No suggested wording.
  - [ ] No improved or rewritten claim.
- **Test plan:** unit (payload check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
