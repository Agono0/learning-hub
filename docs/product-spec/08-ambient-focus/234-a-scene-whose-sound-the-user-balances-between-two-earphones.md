# 08.234 Ambient focus: a scene whose sound the user balances between two earphones

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's own volume is AMB-9600, the sound graph is `apps/web/src/lib/audio-graph.ts`, and a device with two outputs is AMB-203.

### AMB-23400 A scene whose sound the user balances between two earphones

- **Parent / sub-features:** child of AMB-9600, children AMB-23400.1 (the balance), AMB-23400.2 (the user), AMB-23400.3 (limits)
- **What it does:** Lets a user send a scene more to one earphone than the other, and never changes the scene they saved.
- **Rules and edge cases:**
  - 1. A balance moves a scene's own sound between the two earphones and the app never changes the scene's own saved volumes, on the rule in AMB-9600.
  - 2. The app never balances one layer and leaves another, on the rule in AMB-10700.
  - 3. A user who balances a scene hears the difference at once, on the rule in AMB-23401.
  - 4. The app never puts all of a scene's sound in one earphone without the user's own hand.
  - 5. A balance set in one scene is not kept for another, on the rule in AMB-23403.
  - 6. The app never shows a balance number to the user.
  - 7. A scene played again starts at its own even balance, on the rule in AMB-10600.
- **Data:** the playing scene's own balance.
- **API and events:** none.
- **UI:** the app; states: balanced, even.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain per side.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Balance works.
  - [ ] Saved volumes kept.
  - [ ] All layers move.
  - [ ] Nothing one sided alone.
  - [ ] Even on restart.
- **Test plan:** unit (gain per side), manual script (balance a scene and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds a scene's own gain at commit 37105ab and no rule covers a balance between earphones.
- **Arabic and RTL:** The balance control follows the app's own direction.

### AMB-23401 A balance the user's earphones cannot hold

- **Parent / sub-features:** child of AMB-23400, children AMB-23401.1 (the limit), AMB-23401.2 (the user), AMB-23401.3 (limits)
- **What it does:** Keeps a scene playing evenly when the earphones in use have one side, and never pretends to balance them.
- **Rules and edge cases:**
  - 1. A scene on earphones with one working side plays evenly and the app never sends sound to the side that is out, on the rule in AMB-23400.
  - 2. The app never shows a balance control that does nothing.
  - 3. A user who plugs in two sided earphones finds the balance control working, on the rule in AMB-23400.
  - 4. The app never keeps a balance set on other earphones for these, on the rule in AMB-23403.
  - 5. The app never tells the user which side is out.
  - 6. A scene on a phone's own single speaker plays evenly, on the rule in AMB-23402.
  - 7. The app never plays a scene at half its own volume because one side is out, on the rule in AMB-9600.
- **Data:** the playing scene's own balance and the output.
- **API and events:** none.
- **UI:** the app; states: one sided output.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain per side.
- **Dependencies:** AMB-23400.
- **Acceptance:**
  - [ ] Even on one side.
  - [ ] No dead control.
  - [ ] Works on two sided.
  - [ ] No carry over.
  - [ ] Full volume.
- **Test plan:** unit (one sided output), manual script (play a scene on one earphone).
- **Sources:** our design.
- **Baseline:** no rule covers a balance the earphones cannot hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23402 A balance and a phone speaker

- **Parent / sub-features:** child of AMB-23400, children AMB-23402.1 (the speaker), AMB-23402.2 (the user), AMB-23402.3 (limits)
- **What it does:** Keeps a balanced scene even when the user takes their earphones out, and never leaves half the scene missing.
- **Rules and edge cases:**
  - 1. A scene that moves from earphones to the phone's own speaker plays evenly, on the rule in AMB-23400.
  - 2. The app never keeps the balance on the speaker, on the rule in AMB-23001.
  - 3. A user who plugs the earphones back in finds the balance as they set it, on the rule in AMB-23403.
  - 4. The app never changes the scene's own volumes at the switch, on the rule in AMB-9600.
  - 5. The app never plays a click at the switch, on the rule in AMB-11104.
  - 6. A scene on a speaker keeps every layer, on the rule in AMB-10700.
  - 7. The app never shows the user a line about the switch.
- **Data:** the playing scene's own balance and the output.
- **API and events:** none.
- **UI:** the app; states: speaker.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain per side.
- **Dependencies:** AMB-23400.
- **Acceptance:**
  - [ ] Even on the speaker.
  - [ ] Balance kept for earphones.
  - [ ] Volumes unchanged.
  - [ ] No click.
  - [ ] All layers.
- **Test plan:** unit (speaker path), manual script (balance a scene and pull the earphones out).
- **Sources:** our design.
- **Baseline:** no rule covers a balance and a phone speaker at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23403 A balance the user sets for every scene

- **Parent / sub-features:** child of AMB-23400, children AMB-23403.1 (the setting), AMB-23403.2 (the user), AMB-23403.3 (limits)
- **What it does:** Lets a user keep one balance for every scene on their own device, and never applies it to another person's.
- **Rules and edge cases:**
  - 1. A balance the user sets for every scene applies to each scene they play on this device, on the rule in AMB-23400.
  - 2. The app never applies it to another person's own listening, on the rule in AMB-13502.
  - 3. A user who sets a balance for one scene only keeps the other scenes even, on the rule in AMB-23400.
  - 4. The app never writes the setting into any scene.
  - 5. The app never keeps the setting across devices, on the rule in AMB-11304.
  - 6. A user who turns the setting off hears every scene evenly again, on the rule in AMB-23400.
  - 7. The app never shows the setting in the middle of a scene.
- **Data:** the user's own balance setting for this device.
- **API and events:** none.
- **UI:** the app; states: setting on, off.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain per side.
- **Dependencies:** AMB-23400.
- **Acceptance:**
  - [ ] Applies to every scene.
  - [ ] Nothing for others.
  - [ ] One scene stays separate.
  - [ ] Not written to scenes.
  - [ ] Off restores even.
- **Test plan:** unit (setting read), manual script (set a balance for all scenes and play three).
- **Sources:** our design.
- **Baseline:** no rule covers a balance for every scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23404 What a balance never changes

- **Parent / sub-features:** child of AMB-23400, children AMB-23404.1 (the limits), AMB-23404.2 (the user), AMB-23404.3 (limits)
- **What it does:** Keeps a balance the user's own way of hearing a scene, and never a change to the scene, the record, or anyone else.
- **Rules and edge cases:**
  - 1. A balance never changes a scene's own saved volumes, on the rule in AMB-9600.
  - 2. A balance never changes a scene's own layers, on the rule in AMB-10700.
  - 3. A balance never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A balance never changes the user's own timer, on the rule in AMB-19700.
  - 5. A balance never reaches another user, on the rule in AMB-13502.
  - 6. A balance never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A balance never changes the phone's own volume, on the rule in AMB-11103.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any balance.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain per side.
- **Dependencies:** AMB-23400.
- **Acceptance:**
  - [ ] Saved volumes kept.
  - [ ] Layers kept.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Phone volume untouched.
- **Test plan:** unit (nothing stored in the scene), manual script (balance a scene and read its own volumes).
- **Sources:** our design.
- **Baseline:** no rule covers what a balance never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
