# 05.08 Direction and accessibility index for the linking lane

An index over the entries in `05-linking-knowledge`. It states the direction and accessibility contract the lane shares, sorts the entries into direction classes, and gives the test matrix a reviewer runs. It adds no feature and no entry id, and it is not counted as an entry.

Read it with `00-entry-template.md`. Where an entry's own Arabic and RTL line is more specific, the entry wins.

## Part 1. The contract

1. Graph, canvas, mind map and constellation geometry is direction neutral. A node's coordinates do not change when the interface direction changes, and a saved board opens at the same positions in both directions.
2. What mirrors on a board is the chrome, not the content: toolbars, panels, the inspector, the zoom control cluster and the minimap corner. The minimap sits in the lower left in LTR and the lower right in RTL so it never covers the reading edge.
3. Text inside a node, a card, a sticky note or an edge label renders in its own direction, and the node box does not resize when direction changes, so a layout does not reflow on a direction switch.
4. Wrapping measures Arabic text by grapheme clusters, so a word is never split inside a letter join, and mixed text uses the Unicode bidi algorithm rather than a manual reorder.
5. Canvas export, board export and print output use the direction of the board content, not the direction of the exporting device, so a shared board looks the same to everyone.
6. Numbers on these surfaces (node counts, scores, mastery percentages, hop counts, link counts) follow the interface numeral setting, and a score or a percentage keeps a Latin decimal separator so it can be read as a number.
7. Link targets typed in Arabic resolve against Arabic titles with the same normalization search uses (diacritics and tatweel folded), and an unresolved target label shows the typed text in its own direction.
8. A keyboard path exists for every board and graph action: create a node, connect two nodes, move a selection, pan, zoom, open the inspector, export. A canvas that requires a pointer fails the lane.
9. Focus order on a board follows reading order in the interface direction, and a graph node list view exists as the accessible alternative to the spatial view. The list is the same data with the same actions, not a reduced fallback.
10. Every color-coded thing (group color, edge color, mastery band, link type) also carries a label or a pattern, and a legend is available on the surface that uses the color.
11. Every animated thing (force layout settling, time-lapse, live cursors, laser pointer, follow mode) honors reduced motion, and each has a static equivalent.
12. Live collaboration states are announced: someone joined, someone is following, someone moved a node. Announcements are coalesced so a busy board does not flood a screen reader.
13. Ink and pressure input has a keyboard and touch equivalent for every tool, and the eraser has an undo that restores the stroke rather than redrawing it.
14. A panel that lists links, backlinks, mentions or suggestions names its count in its heading, and a count change is announced once.
15. Export and print dialogs state scope, direction and numeral handling before they run, and the produced file is checked in both directions.
16. Text zoom to 200 percent keeps a board usable by scrolling the canvas inside its container, never by shrinking the interface.

## Part 2. Surfaces by file

| File                                            | Direction class                                                                      | Accessibility surface                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `01-links-graph-canvas.md`                      | Link text own direction, path separators isolated, JSON Canvas coordinates untouched | Backlinks panel is a labelled region with a count, hover preview has a focus equivalent |
| `02-canvas-boards.md`                           | Chrome mirrors, node content does not                                                | Keyboard create and connect, list view alternative, minimap labelled                    |
| `03-graph-view.md`                              | Geometry neutral, panel chrome mirrors                                               | Graph list view, filters as a form, time-lapse has a static mode                        |
| `04-embeds-and-transclusion.md`                 | Embedded content keeps its own direction inside the host page                        | Embed has a heading and a source link, cycle error is text                              |
| `05-whiteboard-tools-and-ink.md`                | Tools are geometry only, selection counts follow numerals                            | Every tool has a keyboard path, stylus optional, palm rejection stated                  |
| `06-mindmap-constellation-knowledge-space.md`   | Reading side changes alignment only, top to bottom order fixed                       | Studio panels labelled, assessment states announced                                     |
| `07-backlink-analytics-suggestions-mentions.md` | Counts follow numerals, snippets keep own direction                                  | Regions with counts, live region for count changes, mark element for matches            |

## Part 3. Direction classes per entry group

- Geometry neutral, chrome mirrors: KNW-060 to KNW-079, KNW-080 to KNW-094, KNW-100 to KNW-112, KNW-140 to KNW-153.
- Own-direction text inside a host surface: KNW-001 to KNW-005, KNW-010, KNW-020, KNW-031 to KNW-033, KNW-050 to KNW-052, KNW-120 to KNW-128, KNW-160 to KNW-169.
- Numeral rules decide the display: KNW-073, KNW-074, KNW-091, KNW-103 to KNW-110, KNW-147, KNW-160, KNW-161, KNW-168.
- Forwarding notes that own no direction behavior: KNW-005, KNW-010, KNW-030, KNW-040, KNW-041.

## Part 4. Test matrix

| Task                                | Keyboard path                                         | Announcement                   | Pass condition                                        |
| ----------------------------------- | ----------------------------------------------------- | ------------------------------ | ----------------------------------------------------- |
| Create a node and connect two nodes | Tool shortcut, place with arrows, connect mode, Enter | Node created, edge created     | Board is fully usable without a pointer               |
| Read backlinks                      | Tab to panel, arrows through rows                     | Panel name with count          | Count in heading matches the row count                |
| Link an unlinked mention            | Panel action, Enter                                   | Linked, count updated          | Only the matched span changed                         |
| Filter a graph                      | Tab to filters, space to toggle, Enter to apply       | Filter applied with node count | List view shows the same result set                   |
| Export a board                      | Menu, export, confirm                                 | Export started, then done      | Exported file keeps node positions and text direction |
| Run a constellation session         | Tab to start, Enter                                   | Question, answer, result       | Result announced with the mastery change              |
| Play a time-lapse                   | Control, Enter                                        | Frame date                     | Reduced motion shows the static frame list instead    |

Each row runs in `ltr` and in `rtl` with Arabic content and Arabic-Indic numerals, and once at 200 percent zoom.

## Part 5. Review checklist

- [ ] Every entry states whether its surface mirrors, and names what does not mirror.
- [ ] Every pointer action names a keyboard path.
- [ ] Every color code has a label, pattern or legend.
- [ ] Every animation has a reduced-motion equivalent.
- [ ] Every count and score names its numeral rule.
- [ ] Every export and print entry states the direction it writes.
- [ ] The test matrix passes in both directions and at 200 percent zoom.

## Baseline

[~] `apps/web/app/{canvas,graph,mindmap,constellation,knowledge-space}/page.tsx` and `apps/web/src/ui/InkPad.tsx` exist and render in a Latin interface with no direction setting. `packages/core/src/a11y/wcag.ts` holds a checklist. Nothing in this lane reads a direction, numeral or calendar setting today, so every rule above is a target.

## Sources

Our design. `../research/obsidian-inventory-02-canvas.md`, `../research/obsidian-inventory-04-graph.md`, `../research/excalidraw-inventory-01.md` and `../research/tldraw-inventory-02.md` describe board and graph surfaces only and are not support for any direction or accessibility rule here.

## Arabic and RTL

This page is the direction contract for the lane: geometry stays fixed, chrome mirrors, node text keeps its own direction, and the numeral and calendar settings decide every count and score.
