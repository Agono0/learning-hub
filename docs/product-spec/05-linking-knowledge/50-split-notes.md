# 05.50 Split a note

**Status:** reachable - `packages/core/src/knowledge/split.ts` exists and the import graph reaches it; `packages/core/tests/split.test.ts` imports it; not driven in a browser.

Extracting part of a note into a new linked note.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No extract feature exists.

### KNW-630 [ ] Extract selection

- **Parent / sub-features:** parent KNW-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** A selection can be extracted into a new note.
- **Rules and edge cases:**
  1. A selection can be extracted into a new note.
  2. The new note title is the first line cut at 80 characters, editable.
  3. The selection is replaced by a link or an embed, by choice.
  4. Block ids in the selection are kept.
  5. Extract needs edit rights on the source.
  6. Empty selection is refused.
  7. Max selection is 20000 characters.
  8. The extract is one undo step.
- **Data:** none.
- **API and events:** `POST /api/notes/[id]/extract` {range, mode}.
- **UI:** selection menu action.
- **Repo placement:** `packages/core/src/knowledge/extract.ts` (new).
- **Dependencies:** block references (05.16)
- **Acceptance:**
  - [x] Empty is refused.
  - [x] Block ids survive.
  - [ ] One undo.
- **Test plan:** extract tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 2, 5, 6, 7 and 8 as pure planning in `packages/core/src/knowledge/split.ts`: `planExtract` clamps the range, refuses an empty selection and a selection over 20000 characters, and takes the title from the first line of content cut at 80; `applyExtract` writes the replacement link or embed, refuses without edit rights on the source, and returns the source text it leaves behind, block ids included. The undo step (rule 8) is the caller's: this module plans, it does not write.
- **Arabic and RTL:** Direction taken from the text.

### KNW-631 [ ] Split by headings

- **Parent / sub-features:** parent KNW-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Split by heading level 1, 2 or 3 creates one note per section.
- **Rules and edge cases:**
  1. Split by heading level 1, 2 or 3 creates one note per section.
  2. A preview lists new titles and counts.
  3. Duplicate titles get numeric suffix.
  4. The source keeps an index of links.
  5. Maximum 50 notes per split.
  6. Content before the first heading stays in the source.
  7. Tags are copied to each new note.
  8. The split is one transaction.
- **Data:** none.
- **API and events:** `POST /api/notes/[id]/split`.
- **UI:** split dialog.
- **Repo placement:** `packages/core/src/knowledge/split.ts` (new).
- **Dependencies:** merge notes (05.49)
- **Acceptance:**
  - [x] 51 sections are refused.
  - [x] Titles are made unique.
  - [ ] Transaction is atomic.
- **Test plan:** split tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1, 3, 5, 6 and 7 in `packages/core/src/knowledge/split.ts`: `planSplitByHeadings` makes one note per section at level 1, 2 or 3, ignores headings inside code, keeps content before the first heading as the source preamble, refuses more than 50 sections, numbers duplicate titles (`uniqueTitle`), and copies the source tags. Rules 2 (a preview), 4 (an index of links) and 8 (one transaction) belong to the dialog and the write, not to this module.
- **Arabic and RTL:** Index keeps note direction.

### KNW-632 [ ] Links after a split

- **Parent / sub-features:** parent KNW-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Incoming links to the source stay on the source.
- **Rules and edge cases:**
  1. Incoming links to the source stay on the source.
  2. Links inside moved text keep targets.
  3. Heading links to a moved heading are retargeted to the new note.
  4. Block references to moved blocks follow the block.
  5. Backlinks counts are recomputed.
  6. Broken results are reported.
  7. Unresolvable links are listed, not guessed.
  8. Report shows counts.
- **Data:** none new.
- **API and events:** same routes.
- **UI:** report panel.
- **Repo placement:** `packages/core/src/knowledge/split-links.ts` (new).
- **Dependencies:** aliases and rename (05.15)
- **Acceptance:**
  - [ ] Heading links retarget.
  - [ ] Unresolved are listed.
  - [ ] Counts are exact.
- **Test plan:** link tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Report translated.

### KNW-633 [ ] Properties and metadata on split

- **Parent / sub-features:** parent KNW-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** New notes inherit space and visibility from the source.
- **Rules and edge cases:**
  1. New notes inherit space and visibility from the source.
  2. Created time is now; a source link is stored.
  3. Tags copy; aliases do not.
  4. Custom properties copy only if chosen.
  5. Owner is the person who split.
  6. A relation to the source can be added.
  7. Locked source blocks split.
  8. Metadata choices are remembered per person.
- **Data:** `notes.extracted_from`. New migration, number assigned at implementation.
- **API and events:** same routes.
- **UI:** options in the dialog.
- **Repo placement:** `packages/core/src/knowledge/split-meta.ts` (new).
- **Dependencies:** relation edges (05.40)
- **Acceptance:**
  - [x] Aliases do not copy.
  - [x] Visibility inherits.
  - [ ] Locked blocks.
- **Test plan:** meta tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 5 in `packages/core/src/knowledge/split.ts`: `inheritSplitMeta` copies space and visibility from the source, copies tags, leaves aliases behind, copies custom properties only when they are named, sets the splitter as owner, stamps created time and stores `extractedFrom`. Rule 8, remembering the choices per person, and rule 7, locked blocks, are not built.
- **Arabic and RTL:** Labels translated.

### KNW-634 [ ] Undo and limits of split

- **Parent / sub-features:** parent KNW-630. Children .1 rules, .2 states, .3 errors.
- **What it does:** Undo is available for 24 hours.
- **Rules and edge cases:**
  1. Undo is available for 24 hours.
  2. Undo merges new notes back and restores text.
  3. Edits to new notes after split are kept in the source as appended text.
  4. Undo is blocked if a new note was shared.
  5. History records the split on the source.
  6. Audit event is written.
  7. The split job times out at 30 seconds with a clear error.
  8. A timeout changes nothing.
- **Data:** none new.
- **API and events:** `POST /api/notes/split/[id]/undo`.
- **UI:** undo toast.
- **Repo placement:** `packages/core/src/knowledge/split-undo.ts` (new).
- **Dependencies:** history (04.22)
- **Acceptance:**
  - [ ] Shared note blocks undo.
  - [ ] Timeout is atomic.
  - [ ] Window is 24 hours.
- **Test plan:** undo tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Toast translated.
