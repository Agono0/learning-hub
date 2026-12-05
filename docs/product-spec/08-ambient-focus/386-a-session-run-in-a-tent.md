# 08.386 Ambient focus: a session run in a tent

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session run with the phone in a pocket is AMB-36600, a sound that thins out on a low battery is AMB-36700, and output levels live in `apps/web/src/lib/audio-engine.ts`.

### AMB-38600 A session run in a tent

- **Parent / sub-features:** child of AMB-36700, children AMB-38600.1 (the tent), AMB-38600.2 (the user), AMB-38600.3 (limits)
- **What it does:** Runs a quiet scene for a user outdoors with no signal, and never needs a connection after the scene is on the phone.
- **Rules and edge cases:**
  - 1. A user outdoors with no signal runs a scene already on the phone, on the rule in AMB-36700.
  - 2. The app never needs a connection once the scene is saved, on the rule in AMB-38604.
  - 3. A user who starts one sees that it runs offline, on the rule in AMB-38600.
  - 4. The app never swaps in a different scene for a missing layer, on the rule in AMB-38600.
  - 5. A user who listens hears the scene as saved, on the rule in AMB-38602.
  - 6. The app never counts the missing signal as a fault, on the rule in AMB-38604.
  - 7. A user who is back in range sees nothing change, on the rule in AMB-38601.
- **Data:** the scene's own saved layers.
- **API and events:** none.
- **UI:** the session screen; states: offline.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-36700.
- **Acceptance:**
  - [ ] Runs offline.
  - [ ] No connection needed.
  - [ ] Offline named.
  - [ ] No swap.
  - [ ] Range change harmless.
- **Test plan:** unit (offline path), manual script (run a saved scene with airplane mode on).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers a session with no signal outdoors.
- **Arabic and RTL:** Direction independent.

### AMB-38601 A scene whose layer was never saved

- **Parent / sub-features:** child of AMB-38600, children AMB-38601.1 (the gap), AMB-38601.2 (the user), AMB-38601.3 (limits)
- **What it does:** Tells the user before they leave signal that a layer is not saved, and never starts a scene with a silent hole.
- **Rules and edge cases:**
  - 1. A scene with an unsaved layer is flagged before the session, on the rule in AMB-36700.
  - 2. The app never starts a scene with a silent hole, on the rule in AMB-38604.
  - 3. A user who sees the flag can save the layer in one touch, on the rule in AMB-38601.
  - 4. The app never saves a layer without the user's touch, on the rule in AMB-38601.
  - 5. A user who ignores it hears the scene without that layer, on the rule in AMB-38602.
  - 6. The app never hides which layer is missing, on the rule in AMB-38604.
  - 7. A user who saves it later hears it from the next session, on the rule in AMB-38600.
- **Data:** the layer's own saved state.
- **API and events:** none.
- **UI:** the scene editor; states: layer not saved.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38600.
- **Acceptance:**
  - [ ] Flagged first.
  - [ ] No silent hole.
  - [ ] One-touch save.
  - [ ] Layer named.
  - [ ] Later save works.
- **Test plan:** unit (flag path), manual script (open a scene with an unsaved layer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers an unsaved layer.
- **Arabic and RTL:** Direction independent.

### AMB-38602 A cold phone that drains fast

- **Parent / sub-features:** child of AMB-38600, children AMB-38602.1 (the cold), AMB-38602.2 (the user), AMB-38602.3 (limits)
- **What it does:** Warns the user when the battery falls faster than expected, and never claims a reason it cannot know.
- **Rules and edge cases:**
  - 1. A battery that falls fast during a session raises a note, on the rule in AMB-36700.
  - 2. The app never claims a reason it cannot know, on the rule in AMB-38604.
  - 3. A user who sees the note reads the percentage left, on the rule in AMB-38602.
  - 4. The app never ends the session without a second note, on the rule in AMB-38602.
  - 5. A user who dismisses it is not asked again for ten minutes, on the rule in AMB-38603.
  - 6. The app never stops the scene to save power on its own, on the rule in AMB-38604.
  - 7. A user who thins the scene sees the battery last longer, on the rule in AMB-38601.
- **Data:** the session's own battery reading.
- **API and events:** none.
- **UI:** the session screen; states: battery note.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-38600.
- **Acceptance:**
  - [ ] Note raised.
  - [ ] No guessed reason.
  - [ ] Percentage shown.
  - [ ] Ten minutes quiet.
  - [ ] Thinning helps.
- **Test plan:** unit (battery path), manual script (run a session on a low battery).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers a fast battery fall.
- **Arabic and RTL:** Numbers follow the app language.

### AMB-38603 Night sounds that stay soft

- **Parent / sub-features:** child of AMB-38600, children AMB-38603.1 (the night), AMB-38603.2 (the user), AMB-38603.3 (limits)
- **What it does:** Keeps sudden layers such as a bird or a gust soft at night, and never lets one wake the user.
- **Rules and edge cases:**
  - 1. A sudden layer plays softer in a night session, on the rule in AMB-36700.
  - 2. The app never lets a single sound wake the user, on the rule in AMB-38604.
  - 3. A user who sets a night session sees the soft rule named, on the rule in AMB-38603.
  - 4. The app never removes the layer from the scene, on the rule in AMB-38603.
  - 5. A user who wants it loud turns the rule off, on the rule in AMB-38602.
  - 6. The app never decides it is night from the clock alone, on the rule in AMB-38604.
  - 7. A user who runs a day session hears the layer as normal, on the rule in AMB-38601.
- **Data:** the session's own night setting.
- **API and events:** none.
- **UI:** the session screen; states: night session.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38600.
- **Acceptance:**
  - [ ] Sudden sounds soft.
  - [ ] No waking.
  - [ ] Rule named.
  - [ ] Layer kept.
  - [ ] Turning off works.
- **Test plan:** unit (night path), manual script (run a night session with a bird layer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers sudden layers at night.
- **Arabic and RTL:** Direction independent.

### AMB-38604 Limits of a session run in a tent

- **Parent / sub-features:** child of AMB-38600, children AMB-38604.1 (the limits), AMB-38604.2 (the user), AMB-38604.3 (checks)
- **What it does:** Holds the limits for an offline outdoor session, and never lets one case widen what the app promises.
- **Rules and edge cases:**
  - 1. An offline session follows the limits here, on the rule in AMB-36700.
  - 2. The app never promises the battery will last the night, on the rule in AMB-38604.
  - 3. A user who reads the limits finds them in plain words, on the rule in AMB-38604.
  - 4. The app never changes a limit for one place, on the rule in AMB-38600.
  - 5. A user who hits a limit sees which one, on the rule in AMB-38601.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38603.
  - 7. A user who reports a limit finds it logged, on the rule in AMB-38602.
- **Data:** the session's own limits.
- **API and events:** none.
- **UI:** the session screen; states: limit shown.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-38600.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No battery promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (run eight hours offline).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers offline outdoor limits.
- **Arabic and RTL:** Direction independent.
