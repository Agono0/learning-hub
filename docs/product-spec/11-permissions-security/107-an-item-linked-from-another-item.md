# 11.107 An item linked from another item

A link from one item to another can show the target to people who may not read it. These entries say what a link reveals.

### PRM-1106 A link shows only what the reader may see

- **Parent / sub-features:** children PRM-1107, PRM-1108, PRM-1109, PRM-1113
- **What it does:** When item A links to item B, a reader of A sees B's title only if the reader may read B.
- **Rules and edge cases:**
  - 1. The link target is checked per reader at display time and never stored as a title.
  - 2. A reader without access to B sees a stated locked link and no title.
  - 3. A test asserts that the title of B is not in the data sent to a reader without access.
  - 4. The locked link does not say whether B exists or was deleted.
  - 5. The check uses the same rules as a direct open of B (PRM-410).
  - 6. Copying A to another workspace keeps the link locked until B is also copied.
  - 7. The limits say that the author of A knew B's title and may have written it in the text.
- **Data:** the link target id in the item body.
- **API and events:** link resolved and link locked events.
- **UI:** The locked link chip.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1107, PRM-1108, PRM-1109, PRM-1113
- **Acceptance:**
  - [ ] Titles are checked per reader.
  - [ ] Locked links show no title.
  - [ ] The test exists.
  - [ ] Existence is hidden.
  - [ ] The rules match a direct open.
  - [ ] Copies stay locked.
  - [ ] The author limit is stated.
- **Test plan:** a title test, an existence test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no link module exists.
- **Arabic and RTL:** The locked chip is Arabic.

### PRM-1107 Backlinks

- **Parent / sub-features:** parent PRM-1106
- **What it does:** The item B can show which items link to it, and each backlink follows the same per reader check.
- **Rules and edge cases:**
  - 1. A backlink list shows only items the reader may read.
  - 2. The count of backlinks is the count the reader may see, not the true count.
  - 3. A test asserts that the count does not include unreadable items.
  - 4. A backlink from a deleted item is removed.
  - 5. A backlink from a vault item is never shown (ENC-560 explains links to vault content).
  - 6. The limits say that a reader may guess hidden links from a gap in context.
- **Data:** an index of link pairs.
- **API and events:** backlink listed event.
- **UI:** The backlinks panel.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106, ENC-560
- **Acceptance:**
  - [ ] Only readable items are listed.
  - [ ] The count is per reader.
  - [ ] The test exists.
  - [ ] Deleted links go.
  - [ ] Vault links are hidden.
  - [ ] The guess limit is stated.
- **Test plan:** a count test, a vault test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The panel is Arabic.

### PRM-1108 Link previews

- **Parent / sub-features:** parent PRM-1106
- **What it does:** A hover preview shows the first lines of the target only to readers of the target.
- **Rules and edge cases:**
  - 1. The preview runs the same check as the title.
  - 2. A preview shows at most 200 characters, our number.
  - 3. A test asserts that a locked link opens no preview.
  - 4. A preview never loads images from the target.
  - 5. A preview of a redacted section shows the redaction.
  - 6. The limits say that a preview is a copy of what the reader may already open.
- **Data:** none new.
- **API and events:** none.
- **UI:** The preview card.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106, PRM-1107
- **Acceptance:**
  - [ ] The check matches the title check.
  - [ ] The cap is 200.
  - [ ] The test exists.
  - [ ] No images load.
  - [ ] Redaction holds.
  - [ ] The copy limit is stated.
- **Test plan:** a preview test, a redaction test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The preview text direction follows its language.

### PRM-1109 Linking raises a question about sharing

- **Parent / sub-features:** parent PRM-1106
- **What it does:** Linking to an item the audience cannot read is allowed, and the author is told.
- **Rules and edge cases:**
  - 1. The editor says how many readers of A cannot read B before the author saves.
  - 2. The editor offers to share B and never does it silently.
  - 3. A test asserts that a link never changes B's audience.
  - 4. The author needs no right on B to link to it, only the ability to find it.
  - 5. The author sees B's title because they found it, and that is not a grant.
  - 6. The limits say that sharing B is a separate step with its own approval (PRM-1030).
- **Data:** none new.
- **API and events:** link warning event.
- **UI:** The editor note.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106, PRM-1030
- **Acceptance:**
  - [ ] The count is shown.
  - [ ] Sharing is offered, not done.
  - [ ] The test exists.
  - [ ] The author needs no right.
  - [ ] Finding is not a grant.
  - [ ] The separate step limit is stated.
- **Test plan:** a warning test, an audience test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is Arabic.

### PRM-1110 Link graphs and search

- **Parent / sub-features:** parent PRM-1106
- **What it does:** Search over links and the graph view obey the per reader rule.
- **Rules and edge cases:**
  - 1. A graph shows only nodes the reader may read.
  - 2. An edge between two readable nodes is shown even if made by someone else.
  - 3. A test asserts that the graph has no node for a locked item.
  - 4. A path through a locked item is not drawn as a gap or a bridge.
  - 5. Search for a title does not match a locked item.
  - 6. The limits say that a graph can still hint at hidden structure through degree counts, which the graph does not show.
- **Data:** none new.
- **API and events:** graph viewed event.
- **UI:** The graph view.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106, PRM-1107
- **Acceptance:**
  - [ ] Nodes are filtered.
  - [ ] Edges are checked.
  - [ ] The test exists.
  - [ ] Paths hide gaps.
  - [ ] Search skips locked items.
  - [ ] The structure limit is stated.
- **Test plan:** a graph test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The graph labels follow text direction.

### PRM-1111 Moving the target

- **Parent / sub-features:** parent PRM-1106
- **What it does:** When B moves or is renamed, A's link follows by id and shows the new title only to readers of B.
- **Rules and edge cases:**
  - 1. The link is stored by id and never by title or path.
  - 2. A move that removes a reader's access turns the link locked for that reader.
  - 3. A test asserts that a moved item loses no links.
  - 4. A rename is not announced to readers who cannot read B.
  - 5. A link to a deleted B shows a stated removed chip to readers of A.
  - 6. The limits say that a person may have copied the title elsewhere.
- **Data:** none new.
- **API and events:** none.
- **UI:** The chip states.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106
- **Acceptance:**
  - [ ] Links use ids.
  - [ ] Moves can lock links.
  - [ ] The test exists.
  - [ ] Renames stay quiet.
  - [ ] Removed items have a chip.
  - [ ] The copy limit is stated.
- **Test plan:** a move test, a rename test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The chip states are Arabic.

### PRM-1112 Exporting an item with links

- **Parent / sub-features:** parent PRM-1106
- **What it does:** An export keeps links as names only for targets the exporter may read.
- **Rules and edge cases:**
  - 1. A link to a locked target is exported as the text locked link.
  - 2. A link to a readable target is exported with the title and not a live address.
  - 3. A test asserts that an export has no id of an unreadable item.
  - 4. The export notes how many links were locked.
  - 5. A bulk export has the same per reader rule as a single one.
  - 6. The limits say that an exported title is a copy that nobody can recall.
- **Data:** none new.
- **API and events:** export links event.
- **UI:** The export summary.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106
- **Acceptance:**
  - [ ] Locked links are text.
  - [ ] Readable links are names.
  - [ ] The test exists.
  - [ ] The count is noted.
  - [ ] Bulk follows the rule.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The text locked link is Arabic in the Arabic export.

### PRM-1113 What linking cannot promise

- **Parent / sub-features:** parent PRM-1106
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A link cannot hide that two items are related to the author.
  - 2. A link cannot stop a reader from guessing a title.
  - 3. A link cannot recall a title once copied.
  - 4. A link cannot share the target on its own.
  - 5. A link cannot keep a gap from hinting at a missing item.
  - 6. A link cannot protect a title typed into the text.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/links.ts` (new).
- **Dependencies:** PRM-1106
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
