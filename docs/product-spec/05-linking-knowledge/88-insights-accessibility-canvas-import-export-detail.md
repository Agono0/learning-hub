# 05.88 State and error detail for graph insight accessibility, JSON Canvas import and export, and scene file interop

Per state and per error detail that deepens KNW-211, KNW-220, KNW-221 and KNW-222. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-02-canvas.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-211, 220, 221 and 222 give the main rules; report accessibility, file validation, fidelity reports and image handling are not written out.

### KNW-1040 [ ] Reading results without the graph

- **Parent / sub-features:** deepens KNW-211. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every computed result is available as a list or table, per KNW-211 rule 1.
- **Rules and edge cases:**
  1. Every computed result is available as a list or table, per KNW-211 rule 1.
  2. A computation in progress is announced as busy.
  3. A completed result is announced once with the row count, per rule 2.
  4. Each report is a labelled region with its own heading, per rule 3.
  5. Its table has a caption naming the computation and graph version.
  6. A path list is an ordered list, per rule 5.
  7. A failed computation is announced with its reason.
  8. A report with zero rows announces an empty state, not silence.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` insight reports (new).
- **Dependencies:** KNW-211
- **Acceptance:**
  - [ ] List always available.
  - [ ] Count announced once.
  - [ ] Ordered path list.
- **Test plan:** accessibility tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1041 [ ] Actions, colour, RTL and zoom

- **Parent / sub-features:** deepens KNW-211. Children .1 rules, .2 states, .3 errors.
- **What it does:** A row action is a button in the tab order and its name carries title, measure and action, per KNW-211 rule 4.
- **Rules and edge cases:**
  1. A row action is a button in the tab order and its name carries title, measure and action, per KNW-211 rule 4.
  2. Cluster colour is paired with its label and a legend is available, per rule 6.
  3. Page titles, cluster labels and tags keep their own direction in reports, per rule 7.
  4. A mixed Arabic and Latin row does not reorder punctuation.
  5. Counts, shares, times and versions use the interface numerals, per rule 8.
  6. A decimal keeps a Latin separator.
  7. At 200 percent zoom a report table scrolls in its container and actions stay reachable, per rule 9.
  8. In right to left layout table columns mirror and the action column sits on the left.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` insight reports (new).
- **Dependencies:** KNW-211
- **Acceptance:**
  - [ ] Name carries measure.
  - [ ] Mixed rows keep order.
  - [ ] 200 percent reachable.
- **Test plan:** RTL and zoom tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1042 [ ] Validation and node mapping

- **Parent / sub-features:** deepens KNW-220. Children .1 rules, .2 states, .3 errors.
- **What it does:** The file is parsed against the JSON Canvas specification, per KNW-220 rule 1.
- **Rules and edge cases:**
  1. The file is parsed against the JSON Canvas specification, per KNW-220 rule 1.
  2. A failing file is refused with the failing path and expected type and nothing is created.
  3. Text, file, link and group nodes map one to one, per rule 2.
  4. An unsupported node type becomes a text node with its raw label and a report note.
  5. A file that is not valid JSON is refused with the line and column.
  6. A file over the size limit is refused before parsing, a labeled proposal of 20 MB.
  7. Positions and sizes copy exactly, per rule 3.
  8. A node outside the visible range is kept and the board opens zoomed to fit.
- **Data:** none new.
- **API and events:** POST import canvas file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-220
- **Acceptance:**
  - [ ] Invalid refused.
  - [ ] Unsupported becomes text.
  - [ ] Positions exact.
- **Test plan:** import validation tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1043 [ ] Edges, files, colours and scale

- **Parent / sub-features:** deepens KNW-220. Children .1 rules, .2 states, .3 errors.
- **What it does:** Edges keep endpoints, sides, labels, colours and arrow ends, per KNW-220 rule 4.
- **Rules and edge cases:**
  1. Edges keep endpoints, sides, labels, colours and arrow ends, per KNW-220 rule 4.
  2. An edge to a missing node is dropped with a report row.
  3. An unresolved local file path becomes a placeholder node listed as unresolved, per rule 5.
  4. Named colours map to tokens and a hex colour stays custom with a note, per rule 6.
  5. An import over 2,000 nodes asks for confirmation with count and estimated time, per rule 7.
  6. A cancel leaves no board and says so.
  7. The import always creates a new board, per rule 8.
  8. A re-import creates a second board and the report says so.
- **Data:** none new.
- **API and events:** POST import canvas file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-220
- **Acceptance:**
  - [ ] Missing node edge dropped.
  - [ ] Hex kept custom.
  - [ ] Re-import new board.
- **Test plan:** import mapping tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1044 [ ] Export fidelity and ids

- **Parent / sub-features:** deepens KNW-221. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every node exports type, position, size, colour and text, per KNW-221 rule 1.
- **Rules and edge cases:**
  1. Every node exports type, position, size, colour and text, per KNW-221 rule 1.
  2. A live page card exports its title as text with a fidelity note.
  3. Edge endpoints reference exported node ids, per rule 2.
  4. Ids are stable across two exports of an unchanged board.
  5. The fidelity report lists each node and edge that lost information with the reason, per rule 4.
  6. The report shows before the download.
  7. Declining after the report cancels the export.
  8. An empty board exports a valid file with no nodes and a note.
- **Data:** none new.
- **API and events:** GET export canvas file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-221
- **Acceptance:**
  - [ ] Ids stable.
  - [ ] Report before download.
  - [ ] Loss listed.
- **Test plan:** export fidelity tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1045 [ ] File names, paths and large exports

- **Parent / sub-features:** deepens KNW-221. Children .1 rules, .2 states, .3 errors.
- **What it does:** The file name keeps the board title sanitized for the file system, per KNW-221 rule 3.
- **Rules and edge cases:**
  1. The file name keeps the board title sanitized for the file system, per KNW-221 rule 3.
  2. A title that sanitizes to empty uses the board id.
  3. Export never writes an absolute local path, per rule 6.
  4. A file node exports a relative reference and the report says the file is not included.
  5. An export over 2,000 nodes streams with progress, per rule 7.
  6. A cancel leaves no partial file.
  7. The round trip test lists known losses so a new loss fails it, per rule 5.
  8. An Arabic title keeps its characters in the file name where the system allows.
- **Data:** none new.
- **API and events:** GET export canvas file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-221
- **Acceptance:**
  - [ ] Sanitized name.
  - [ ] Relative path only.
  - [ ] Cancel leaves none.
- **Test plan:** export path and round trip tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1046 [ ] Scene element mapping

- **Parent / sub-features:** deepens KNW-222. Children .1 rules, .2 states, .3 errors.
- **What it does:** Import maps rectangles, ellipses, diamonds, arrows, text, lines and frames to node and edge types, per KNW-222 rule 1.
- **Rules and edge cases:**
  1. Import maps rectangles, ellipses, diamonds, arrows, text, lines and frames to node and edge types, per KNW-222 rule 1.
  2. A bound arrow becomes an edge attached to two nodes, per rule 2.
  3. An arrow bound to only one shape becomes an edge to a placeholder point node.
  4. Rotation, opacity and stroke styles we do not model become a note on the node, per rule 3.
  5. Each frame becomes a group node and the report lists group names, per rule 5.
  6. A scene that is not valid JSON is refused with the reason.
  7. A scene with an unknown element type imports it as a text note with the type name.
  8. The report counts elements by mapped, noted and skipped.
- **Data:** none new.
- **API and events:** POST import scene file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-222
- **Acceptance:**
  - [ ] Bound arrow kept.
  - [ ] Style notes kept.
  - [ ] Frames become groups.
- **Test plan:** scene mapping tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1047 [ ] Images, unsupported items and safety

- **Parent / sub-features:** deepens KNW-222. Children .1 rules, .2 states, .3 errors.
- **What it does:** An embedded image is extracted to an asset and referenced by the node, per KNW-222 rule 4.
- **Rules and edge cases:**
  1. An embedded image is extracted to an asset and referenced by the node, per KNW-222 rule 4.
  2. An image we cannot decode becomes a placeholder with its file name.
  3. Library items and custom fonts are not imported and the report gives the count affected, per rule 6.
  4. The import never overwrites an existing board, per rule 7.
  5. The import never writes to the source file.
  6. An image over the asset size limit is skipped with a report row.
  7. A scene over 2,000 elements asks for confirmation with the count.
  8. A cancel leaves no partial board and no orphan assets.
- **Data:** none new.
- **API and events:** POST import scene file.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-222
- **Acceptance:**
  - [ ] Image extracted.
  - [ ] No overwrite.
  - [ ] Cancel clean.
- **Test plan:** scene image and safety tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
