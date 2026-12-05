# 21.39 Shared channel import mapping

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/share-channels/import.ts` (174 lines, fully read): `channelDeckName`, `channelCourseSlug`, `channelCardSourceKey`, `channelItemsToDeckCards` (parse failures reported as issues) and `channelItemsToCourseSpec` (one module, one lesson per item, unique slugs, validated by the LHCF schema before returning). The learner's local copy is imported. Findings: the fallback item key for learner items uses their position, so it shifts on reorder; an empty channel title would fail course validation. The persistence side (db upserts) and the engine payload schemas were not read.

### SOC-2491 Importing a channel is pure and local

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** A subscription's local items map into deck cards or a course, and the learner's own copy is what is imported.
- **Rules and edge cases:**
  - 1. The learner's local content is imported, not the publisher's original.
  - 2. The learner's own edits are included.
  - 3. Items the learner created, with no channel item id, are included.
  - 4. The mapping is pure so every host imports the same way.
  - 5. Saving is done elsewhere, in the db package, and was not read here.
  - 6. Re-import after a channel update refreshes card text in place and keeps the learner's review state, as the header says.
  - 7. The import preview shows counts before saving.
  - 8. A test maps the same items twice and asserts equal output.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:1` to `:26`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:1` to `:26`.
- **Baseline:** `[x]` the mapping exists, the db side `[unverified]`.
- **Arabic and RTL:** Imported titles and text may be Arabic and are shown right to left.

### SOC-2492 Stable names, slugs and card keys

- **Parent / sub-features:** SOC-2491.
- **What it does:** Re-imports land in the same deck, course and cards.
- **Rules and edge cases:**
  - 1. The deck name is the channel title, else Channel plus the channel id.
  - 2. The course slug is slugify of channel plus the channel id, cut to 60 characters.
  - 3. A card source key is channel, the channel id, a slash and the item key.
  - 4. One card exists per channel item and it is updated in place.
  - 5. The same channel always gives the same names.
  - 6. A renamed channel keeps its deck name only if the title is unchanged, a finding.
  - 7. The learner can rename the deck after import, `proposal`.
  - 8. A test asserts the three formats and that an empty title gives the fallback.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:28` to `:41`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:28` to `:41`.
- **Baseline:** `[x]` exists, the rename `[ ]`.
- **Arabic and RTL:** Imported titles and text may be Arabic and are shown right to left.

### SOC-2493 Items to deck cards

- **Parent / sub-features:** SOC-2491.
- **What it does:** Each item that parses as a card payload becomes a draft card.
- **Rules and edge cases:**
  - 1. A draft holds item key, front, back, an optional hint and tags.
  - 2. The item key is the channel item id, else local plus the item position.
  - 3. Finding: the local key depends on position, so reordering learner items changes their keys.
  - 4. An item that does not parse is reported as an issue and not dropped silently.
  - 5. An issue holds the item key and a message listing each failing field path.
  - 6. The path is shown as root when empty.
  - 7. The issues list is shown to the learner before saving.
  - 8. A test with one good and one bad item asserts one card and one issue naming the field.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:43` to `:84`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:43` to `:84`.
- **Baseline:** `[x]` exists, the preview list `[ ]`.
- **Arabic and RTL:** Imported titles and text may be Arabic and are shown right to left.

### SOC-2494 Items to a course

- **Parent / sub-features:** SOC-2491.
- **What it does:** All lesson items become one module in a course spec.
- **Rules and edge cases:**
  - 1. There is one module with one lesson per item, in order.
  - 2. A lesson slug comes from the item key, cut to 50, else lesson plus its number.
  - 3. A repeated slug gets a dash and a number from 2 up.
  - 4. The objective is the first objective, else Understand plus the title.
  - 5. The summary lists objectives joined by semicolons, else the title.
  - 6. The theory is one block with the title as heading and the body.
  - 7. Estimated minutes pass through when given.
  - 8. A test with two items with the same key asserts slugs a and a-2.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:86` to `:138`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:86` to `:138`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Objective and summary fallbacks are English text, a gap for Arabic.

### SOC-2495 Course wrapper and validation

- **Parent / sub-features:** SOC-2491.
- **What it does:** The course spec is checked before it leaves core.
- **Rules and edge cases:**
  - 1. With no valid lesson the result has no spec and keeps the issues.
  - 2. The spec has version 1, the channel course slug, the channel title and the author handle.
  - 3. The description is the channel description, else a line naming the channel id and the author handle.
  - 4. The version is the channel's current version as text, and the track is Shared channels.
  - 5. The spec is validated by the course schema and a failure adds an issue named course.
  - 6. Finding: an empty channel title would fail the schema and block the whole import.
  - 7. The author handle is public channel data and no other personal data is added.
  - 8. A test with a blank title asserts no spec and a course issue.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:140` to `:174`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:140` to `:174`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Imported titles and text may be Arabic and are shown right to left.

### SOC-2496 No money and no ranking in imports

- **Parent / sub-features:** SOC-2491.
- **What it does:** An import is free study content and says nothing about who published it.
- **Rules and edge cases:**
  - 1. Nothing here reads or sets a price.
  - 2. The import adds no rating of the publisher.
  - 3. The author handle is shown as text only.
  - 4. A channel is not a ranking surface.
  - 5. Importing creates no obligation to the publisher.
  - 6. The learner can leave the channel and keep their copy, `proposal`.
  - 7. The preview says the copy is theirs.
  - 8. A test scans the output keys for price, rank and score and asserts none.
- **Data:** a deck or a course built from channel items, no new tables here.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/share-channels/import.ts`:`:1` to `:15` and `:144` to `:162`.
- **Dependencies:** SOC-2491.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/share-channels/import.ts`:`:1` to `:15` and `:144` to `:162`.
- **Baseline:** `[x]` by the code, the note `[ ]`.
- **Arabic and RTL:** Imported titles and text may be Arabic and are shown right to left.
