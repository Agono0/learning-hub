# Study landmarks on the focus island

The world page adds a reading grove, review observatory and planning pavilion. Their meshes are generated locally from the existing Three.js library. No downloaded models, textures, extra dependency or account is needed.

## Exploring and studying are separate

Select a landmark from Discover the island to read its description. Focus in world frames its structure without teleporting your scholar. Clicking a visible landmark structure does the same. A drag, long press or canceled pointer does not select. Reset island view returns the camera to the current view mode.

A separate link opens the existing courses, review or planner page. Looking, focusing, resetting and selecting do not call a write endpoint, start a learning activity, submit answers, complete focus, award coins, buy items or change a plan. No landmark state is persisted.

Third-person movement returns from landmark focus to the scholar. Typing in an input, select, editable field or dialog does not move the scholar. Held movement keys clear when focus leaves the window or enters a form. The HTML landmark list works by keyboard and touch without a canvas; it remains available if WebGL fails. Embedded world canvases do not gain landmarks unless explicitly enabled.

## Scene budget and ownership

The three structures use deterministic positions clear of the central timer, pond, spawn and fixed catalog decor anchors. This is not a collision or planting system: arbitrary learner-planted trees can still share space with scenery. Each structure's visible meshes are its selection targets; there are no invisible pick planes. No additional lights or animation loop is introduced. Meshes and materials are created once per layer, never per frame. Low/medium/high quality shows zero/three/six small optional details per landmark while retaining the main structures and destinations.

The layer owns and disposes its geometries/materials exactly once. Scene teardown removes added listeners and clears selection data. Frame selection is immediate, with no added camera animation or flashing selection effect, including reduced-motion use.

## Verification

The pure-model tests check internal routes, IDs, bounds, fixed decor clearance, camera frames, click intent and typing guards. Scene tests construct real Three.js groups without a WebGL renderer, check finite geometry, pick targets, quality budgets and repeatable idempotent disposal.

The browser spec exercises the actual world page with labeled fixture APIs. It covers all destination links, reset, keyboard access without WebGL, focus, orbit-drag nonselection and timer start/pause without a completion write. Captures are fixture UI evidence, not proof of live economy or persistence. Actual run outcomes and any browser limitations are recorded in the PR.

No palace-duel, arena, leagues, scheduler, grading, mastery, reward verification, catalog, database, migration, global styles, navigation or workflow changes are part of this feature.
