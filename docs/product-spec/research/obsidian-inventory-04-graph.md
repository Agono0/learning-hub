# Obsidian research - Area 2: Graph view

Docs-only research for the Learning Hub feature spec. Source fetched 2026-11-29 at 00:40:34 EET (measured from the fetch tool's timing output): https://help.obsidian.md/Plugins/Graph+view. Supporting framing from https://help.obsidian.md/obsidian, fetched in the same batch. No Learning Hub status is claimed.

Provenance tags: [V] source-stated; [D] dated or version-bound; [I] inferred proposal; [U] not stated.
Checkboxes are proposed acceptance tests, not executed results.

This is the smallest area in the set: one official page documents it. Rather than pad, the unknowns section is longer than usual and lists what a spec would have to decide without documentation.

---

## 1. What the graph is

### 1.1 A projection of links, not a separate store

- **Behavior/UX** [V]: Graph view is a core plugin that visualizes relationships between notes. Circles are notes (nodes); lines are internal links between two nodes.
- **Testable detail** [V]: The graph is not authored: there is no documented way to add an edge from the graph itself. Every edge corresponds to an internal link in a note.
- **Data model hint (proposal)** [I]: the graph should be a read-only projection over the link index (source note, target note, link kind), computed on demand, so a link edit updates the graph without a separate graph file.
- **Proposed tests (not run)**:
  - [ ] Adding an internal link between two notes creates one edge between their nodes.
  - [ ] Removing the link removes the edge and nothing else.
  - [ ] No graph operation creates a link that does not exist in a note.

### 1.2 Node size reflects inbound references

- **Behavior/UX** [V]: The more nodes that reference a given node, the bigger it gets.
- **Testable detail** [V]: A separate "Node size" display setting scales the circles, so size is both a data signal (reference count) and a user-controlled scale.
- **Data model hint (proposal)** [I]: node weight = inbound link count; keep the weight and the display multiplier separate so a user's scaling preference never changes the underlying ranking.
- **Proposed tests (not run)**:
  - [ ] A note with five backlinks renders larger than a note with one, at equal display settings.
  - [ ] Changing node size scaling preserves the relative order of node sizes.
  - [ ] A note with zero inbound links renders at the minimum size, not invisible.

### 1.3 Opening and disabling

- **Behavior/UX** [V]: Open it with the command "Graph view: Open graph view". It is a core plugin, so it can be disabled like any other.
- **Testable detail** [V]: The page documents no separate window mode; the graph opens as a view.
- **Data model hint (proposal)** [I]: a graph view should be a normal view type with persisted per-pane settings if it can be opened in more than one pane, which the page does not discuss [U].
- **Proposed tests (not run)**:
  - [ ] The command opens the graph when the plugin is enabled and is absent when it is disabled.
  - [ ] Two graph panes, if supported, can hold different filters without affecting each other.

---

## 2. Interaction

### 2.1 Hover, click, context menu

- **Behavior/UX** [V]: Hovering a circle highlights that note's connections; clicking a node opens that note; right-clicking opens a context menu with the actions available for that note.
- **Testable detail** [V]: The right-click menu is the note's menu, not a graph-specific one, so the graph reuses the file action surface.
- **Data model hint (proposal)** [I]: hover highlighting needs an adjacency lookup per node; on a large graph that must be precomputed rather than traversing all edges per pointer move.
- **Proposed tests (not run)**:
  - [ ] Hovering a node highlights exactly its incident edges and their other endpoints.
  - [ ] Moving the pointer away clears the highlight.
  - [ ] Clicking a node opens the note in the current tab (or the documented target).
  - [ ] The right-click menu offers the same file actions as the file explorer.

### 2.2 Navigation

- **Behavior/UX** [V]: Zoom with the scroll wheel or the `+` and `-` keys; move the graph by dragging or with the arrow keys; holding `Shift` speeds up keyboard movement.
- **Testable detail** [V]: The graph pans rather than scrolling a document, so wheel behavior differs from the editor's.
- **Data model hint (proposal)** [I]: viewport state (center, zoom) should persist per graph view so reopening returns to the same place.
- **Proposed tests (not run)**:
  - [ ] Wheel zoom keeps the point under the cursor stable.
  - [ ] Arrow keys pan and Shift+arrow pans faster by a documented factor.
  - [ ] Reopening the graph restores the last viewport.

---

## 3. Filters

### 3.1 What the filters control

- **Behavior/UX** [V]: The Filters section decides which nodes appear: "Search files" filters notes by a search term; Tags toggles whether tags appear; Attachments toggles whether attachments appear; "Existing files only" limits the graph to notes that exist in the vault; Orphans toggles notes without any links.
- **Testable detail** [V]: The search field accepts the app's full search syntax, not a substring match. Files matching the user's excluded-file patterns never appear in the graph, regardless of these filters.
- **Testable detail** [V]: "Existing files only" exists because a note does not need to exist to be linked to it. [I] That implies unresolved link targets can appear as nodes when the toggle is off; the page does not say how such nodes are labelled or whether they can be opened.
- **Data model hint (proposal)** [I]: model filters as a query over the node set (text query, include tags, include attachments, only existing, include orphans) evaluated before layout, so hidden nodes do not affect the simulation.
- **Proposed tests (not run)**:
  - [ ] A filter term hides non-matching notes and their now-dangling edges.
  - [ ] Turning tags off removes tag nodes and does not delete the notes that carry them.
  - [ ] Turning attachments off removes attachment nodes.
  - [ ] With "Existing files only" off, a link to a non-existent note shows a distinct node state.
  - [ ] An excluded file never appears even when the filter term matches it.

### 3.2 Orphans

- **Behavior/UX** [V]: Orphans are notes without any links, and the toggle decides whether they are drawn.
- **Testable detail** [V]: "Without any links" is not further defined on the page: inbound only, outbound only, or either is unstated [U].
- **Data model hint (proposal)** [I]: define orphan as zero degree (no inbound and no outbound) and expose the definition in the UI, because the alternative (no inbound only) produces very different graphs.
- **Proposed tests (not run)**:
  - [ ] A note with only outbound links is classified according to the chosen definition, and the UI states it.
  - [ ] Turning orphans on adds them without scrambling the positions of connected nodes.

---

## 4. Groups

### 4.1 Saved color groups from queries

- **Behavior/UX** [V]: "New group" takes a search term for the notes to include and a color; membership is defined by that query, and groups distinguish sets of notes by color.
- **Testable detail** [V]: Group queries use the same search syntax as the filter field.
- **Data model hint (proposal)** [I]: a group is a named saved query plus a color, evaluated at render time; overlapping groups need a documented precedence rule, which the page does not give [U].
- **Proposed tests (not run)**:
  - [ ] A group with a tag query colors every note carrying that tag.
  - [ ] A note matching two groups resolves to one color by a documented precedence.
  - [ ] Editing a group's query recolors the graph immediately.
  - [ ] Groups persist with the vault across restarts.

---

## 5. Display settings

### 5.1 Visual controls

- **Behavior/UX** [V]: Display controls: Arrows toggles link direction; Text fade threshold controls text transparency for node names; Node size controls circle size; Link thickness controls line width; Animate starts a time-lapse.
- **Testable detail** [V]: "Restore default settings" in the settings box resets changes.
- **Data model hint (proposal)** [I]: these are view preferences, not data; store them per user per vault and never let them affect the link index.
- **Proposed tests (not run)**:
  - [ ] Enabling arrows shows direction on every edge and survives reload.
  - [ ] The text fade threshold hides labels below the threshold without hiding the nodes.
  - [ ] Link thickness changes do not change layout.
  - [ ] Restore defaults returns every display control to its initial value.

### 5.2 Forces

- **Behavior/UX** [V]: Forces controls the simulation: Center force (how compact the graph is; higher gives a more circular shape), Repel force (how much nodes push apart), Link force (the pull on each link, described as the tightness of a rubber band), Link distance (length of the lines).
- **Testable detail** [V]: These are exposed as user controls, so the layout is tunable rather than a fixed algorithm from the user's point of view.
- **Data model hint (proposal)** [I]: a force-directed layout with four named parameters maps to center strength, charge/repulsion, spring stiffness and rest length; expose exactly those four rather than internal solver knobs.
- **Proposed tests (not run)**:
  - [ ] Increasing center force produces a visibly more compact graph at the same node count.
  - [ ] Increasing link distance lengthens edges without changing topology.
  - [ ] Layout settles within a bounded time for the largest supported graph.
  - [ ] Force changes do not alter saved filters or groups.

### 5.3 Time-lapse

- **Behavior/UX** [V]: The Animate action plays notes and attachments in chronological order based on their creation time, so the graph builds up over time.
- **Testable detail** [V]: The ordering key is creation time, not modification time.
- **Data model hint (proposal)** [I]: a time-lapse needs a creation timestamp per file that survives rename and sync, plus playback controls (play, pause, scrub), which the page does not describe [U].
- **Proposed tests (not run)**:
  - [ ] Playing the animation reveals nodes in ascending creation time.
  - [ ] A file with an unknown creation time is handled without breaking the sequence.
  - [ ] Playback can be stopped and the full graph restored.

---

## 6. Local graph

### 6.1 Ego network around the active note

- **Behavior/UX** [V]: "Open local graph" shows notes connected to the active note rather than the whole vault, and supports the same settings as the global graph.
- **Testable detail** [V]: A depth slider controls how many hops are shown; each level adds notes connected to the notes revealed at the previous level.
- **Data model hint (proposal)** [I]: this is a breadth-first expansion from a focus node with a hop limit, so the natural implementation is a cached adjacency map plus a depth-bounded traversal, recomputed when the active note changes.
- **Proposed tests (not run)**:
  - [ ] Depth 1 shows only direct neighbors; depth 2 adds their neighbors.
  - [ ] Switching the active note rebuilds the local graph for the new note.
  - [ ] Direction of traversal (inbound, outbound, both) is defined and documented.
  - [ ] The depth slider does not affect the global graph.

---

## 7. Data-model sketch (proposal, inferred)

```
graph_node { file_id, label, kind(note|attachment|tag), exists, created_at, weight }
graph_edge { source_id, target_id, kind(link|tag|attachment), direction }
graph_view { filters{query, tags, attachments, existing_only, orphans}, groups[{query, color}],
             display{arrows, fade, node_size, link_thickness},
             forces{center, repel, link, distance}, viewport{center, zoom} }
```

- [I] Weights derive from inbound link counts; tag and attachment nodes exist only when their toggles are on; excluded files are filtered before layout.

## 8. Unknowns and open questions

- [U] Whether the graph is available on mobile (the page describes desktop interaction only: hover, right-click, wheel, arrow keys).
- [U] Performance ceiling and whether rendering is virtualized for large vaults.
- [U] Whether unresolved link targets appear as nodes, and how they are distinguished if they do.
- [U] Whether tag nodes are edges (note-to-tag) or nodes with their own size rule.
- [U] Whether attachments are linked by embed, by link, or both.
- [U] Whether the graph layout is saved per vault or recomputed on every open.
- [U] Whether groups can use property filters or only text and tag queries.
- [U] Whether the local graph can pin a note other than the active one.
- [U] Whether canvas edges appear in the graph (the canvas chunk found no statement either way).
- [U] Whether graph settings are per vault, per user, or global.

## 9. Design implications (proposal)

- [I] Treat the graph as a view over the same link index the backlink panels use; a separate graph store will drift from the notes.
- [I] Node size, color groups and filters are cheap to build and expensive to get wrong: each needs a documented, stable definition (orphan, weight, precedence) before UI work.
- [I] The local graph with a depth slider is the most useful piece for study workflows (neighborhood of a concept) and is far cheaper than a global graph at scale.
- [I] Time-lapse by creation time is low cost but only works if creation timestamps survive rename and sync.

## Overlap and correction notes for assembly

- Links chunk owns link syntax and the backlink panels; this chunk owns the visual projection only.
- Canvas chunk owns canvas edges; do not merge them into the graph model without deciding whether a canvas connection is a knowledge link.
- Plugins chunk lists Graph view as one of 28 core plugins; that row is inventory, not duplication.
- Search syntax is owned by the search material; this chunk only notes that graph filters and groups accept it.
