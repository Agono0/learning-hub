# 06.398 Page designer: the constellation studio canvas and its demo stars

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The canvas is `ConstellationStudio` in `apps/web/src/components/ConstellationStudio.tsx`, mounted by `apps/web/app/constellation/page.tsx` in its studio view mode. The mastery graph itself, its cycle refusal and its scoring are KNW-100 and the lines after it in `../05-linking-knowledge/06-mindmap-constellation-knowledge-space.md`. This entry covers the drawing surface and what feeds it.

### DSG-39800 Demo stars shown to a person with no concepts

- **Parent / sub-features:** child of DSG-100, children DSG-39800.1 (the empty case), DSG-39800.2 (the demo), DSG-39800.3 (limits)
- **What it does:** Records that the studio falls back to built in sample stars when the person has no concepts, and sets what it shows instead.
- **Rules and edge cases:**
  - 1. With no concepts the studio shows the same empty state as the classic view, "No concepts yet", and never a sample graph.
  - 2. A sample graph, if kept, is labeled "Sample" on the canvas and cannot be selected for practice.
  - 3. A sample star never reaches the analytics panels as the person's mastery.
  - 4. The page passes nothing when it has no nodes, and the studio treats that as empty and not as a request for samples.
  - 5. The classic view's empty state is the one the person already knows, so it is reused.
  - 6. The sample data lives in a named constant that a test can read.
  - 7. A test opens the studio with zero concepts and finds no star titled "Linear Algebra Foundations".
- **Data:** the sample constant, `DEFAULT_NODES` and `DEFAULT_EDGES`.
- **API and events:** none.
- **UI:** the studio canvas; states: empty, sample, real.
- **Repo placement:** `apps/web/src/components/ConstellationStudio.tsx` and `apps/web/app/constellation/page.tsx`.
- **Dependencies:** DSG-100.
- **Acceptance:**
  - [ ] Empty state for no concepts.
  - [ ] Sample marked if kept.
  - [ ] Sample never in analytics.
  - [ ] Empty is not a request for samples.
  - [ ] Test finds no sample title.
- **Test plan:** component test (zero concepts), manual script (open the studio on a fresh database).
- **Sources:** `apps/web/src/components/ConstellationStudio.tsx`, `apps/web/app/constellation/page.tsx`.
- **Baseline:** `[ ]` the page passes `undefined` when `studioNodes` is empty, the props default to `DEFAULT_NODES`, and the studio draws them with mastery such as 0.88 for "Linear Algebra Foundations", so a new person sees sample stars as their own; the view-mode switch itself shows the studio before the empty check, because the `viewMode === 'studio'` branch comes before the `nodes.length === 0` branch, at commit 37105ab.
- **Arabic and RTL:** The sample titles, if kept, are translated.

### DSG-39801 Stars placed by a formula, and not by the person

- **Parent / sub-features:** child of DSG-39800, children DSG-39801.1 (the layout), DSG-39801.2 (the mapping), DSG-39801.3 (limits)
- **What it does:** Records how the page turns concepts into stars, and sets which parts of that mapping are real data.
- **Rules and edge cases:**
  - 1. The star title and the mastery come from the concept, and the radius is 12 plus 6 times the mastery, as the mapping has it.
  - 2. The position is a grid of three columns with a small sine and cosine offset, and is not saved anywhere.
  - 3. The domain is the fixed word "Core Knowledge" for every star, and the legend says domains are not tracked yet.
  - 4. The retention is 0.92, 0.72 or 0.45 from steps of the mastery and is not a measured retention, and the panel never calls it one.
  - 5. The z value alternates between 35 and -35 by index and has no meaning.
  - 6. An edge strength is the stored weight or 0.85 when there is none.
  - 7. A test maps three concepts and finds the radii, the fixed domain and the strengths.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the star labels and the inspector panel; states: with weight, without.
- **Repo placement:** `apps/web/app/constellation/page.tsx`.
- **Dependencies:** DSG-39800.
- **Acceptance:**
  - [ ] Title and mastery real.
  - [ ] Position not saved.
  - [ ] Domain stated as fixed.
  - [ ] Retention not called measured.
  - [ ] Default strength 0.85.
- **Test plan:** unit (map three concepts), manual script (compare the star mastery with the classic view).
- **Sources:** `apps/web/app/constellation/page.tsx`.
- **Baseline:** `[x]` `studioNodes` maps `masteryProb` to mastery and radius, sets the domain to "Core Knowledge", derives retention in three steps and sets `weight ?? 0.85` on `studioEdges`; `[ ]` no panel says the domain and retention are placeholders, at commit 37105ab.
- **Arabic and RTL:** The canvas labels follow the page language.

### DSG-39802 A canvas that keeps its first nodes

- **Parent / sub-features:** child of DSG-39800, children DSG-39802.1 (the seed), DSG-39802.2 (the change), DSG-39802.3 (limits)
- **What it does:** Records that the studio copies its props into state once, and sets what happens when the concepts change while it is open.
- **Rules and edge cases:**
  - 1. A change in the incoming nodes or edges is picked up while the studio is open, without a reload.
  - 2. A star the person dragged keeps its place when the mastery of that star changes.
  - 3. A new concept appears as a new star near the center and does not reset the others.
  - 4. A removed concept leaves at once, and if it was selected the panel closes.
  - 5. The edges follow the same rule as the nodes.
  - 6. The page remounts the studio when the person switches view, which is the only refresh today.
  - 7. A test adds a concept through the page while the studio is mounted and finds the new star.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the canvas; states: concept added, removed, mastery changed.
- **Repo placement:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Dependencies:** DSG-39801.
- **Acceptance:**
  - [ ] Changes picked up live.
  - [ ] Dragged place kept.
  - [ ] New star near the center.
  - [ ] Removed star closes the panel.
  - [ ] Edges follow the same rule.
- **Test plan:** component test (rerender with a new node list), manual script (record a pass in the classic view, switch back).
- **Sources:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Baseline:** `[ ]` nodes come from `useState(initialNodes)` and edges from `useState(initialEdges)` with no setter and no effect that reads the props again, so a change in the props is ignored until a remount; `[x]` the page mounts the studio only in the studio branch, so switching views remounts it, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39803 Dragging a star and orbiting the sky

- **Parent / sub-features:** child of DSG-39800, children DSG-39803.1 (the drag), DSG-39803.2 (the orbit), DSG-39803.3 (limits)
- **What it does:** Records how the mouse moves a star or the camera, and sets what touch and the 3D view do.
- **Rules and edge cases:**
  - 1. A press within a star's radius plus 6 pixels picks that star, selects it, plays a haptic and a 528 Hz tone.
  - 2. A drag sets the star's x and y to the pointer and zeroes its speed, so the physics does not fight the hand.
  - 3. A drag in the 3D view moves the star in the screen plane, and its depth stays where it was.
  - 4. A drag on empty sky orbits the camera only in 3D, with pitch held between minus and plus 60 degrees.
  - 5. A drag on empty sky in 2D does nothing, and there is no pan.
  - 6. Touch drags work the same way as the mouse, through pointer events, and a drag does not scroll the page.
  - 7. A test drags a star and finds it at the pointer with zero speed.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the canvas; states: picked, dragging, orbiting.
- **Repo placement:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Dependencies:** DSG-39802.
- **Acceptance:**
  - [ ] Hit radius plus 6.
  - [ ] Drag zeroes speed.
  - [ ] 3D keeps depth.
  - [ ] Pitch limited.
  - [ ] Touch works.
- **Test plan:** component test (mouse down, move, up), manual script (drag a star in each view and orbit).
- **Sources:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Baseline:** `[x]` the handlers hit test with `n.radius + 6`, set x, y, vx and vy on drag, clamp pitch to plus or minus a third of pi and orbit only when the view mode is 3D; `[ ]` the handlers are mouse events on the canvas, with no pointer or touch handler seen in this pass, so touch use is not verified, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39804 Limits of the constellation studio

- **Parent / sub-features:** child of DSG-39800, children DSG-39804.1 (the limits), DSG-39804.2 (the analytics), DSG-39804.3 (checks)
- **What it does:** Holds the limits of the studio and the plain statement about its analytics.
- **Rules and edge cases:**
  - 1. The bottleneck panel treats any star below 0.6 mastery as having 2 lapses, as the code sets it, and the panel says the lapse count is estimated.
  - 2. The cross domain panel gets every star with one domain, so it can find nothing until domains exist.
  - 3. The learning path uses a mastery bar of 0.7 and plays a 660 Hz tone and a medium haptic.
  - 4. The sound toggle starts on and a failure of the audio context is silent.
  - 5. The fullscreen flag is set by the button and is not read back, so leaving by the Escape key leaves the icon wrong.
  - 6. Positions and the physics settings are not saved between visits.
  - 7. The studio makes no paid call and sends nothing off the device.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the studio panels and toolbar; states: sound on, off, fullscreen, windowed.
- **Repo placement:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Dependencies:** DSG-39803.
- **Acceptance:**
  - [ ] Lapses said to be estimated.
  - [ ] Cross domain empty says why.
  - [ ] Path bar 0.7.
  - [ ] Fullscreen icon follows Escape.
  - [ ] Nothing stored or sent.
- **Test plan:** component test (a star at 0.5, fullscreen change event), manual script (enter fullscreen and press Escape).
- **Sources:** `apps/web/src/components/ConstellationStudio.tsx`.
- **Baseline:** `[x]` the bottleneck input sets `lapses` to 2 below 0.6 mastery and the path call passes `masteryBar: 0.7`; `[ ]` `toggleFullscreen` sets the flag by hand and the file has no `fullscreenchange` listener, at commit 37105ab.
- **Arabic and RTL:** The panel words are translated.
