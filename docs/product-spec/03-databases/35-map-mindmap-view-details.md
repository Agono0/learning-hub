# 03.35 Map and mind-map view details (full template entries)

Header: repo checked at commit 37105ab. Repo anchors: `apps/web/app/mindmap/page.tsx` and `apps/web/src/components/InteractiveMindmapStudio.tsx` (existing mind map surface, verified). Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (map concepts, ideas), `../research/appflowy-inventory-02-databases-views.md` (view concepts, ideas).

These entries expand DBS-049 (map and mind-map layouts, short entry, P3). The mind map engine belongs to the 05 lane (mindmap constellation files, coordinate); this file owns the database view layer over it.

### DBS-434 The place property

- **Parent / sub-features:** DBS-049, DBS-049.1. Children: DBS-435.
- **What it does:** a property holding a location: text label plus coordinates.
- **Rules and edge cases:**
  1. Value shape: `{ label: string, lat: number, lon: number }` (proposal; coordinates required for mapping, label optional but recommended).
  2. Entry paths: the cell editor with a place search field (geocoding provider decision at implementation, must be free or self-hostable, no paid dependency, LANES rule), manual coordinate entry, and current-device-location with an explicit per-use consent (proposal; pinned consent rule).
  3. Stored coordinates carry 6 decimal places; display rounds per zoom context (proposal; precision is data, rounding is presentation).
  4. The property validates ranges (lat -90..90, lon -180..180) with typed errors (proposal).
  5. The property behaves like any other: filters (a "within distance of" operator family, proposal), sorts (by distance from a reference point, proposal), exports as "label (lat, lon)" (DBS-176 serializer, proposal).
- **Data:** the property value (new migration, number assigned at implementation).
- **API and events:** standard property events.
- **UI:** the cell editor with map preview.
- **Repo placement:** core property type (new), web editor (new), tests (new).
- **Dependencies:** DBS-003, DBS-020, DBS-049, DBS-176.
- **Acceptance:**
  - [ ] Range validation tests.
  - [ ] Consent flow test for device location.
  - [ ] Serialization test.
- **Test plan:** unit; UI.
- **Sources:** place property per DBS-049.1 (verified from the lane file); rules proposal.
- **Baseline:** [ ] no place property: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts:28` has none.
- **Arabic and RTL:** place labels render RTL; coordinates stay LTR numerals.

### DBS-435 Map view basics

- **Parent / sub-features:** DBS-049. Children: DBS-434, DBS-436, DBS-437.
- **What it does:** rows with a place property as markers on a map.
- **Rules and edge cases:**
  1. The view requires exactly one place property chosen in settings; without one the empty state explains and offers to add it (proposal; DBS-206 rule 3's family posture).
  2. Rows without a place value gather in a "no location" side list, countable and clickable (proposal; never silently absent).
  3. The map renders offline-friendly: without tiles it renders markers on a graticule grid with coordinates (proposal; DBS-436 owns tile policy).
  4. Clicking a marker opens the row popover (DBS-339's family, pinned).
  5. The view participates in everything a view does: filters, sorts (as list ordering), grouping (as list sections beside the map) (proposal).
- **Data:** view config (place property id, map center, zoom).
- **API and events:** standard view payloads.
- **UI:** the map canvas, the no-location list.
- **Repo placement:** web `apps/web/src/components/database/MapView.tsx` (new), tests (new). Map rendering library must be open source (license check at implementation; proposal: Leaflet or MapLibre).
- **Dependencies:** DBS-003, DBS-049, DBS-206, DBS-339, DBS-434, DBS-436, DBS-437.
- **Acceptance:**
  - [ ] No-tile fallback rendering test.
  - [ ] No-location list test.
  - [ ] Marker-to-popover test.
- **Test plan:** UI tests; visual.
- **Sources:** map view per `notion-inventory-01-databases.md` (verified as concept); rules proposal.
- **Baseline:** [ ] no map view: `LAYOUTS` in `packages/core/src/databases/types.ts:328` stops at `form`.
- **Arabic and RTL:** the side list mirrors; the map canvas is direction-neutral.

### DBS-436 Map tiles and privacy

- **Parent / sub-features:** DBS-435. Children: none.
- **What it does:** the tile layer is optional and off by default (DBS-049 acceptance, pinned).
- **Rules and edge cases:**
  1. Tiles are OFF by default (pinned from DBS-049: privacy first; enabling them is a per-workspace setting, 13 lane coordinate).
  2. Enabling shows the provider's tile URL template (self-hostable or free-tier open providers only, LANES no-paid rule) and the attribution line rendered on the map (proposal; attribution is a license obligation, not decoration).
  3. Tile fetching never includes workspace identifiers or row data (proposal; tile URLs carry z/x/y only, the BLK-392 privacy posture).
  4. A tile cache for offline use stores tiles per zoom visited, capped at 100 MB with LRU eviction (proposal; the BLK-369 family budget style).
  5. Disabling tiles after use keeps the map functional in the DBS-435 rule 3 graticule mode (proposal; data independence is the point).
- **Data:** the workspace setting (13 lane), the tile cache.
- **API and events:** none.
- **UI:** the settings section, attribution.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-369, BLK-392, DBS-435, 13 lane.
- **Acceptance:**
  - [ ] Default-off test.
  - [ ] Attribution presence test.
  - [ ] Cache cap and eviction test.
- **Test plan:** unit; UI.
- **Sources:** the privacy-first tile rule per DBS-049 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [ ] no map tiles or privacy settings: there is no map view.
- **Arabic and RTL:** settings text localizes.

### DBS-437 Map markers and clustering

- **Parent / sub-features:** DBS-435. Children: DBS-438.
- **What it does:** many rows on one map stay readable.
- **Rules and edge cases:**
  1. Over 50 visible markers, markers cluster with count bubbles; clicking a cluster zooms to fit its members (proposal; pinned threshold).
  2. Markers color by the view's group field when grouped (the DBS-206 rule 4 palette stability rule, pinned).
  3. Exact-duplicate coordinates spread slightly in a circle at high zoom (proposal; the spiderfy pattern, so stacked rows stay clickable).
  4. Marker labels appear on hover or selection, never all at once (proposal; 500 labels is noise).
  5. The marker set renders virtualized: only markers in the visible bounds plus a margin draw (proposal; DBS-362's posture).
- **Data:** none.
- **API and events:** none.
- **UI:** markers, clusters, labels.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-206, DBS-362, DBS-435, DBS-438.
- **Acceptance:**
  - [ ] Cluster threshold test.
  - [ ] Spiderfy test.
  - [ ] Bounds virtualization test.
- **Test plan:** unit; visual.
- **Sources:** proposal.
- **Baseline:** [ ] no map markers or clustering: there is no map view.
- **Arabic and RTL:** labels render RTL where the label is Arabic.

### DBS-438 Map view interactions

- **Parent / sub-features:** DBS-435. Children: DBS-437.
- **What it does:** navigation, area filtering, and adding rows from the map.
- **Rules and edge cases:**
  1. Pan and zoom are view state, persisted per view (proposal; the map reopens where you left it).
  2. "Filter to visible area" toggle adds an implicit bounds clause to the view's filter (proposal; visible in the chips per DBS-420, removable there).
  3. Long-press (or right-click) on the map offers "new row here", pre-filling the place property with the tapped coordinates (proposal; the reverse-geocoded label fills when tiles are on, coordinates only when off).
  4. Selecting a row in the side list or popover pans the map to its marker (proposal; two-way linking).
  5. All interactions have keyboard and reader paths (BLK-107 posture; the side list is the accessible representation, every marker reachable from it, proposal).
- **Data:** the bounds clause in view config when toggled.
- **API and events:** none.
- **UI:** the toggle, the context action.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, DBS-420, DBS-434, DBS-435, DBS-437.
- **Acceptance:**
  - [ ] Bounds-clause chip test.
  - [ ] New-row-here prefill test.
  - [ ] List-based marker reachability test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no map interactions: there is no map view.
- **Arabic and RTL:** the side list and chips mirror.

### DBS-439 Mind-map layout over a self relation

- **Parent / sub-features:** DBS-049, DBS-049.2. Children: DBS-263 (sub-item relation cousin), 05 lane (engine owner).
- **What it does:** rows render as nodes in a mind map, edges from a chosen self relation.
- **Rules and edge cases:**
  1. The layout picks one self relation (parent, blocked-by, or any custom self relation, DBS-261's family) as the edge source (proposal; changing it re-lays the map).
  2. The map renders through the existing mind map engine (`apps/web/src/components/InteractiveMindmapStudio.tsx`, verified; the engine API is the 05 lane's contract, coordinate; this view feeds it nodes and edges).
  3. Rows not connected to anything gather in an "unlinked" tray beside the canvas (proposal; the DBS-435 rule 2 philosophy).
  4. Cycles render as detected: the cycle edge draws dashed with a marker, per the DBS-366 family semantics (proposal; the map shows reality, never a forced tree).
  5. The layout participates in view features: filters hide nodes (edges to hidden nodes drop), grouping colors nodes per DBS-437 rule 2's palette rule (proposal).
- **Data:** view config (relation id, layout state).
- **API and events:** standard view payloads.
- **UI:** the canvas, the tray.
- **Repo placement:** web view adapter (new), tests (new); engine untouched (05 lane).
- **Dependencies:** DBS-049, DBS-261, DBS-263, DBS-366, DBS-437, 05 lane engine.
- **Acceptance:**
  - [ ] Cycle rendering test.
  - [ ] Unlinked tray test.
  - [ ] Filter-hide edge-drop test.
- **Test plan:** UI tests; fixtures.
- **Sources:** mind-map layout per DBS-049.2 (verified from the lane file); rules proposal.
- **Baseline:** [ ] no mind-map layout: `LAYOUTS` in `packages/core/src/databases/types.ts:328` has none and `apps/web/src/components/databases` has no mind-map component.
- **Arabic and RTL:** node labels render RTL; the canvas layout direction is a setting (root at right for RTL, proposal).

### DBS-440 Mind-map layout interactions

- **Parent / sub-features:** DBS-439. Children: DBS-441.
- **What it does:** navigating and reading the map.
- **Rules and edge cases:**
  1. Pan, zoom, fit-to-content, and node focus (center on a node) per the engine's capabilities (05 lane contract, coordinate).
  2. Collapse and expand per node with child counts (proposal; the BLK-313 collapse philosophy, view-local state, not row data).
  3. Clicking a node selects it and shows the row popover (DBS-339 family, pinned); double-click opens the row page (DBS-306 family).
  4. Search-in-map highlights matching nodes and lists them (proposal; the DBS-277 quick-filter family adapted to the canvas).
  5. The accessible representation is a nested list mirroring the tree (proposal; BLK-107 posture, every node reachable).
- **Data:** collapse state (view-local).
- **API and events:** none.
- **UI:** canvas controls, the list representation.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-313, DBS-277, DBS-306, DBS-339, DBS-439, DBS-441.
- **Acceptance:**
  - [ ] Collapse count test.
  - [ ] Search-highlight test.
  - [ ] Nested-list parity test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no mind-map interactions: there is no mind-map layout.
- **Arabic and RTL:** the list mirrors; canvas direction per DBS-439 rule 5.

### DBS-441 Mind-map editing from the layout

- **Parent / sub-features:** DBS-440. Children: DBS-371 (reparenting cousin).
- **What it does:** changing data by manipulating the map.
- **Rules and edge cases:**
  1. Dragging a node onto another re-parents it in the edge relation (proposal; the DBS-371 rules apply: cycle refusal, identity preservation, one undo step).
  2. Dragging onto empty canvas removes the parent (moves to the unlinked tray, proposal; confirmed when the node had children, which come along, stated in the confirm).
  3. Creating: a "+" on a node adds a child row with the relation set (proposal; the DBS-370 creation family).
  4. Deleting from the map follows DBS-372's parent rules (pinned; the dialog shows the sub-item count).
  5. Editing requires edit permission; a read-only view renders the map without manipulation affordances (DBS-253 family, proposal).
- **Data:** none beyond relation values.
- **API and events:** standard row mutations.
- **UI:** drag affordances, confirms.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-253, DBS-370, DBS-371, DBS-372, DBS-439, DBS-440.
- **Acceptance:**
  - [ ] Reparent-by-drag test with cycle refusal.
  - [ ] Unlink confirm test.
  - [ ] Read-only affordance test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no mind-map editing: there is no mind-map layout.
- **Arabic and RTL:** confirms localize and mirror.

### DBS-442 Map and mind-map performance budgets

- **Parent / sub-features:** DBS-276. Children: DBS-362 (chart budget cousin).
- **What it does:** both canvas views stay smooth at scale.
- **Rules and edge cases:**
  1. Map: 5,000 markers interactive (clustered per DBS-437) at 60 fps pan and zoom on the reference machine (proposal; CI-measured per BLK-115's philosophy).
  2. Mind map: 2,000 nodes laid out; over that, the layout paginates by depth from the focused node with a "show more levels" control (proposal; full-map layout of 10,000 nodes is a known quadratic trap).
  3. Layout computation is incremental: a single node change re-lays its neighborhood only (proposal).
  4. Both views idle cheap: no animation loops when static (proposal; battery is a budget too).
  5. Tile rendering never blocks marker interaction (proposal; tiles stream, markers draw first).
- **Data:** none.
- **API and events:** none.
- **UI:** the depth control.
- **Repo placement:** web (new), performance tests (new).
- **Dependencies:** BLK-115, DBS-276, DBS-362, DBS-435, DBS-437, DBS-439.
- **Acceptance:**
  - [ ] CI budget tests for both views.
  - [ ] Depth pagination test.
  - [ ] Idle-cost test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] no map or mind-map performance budget: neither layout exists.
- **Arabic and RTL:** none.

### DBS-443 Map and mind-map accessibility

- **Parent / sub-features:** DBS-435, DBS-439. Children: BLK-107, DBS-334 (grid a11y cousin).
- **What it does:** both canvas views work without sight or pointer.
- **Rules and edge cases:**
  1. Every canvas view ships a list twin: the map's side list (DBS-435 rule 2 pattern, extended to all rows) and the mind map's nested list (DBS-440 rule 5) (proposal; the twin is the primary accessible surface, not an afterthought).
  2. Twins offer the same operations as the canvas (open, filter, edit affordances) (proposal; parity is tested, not assumed).
  3. Canvas states announce: "map, 47 markers, 3 clusters", "mind map, 128 nodes, 12 expanded" (proposal; BLK-358 catalog rows).
  4. Marker and node focus moves by arrow keys in visual order (proposal; the BLK-404 edge-detection family).
  5. Contrast: markers, clusters and edges pass the BLK-364 matrix in both themes (pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** the twins, announcements.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-358, BLK-364, BLK-404, DBS-334, DBS-435, DBS-439, DBS-440.
- **Acceptance:**
  - [ ] Twin parity test.
  - [ ] Announcement test.
  - [ ] Contrast inclusion test.
- **Test plan:** UI tests; axe pass per BLK-367.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] no map or mind-map accessibility work: neither layout exists.
- **Arabic and RTL:** twins mirror; announcements localize.
