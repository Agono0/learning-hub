# 45.02 3D memory palace: scene contract, layouts, walking and review

**Status:** reachable - `apps/web/app/palace-3d/page.tsx` exists and the import graph reaches it; `packages/core/tests/spatial-palace-engine.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. A 3D scene is a view of a 2D palace (`01-memory-palace-builder.md`): its loci come from the palace's own items. Numbers marked "by calculation" were worked out from the code, not run.

### SPR-201 Scene read, preview and save contract

- **Parent / sub-features:** SPR-101; children SPR-202, SPR-203, SPR-204
- **What it does:** `/palace-3d` lets the user pick a palace and see it as a 3D room. The route `/api/spatial/palace-3d` returns the saved scene for a palace, or a freshly generated layout when none is saved, and saves a scene on request. Reading never writes.
- **Rules and edge cases:**
  1. `GET ?palaceId=N` needs a positive integer. A bad value answers 400 `Invalid query parameters` with the issue list. An unknown palace answers 404 `palace not found`.
  2. With a saved scene and no `archetype` query, the response is `{ ok, persisted: true, palaceName, scene: <saved row> }`.
  3. Without a saved scene, or when `archetype` is given, the scene is generated: `environmentArchetype` is the query value or `roman_villa`, loci come from `generateArchetypeLoci` over the palace items, the camera is the saved one or `{ x: 0, y: 1.6, z: 5, pitch: 0, yaw: 0 }`, audio panning is the saved flag or true, and `persisted` is false.
  4. AS-BUILT: the query enum has three values (`roman_villa`, `modern_gallery`, `cyber_sanctum`) while the core schema, the layout generator and the page selector have five. By reading the code, previewing `renaissance_library` or `zen_monastery` through `GET` is rejected with 400. `POST` accepts all five. This was not run.
  5. `POST` validates `palace3dSceneSchema`: `palaceId`, `title` (required, at least 1 character), `environmentArchetype` (default `roman_villa`), `cameraStartPos`, `loci` (default empty), `audioPanningEnabled` (default true). An unknown palace answers 404. The response is `{ ok, persisted: true, scene }`.
  6. `title` is validated but not stored: the table has no title column. `walkPath` exists in the table and the repository but the handler never sets it.
  7. One scene per palace: save is an upsert on `palaceId`.
  8. A saved scene is a snapshot. Later edits to the palace's loci do not change it. The user sees the old loci until they preview an archetype and save again.
- **Data:** table `palace_3d_scenes` (`palaceId` primary key and cascade FK, `environmentArchetype`, `cameraStartPos` JSON, `walkPath` JSON, `spatialLoci` JSON, `audioPanningEnabled`, `updatedAt`), migration 024. Locus shape: `id`, optional `cardId`, `title`, `position [x,y,z]`, `rotationY`, `assetType`, `contentPreview`.
- **API and events:** `GET` and `POST /api/spatial/palace-3d`. No events.
- **UI:** a palace picker (first palace is chosen by default), a "Save layout" button, a hint when the layout is not saved, the callout "Layout not saved" on a failed save, and "Could not load this palace" on a failed read. Two views: the studio (default) and a classic view.
- **Repo placement:** `apps/web/app/palace-3d/page.tsx`, `apps/web/src/server/handlers/spatial/palace-3d/route.ts`, `packages/db/src/repos/palace3d.ts`, `packages/core/src/spatial/types.ts`, `packages/db/src/schema.ts` (`palace3dScenes`), `packages/db/src/migrations/024-ultimate-cognitive-expansion.ts`.
- **Dependencies:** SPR-101, SPR-202.
- **Acceptance:**
  - [ ] `GET` of an unsaved palace returns `persisted: false` and writes no row.
  - [ ] `POST` then `GET` returns `persisted: true` with the same loci.
  - [ ] `POST` for a missing palace answers 404 and writes nothing.
  - [ ] Editing a palace's loci after a save leaves the saved scene unchanged (AS-BUILT snapshot).
  - [ ] Previewing `zen_monastery` through `GET` is rejected with 400 (AS-BUILT gap, update when the enum is widened).
- **Test plan:** handler tests for each branch above; repo test for upsert; contract test that the page selector values equal the handler enum (this fails today).
- **Sources:** the handler, `packages/db/src/repos/palace3d.ts`, `packages/core/src/spatial/types.ts`, `apps/web/app/palace-3d/page.tsx` (read, verified). `apps/web/tests/memory-palace-3d-studio-integration.test.ts` exists, contents not read.
- **Baseline:** [x] route and repo; [~] archetype preview for two of five archetypes.
- **Arabic and RTL:** no direction-specific behavior in the contract. Locus titles are free text.

### SPR-202 Room archetypes: loci layouts, boundaries and decoration

- **Parent / sub-features:** SPR-201
- **What it does:** Each of five archetypes places the palace's loci in a fixed pattern and gives the room walls, pillars, decorations, colours and reverb. The layout is deterministic, so loci never move between visits.
- **Rules and edge cases:**
  1. `generateArchetypeLoci(archetype, sources)` keys each locus `locus-<villa|gallery|cyber|library|zen>-<palace item id>`. The card link is the item's `cardId`, and `null` means no card (a scene never invents card ids). An empty title becomes `Locus Anchor`.
  2. Roman villa: a circle of radius 6 m at height 0.8, `pedestal_plaque`. Modern gallery: two walls at x = -3.5 and +3.5, 3 m apart along -z, height 1.6, `wall_canvas`. Cyber sanctum: tiers of 8 on rings of radius 4.5 + 2 per tier, height 1.2 + 0.8 per tier plus a small wobble, `holographic_orb`. Renaissance library: four wings, depth 3.0 + 2.8 per row of 4, height 1.2, `pedestal_plaque`. Zen monastery: a circle of radius 7 at height 0.6, `wall_canvas`.
  3. Rooms: roman villa spans -12 to 12 with four pillars of radius 0.6 at (+-4, +-4). Modern gallery is 12 m wide and 32 m long with a centre partition. The other three share a 28 m square room with one centre pillar of radius 1.2.
  4. By calculation, library loci beyond the 16th sit past the 13.5 m walking limit and cannot be reached on foot. A roman villa with 40 loci puts them under 1 m apart on the circle.
  5. Decorations: a fountain and two braziers (villa), two spotlight tracks (gallery), a hologram core (cyber), two bookshelves (library), two stone lanterns (zen).
  6. `ARCHITECTURAL_THEMES` holds name, colours, fog density and `reverbDecaySeconds` per archetype (library 2.2 s, zen 0.8 s).
  7. An unknown archetype in `generateRoomBoundaries` falls to the 28 m room.
- **Data:** none stored beyond the loci in SPR-201.
- **API and events:** none. Pure functions.
- **UI:** the archetype selector in the studio and in the classic view, with five labels (Roman villa, Modern gallery, Cyber sanctum, Renaissance library, Zen monastery).
- **Repo placement:** `packages/core/src/spatial/index.ts` (`generateArchetypeLoci`), `packages/core/src/spatial/palace-engine.ts` (`ARCHITECTURAL_THEMES`, `generateRoomBoundaries`, `generateRoomDecorations`), tests `packages/core/tests/spatial.test.ts`, `packages/core/tests/spatial-palace-engine.test.ts` (exist, contents not read).
- **Dependencies:** SPR-201.
- **Acceptance:**
  - [ ] The same sources and archetype give identical coordinates on two calls.
  - [ ] A source with `cardId: null` yields a locus with no `cardId` field.
  - [ ] Six villa loci sit on a circle of radius 6.
  - [ ] Every archetype has boundaries, a theme and at least one decoration.
- **Test plan:** determinism and coordinate tests per archetype; a reachability test that flags loci outside the room (fails for library over 16 loci today).
- **Sources:** `packages/core/src/spatial/index.ts`, `packages/core/src/spatial/palace-engine.ts`, `packages/core/src/spatial/types.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/spatial/index.ts`; [~] reachability is not enforced.
- **Arabic and RTL:** the 3D room has no mirroring. Locus labels use the title text and take their own direction.

### SPR-203 Walking, collisions and spatial audio

- **Parent / sub-features:** SPR-201
- **What it does:** The user walks through the room with W A S D or the arrow keys, turns with Q and E or by dragging, and hears a tone whose loudness and left-right balance follow the distance and angle to a locus. The classic view offers an on-screen pad and steps of 1 m and 15 degrees.
- **Rules and edge cases:**
  1. `moveAlongYaw` moves along the facing direction (`-z` at yaw 0) and strafes along the right vector. x and z are rounded to centimetres and clamped to +-14 (the studio passes 15). Height is unchanged.
  2. In the studio, every step then passes through `resolvePalaceCollisions` with a 0.45 m player radius: clamp to the room extents plus a 0.05 m buffer, push out of pillars along the normal, then push off wall segments with sliding.
  3. `calculateSpatialAudioAttenuation`: distance has a floor of 0.1 m. Gain is 1 inside 2 m, then `2 / (2 + 1.2 * (d - 2))`, and 0 at 20 m or more, rounded to two decimals. Pan is the sine of the azimuth to the camera's right vector, from -1 (left) to 1 (right), and 0 for a source straight ahead, behind or at the same x and z.
  4. Key handling stops while a guided tour runs.
  5. The classic view calls `moveAlongYaw` with its default bound of 14 and has no collision step, so its walker is clamped to the floor square only. Q turns left by 15 degrees and E turns right by 15 degrees there.
  6. With WebGL missing, the classic view skips the canvas and the loci list below still works. Reduced motion stops the spinning of orbs and pedestals.
- **Data:** none stored. The page camera at save time goes into `cameraStartPos` (see SPR-204 rule 7).
- **API and events:** none.
- **UI:** movement controls labelled "Movement controls", a distance, gain and pan meter for the selected locus in the classic view, and a sound toggle and a fullscreen toggle in the studio.
- **Repo placement:** `packages/core/src/spatial/index.ts` (`calculateSpatialAudioAttenuation`, `moveAlongYaw`), `packages/core/src/spatial/palace-engine.ts` (`resolvePalaceCollisions`), `apps/web/src/components/MemoryPalace3DStudio.tsx`, `apps/web/app/palace-3d/page.tsx`, `apps/web/src/lib/audio-graph.ts` (shared audio context, not read in detail).
- **Dependencies:** SPR-202.
- **Acceptance:**
  - [ ] A locus 2 m away has gain 1 and 20 m away has gain 0.
  - [ ] A locus to the camera's right gives a pan above 0.
  - [ ] A step into a pillar ends outside the pillar radius plus 0.45 m.
  - [ ] Walking past 14 m is clamped.
- **Test plan:** unit tests on gain and pan with fixed vectors; a collision test against the roman villa pillars; manual keyboard script.
- **Sources:** `packages/core/src/spatial/index.ts`, `packages/core/src/spatial/palace-engine.ts`, `apps/web/src/components/MemoryPalace3DStudio.tsx`, `apps/web/app/palace-3d/page.tsx` (read, verified).
- **Baseline:** [x] in core and the studio; [~] the classic view has no collision.
- **Arabic and RTL:** audio pan follows the 3D camera, not the page direction. Controls are keyboard letters and arrows with fixed meaning.

### SPR-204 Guided tour, locus review session and mnemonic strength

- **Parent / sub-features:** SPR-201
- **What it does:** The studio can fly a guided tour along a smooth path past every locus, lets the user rate recall at a selected locus from 1 to 4, shows session accuracy, and shows a retention estimate for the palace.
- **Rules and edge cases:**
  1. `buildLociWalkthroughTour` starts at `[0, 1.6, 5]` and adds an approach point 1.3 m from each locus along its facing, never lower than 1.6 m high. It adds a corner waypoint when a leg crosses the centre. `sampleSplineTour` interpolates a Catmull-Rom path at progress 0 to 1. The tour moves 0.001 of the path per frame and stops at the end.
  2. `PalaceReviewSession.evaluateProximity` reports the closest locus and whether it is inside an activation radius (default 2.4 m; the studio asks with 2.5 m). `recordRecall` stores `{ locusId, cardId, rating 1..4, latencyMs, distanceAtReview, timestamp }` and advances only when the rated locus is the current one. Accuracy is the share of ratings of 3 or 4.
  3. AS-BUILT: the studio calls `recordRecall` with a fixed latency of 1200 ms and a fixed distance of 1.5 m, so those fields carry no measurement.
  4. AS-BUILT: the studio's `onRecordReview` is optional and the page does not pass it. Ratings live in memory and are lost on reload. No card schedule changes.
  5. AS-BUILT: `evaluateMnemonicStrength` is called with constants (average spacing 3.2 m, distinctiveness 0.88, bizarreness 4). By calculation the multiplier is capped at 1.45 and the lapse reduction at 38 percent for any palace, so the panel does not describe the user's own palace.
  6. AS-BUILT: in the studio view, `onSaveScene` ignores its arguments and the page saves its own query result. Switching archetype inside the studio regenerates loci from six built-in demo titles about memory neuroscience, replacing the palace's real loci in the view. A palace with no loci also opens with those demo loci. Neither change reaches the saved scene.
  7. Both views save through the page's `saveLayout`, which sends the page's own camera position and yaw as `cameraStartPos`. The studio keeps a separate camera, so in the studio view the saved start never changes from the scene's start.
- **Data:** in-memory `LocusRecallEvent[]` only.
- **API and events:** none; the save call is SPR-201.
- **UI:** "Guided Tour" and "Pause Tour" toggle, a tour speed value, four rating buttons at a selected locus, session stats `reviewed / total` and accuracy, an earcon that is higher for ratings of 3 and 4.
- **Repo placement:** `packages/core/src/spatial/palace-engine.ts` (`buildLociWalkthroughTour`, `sampleSplineTour`, `PalaceReviewSession`, `evaluateMnemonicStrength`), `apps/web/src/components/MemoryPalace3DStudio.tsx`, `apps/web/app/palace-3d/page.tsx`.
- **Dependencies:** SPR-201, SPR-203, card review routes (not wired yet).
- **Acceptance:**
  - [ ] A tour over three loci ends at the last approach point and stops.
  - [ ] Rating the current locus advances the session; rating another does not.
  - [ ] Accuracy after ratings 4, 2 is 50.
  - [ ] A rating with a card attached calls `onRecordReview` only when the prop is given.
  - [x] The strength panel changes when the real spacing changes; `MemoryPalace3DStudio` measures the loci on screen and passes `averageInterLocusDistance` and `distinctivenessScore` into `evaluateMnemonicStrength` (`apps/web/src/components/MemoryPalace3DStudio.tsx:126`), with `packages/core/tests/palace-measured-strength.test.ts:27` pinning crowded against spread loci.
- **Test plan:** unit tests on `PalaceReviewSession` and tour sampling; a component test that mounts the studio without `onRecordReview` and asserts no network call.
- **Sources:** `packages/core/src/spatial/palace-engine.ts`, `apps/web/src/components/MemoryPalace3DStudio.tsx`, `apps/web/app/palace-3d/page.tsx` (read, verified).
- **Baseline:** [~] engine complete, wiring to saved data and reviews is missing.
- **Arabic and RTL:** rating buttons are numeric. The stats line uses Latin digits in the code read.
