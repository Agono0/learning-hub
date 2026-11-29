# 07.154 Design marketplace: a description that names another design

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Claims in a description are MKT-5000 and a design that uses another design is MKT-12000. Listings are read through `packages/db/src/repos/online.ts`.

### MKT-15400 A description that names another design

- **Parent / sub-features:** child of MKT-5000, children MKT-15400.1 (the words), MKT-15400.2 (the listing), MKT-15400.3 (limits)
- **What it does:** Keeps a listing honest when its description names another publisher's design as a requirement.
- **Rules and edge cases:**
  - 1. A description may name another design as something the item works with and the app never shows that as an install of it.
  - 2. The app shows the named design as a link to its listing and the app never installs it for the reader.
  - 3. The app never shows the named design's name as part of this item's name.
  - 4. A description that names a design which does not exist stays as written and the app never shows a link for it.
  - 5. The app never counts a mention as a dependency, on the rule in MKT-2600.
  - 6. The app never shows the named design's publisher as this item's publisher, on the rule in MKT-9000.
  - 7. The app never shows a line about a name in a description.
- **Data:** description text stored as written.
- **API and events:** none.
- **UI:** the item page's description; states: name linked, name plain.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-5000, MKT-12000, MKT-9000.
- **Acceptance:**
  - [ ] Link to the named design.
  - [ ] Nothing installed.
  - [ ] Name kept separate.
  - [ ] No link for a missing design.
  - [ ] Publisher unchanged.
- **Test plan:** unit (description with a name), manual script (open a listing naming another design).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds listing text at commit 37105ab and no rule covers naming another design.
- **Arabic and RTL:** The link keeps the description's direction and a name in another script stays in its own.

### MKT-15401 A description that claims an item does something it does not

- **Parent / sub-features:** child of MKT-15400, children MKT-15401.1 (the claim), MKT-15401.2 (the reader), MKT-15401.3 (limits)
- **What it does:** Keeps a claim the app can check from being shown as a fact about an item.
- **Rules and edge cases:**
  - 1. A description that claims a feature the item does not have stays as the publisher wrote it and the app never adds a mark of its own to agree.
  - 2. The app never shows a claim as a badge beside the item's name.
  - 3. The app shows the item's own settings and files as the facts and the app never shows a claim above them.
  - 4. The app never removes a claim on its own and never edits a description.
  - 5. The app keeps the reader's report route beside the description, on the rule in MKT-11200.
  - 6. The app never shows a line telling the reader a claim may be wrong.
  - 7. The app never counts a claim's words as the item's own settings.
- **Data:** description text stored as written.
- **API and events:** none.
- **UI:** the item page; states: claim present, settings shown.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15400, MKT-11200, MKT-11900.
- **Acceptance:**
  - [ ] Claim unchanged.
  - [ ] No badge added.
  - [ ] Settings shown as facts.
  - [ ] Report route beside it.
  - [ ] No line added.
- **Test plan:** copy review, manual script (open a listing with a claim, read its settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a claim in a description at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15402 A description that names a person

- **Parent / sub-features:** child of MKT-15400, children MKT-15402.1 (the name), MKT-15402.2 (the page), MKT-15402.3 (limits)
- **What it does:** Keeps a person's name in a description from becoming a link to their account or a claim of endorsement.
- **Rules and edge cases:**
  - 1. A person's name in a description stays plain text and the app never turns it into a link to an account.
  - 2. The app never shows the name as an endorsement of the item.
  - 3. The app never shows a line saying the person approved the item.
  - 4. The app never notifies the person that their name appears in a description.
  - 5. The app never searches for the person's account from the name.
  - 6. The app keeps the name as the publisher wrote it and never corrects its spelling.
  - 7. The app never counts a name in a description as a mention of a publisher.
- **Data:** description text stored as written.
- **API and events:** none.
- **UI:** the item page's description; states: name plain.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15400, MKT-9000.
- **Acceptance:**
  - [ ] Name stays plain.
  - [ ] No endorsement shown.
  - [ ] No notification sent.
  - [ ] No account lookup.
  - [ ] Spelling kept.
- **Test plan:** copy review, manual script (open a listing naming a person).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a person's name in a description at commit 37105ab.
- **Arabic and RTL:** A name in another script keeps its own direction inside the description.

### MKT-15403 A description edited after a reader saved the item

- **Parent / sub-features:** child of MKT-15400, children MKT-15403.1 (the edit), MKT-15403.2 (the saved item), MKT-15403.3 (limits)
- **What it does:** Shows a reader the current description without moving their saved item or their note.
- **Rules and edge cases:**
  - 1. An edited description shows in its new form on the reader's next load and the app never keeps the old text.
  - 2. The app keeps the reader's own note on the saved item and the app never replaces it with the description, on the rule in MKT-14200.
  - 3. The app keeps the saved item's place in the list and the app never moves it for an edit.
  - 4. The app never shows the old and the new description together.
  - 5. The app never tells the reader that a description changed.
  - 6. An edit that names another design shows its link on the next load and the app never leaves a broken link.
  - 7. The app never counts an edit as a new listing.
- **Data:** description text with the listing's own update time.
- **API and events:** the publisher's listing write replaces the description.
- **UI:** the item page and the saved list; states: edited, saved.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15400, MKT-14200, MKT-6400.
- **Acceptance:**
  - [ ] New text shown.
  - [ ] Reader's note kept.
  - [ ] Saved place kept.
  - [ ] Not both versions.
  - [ ] Not counted as new.
- **Test plan:** unit (description edit), manual script (save an item, edit its description, reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a description edited after a save at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15404 What a description never does

- **Parent / sub-features:** child of MKT-15400, children MKT-15404.1 (no install), MKT-15404.2 (no report), MKT-15404.3 (limits)
- **What it does:** Keeps a description from installing anything, promising anything or reaching the reader as a message.
- **Rules and edge cases:**
  - 1. A description never installs anything and the app never acts on a link inside it beyond opening the listing.
  - 2. The app never shows a description as a promise the app will keep.
  - 3. The app never sends a reader a message about a description.
  - 4. The app never reports what a description says and never counts its words.
  - 5. The app never shows a description on a page's block, on the rule in MKT-10300.
  - 6. The app never translates a description into another language on its own, on the rule in MKT-9200.
  - 7. The help states in one sentence that a description is written by the item's publisher.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15400, MKT-10300, MKT-9200.
- **Acceptance:**
  - [ ] Nothing installed.
  - [ ] No promise shown.
  - [ ] No message sent.
  - [ ] Nothing counted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a listing with links in its description).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a description may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
