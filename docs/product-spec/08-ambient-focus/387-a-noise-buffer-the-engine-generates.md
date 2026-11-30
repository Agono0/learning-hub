# 08.387 Ambient focus: a noise buffer the engine generates

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene whose loop the user makes longer is AMB-23600, a session that survives a restart is AMB-4700, and the generators live in `packages/core/src/focus-soundscape.ts` as `generatePinkNoiseSamples`, `generateBrownianNoiseSamples`, `generateDropletImpulses` and `generateThunderBurstSamples`.

### AMB-38700 A noise buffer that differs on every play

- **Parent / sub-features:** child of AMB-23600, children AMB-38700.1 (the random source), AMB-38700.2 (the listener), AMB-38700.3 (limits)
- **What it does:** Records that each generator fills its buffer from `Math.random`, so two plays of one preset are never the same samples, and says what a listener may and may not rely on.
- **Rules and edge cases:**
  - 1. Each play of a preset gets a fresh buffer from the generator, on the rule in AMB-23600.
  - 2. The app never promises two plays are sample for sample the same, on the rule in AMB-38704.
  - 3. A listener who replays a preset hears the same character, not the same samples, on the rule in AMB-38700.
  - 4. The app never seeds the generator from the user's data, on the rule in AMB-38700.
  - 5. A bug report names the preset and the length, and not a recording, on the rule in AMB-38702.
  - 6. The app never caches a buffer between sessions to make plays match, on the rule in AMB-38704.
  - 7. A test of a generator checks range and spread, and never exact values, on the rule in AMB-38701.
- **Data:** the preset id and the buffer length.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the generators.
- **Dependencies:** AMB-23600.
- **Acceptance:**
  - [ ] Fresh buffer each play.
  - [ ] No sample promise.
  - [ ] Same character.
  - [ ] No user seed.
  - [ ] Tests use ranges.
- **Test plan:** unit (two buffers differ and share a range), manual script (replay one preset ten times).
- **Sources:** `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-soundscape.ts` fills each buffer from `Math.random` at commit 37105ab, and no spec line says what a listener may rely on.
- **Arabic and RTL:** Direction independent.

### AMB-38701 Brown noise that can pass full scale

- **Parent / sub-features:** child of AMB-38700, children AMB-38701.1 (the gain), AMB-38701.2 (the listener), AMB-38701.3 (limits)
- **What it does:** Names the risk that `generateBrownianNoiseSamples` multiplies a leaky integral by 3.5 and so may leave the range from minus one to one, and sets the rule that output is held inside that range before it reaches the speaker.
- **Rules and edge cases:**
  - 1. Brown noise output stays inside minus one to one before playback, on the rule in AMB-23600.
  - 2. The app never lets a sample past full scale reach the speaker, on the rule in AMB-38704.
  - 3. A listener never hears a crackle from a clipped peak, on the rule in AMB-38701.
  - 4. The app never lowers the whole preset to fix a rare peak, on the rule in AMB-38701.
  - 5. A test over a long buffer finds no sample outside the range after the guard, on the rule in AMB-38702.
  - 6. The app never hides the guard from the engine notes, on the rule in AMB-38704.
  - 7. A change to the 3.5 factor needs this rule to be re-run, on the rule in AMB-38700.
- **Data:** the buffer's own peak.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the generator.
- **Dependencies:** AMB-38700.
- **Acceptance:**
  - [ ] Range held.
  - [ ] No clipped peak.
  - [ ] No crackle.
  - [ ] Preset level kept.
  - [ ] Factor change re-tested.
- **Test plan:** unit (peak over a long buffer), manual script (play brown noise at the highest level).
- **Sources:** `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` scales the integral by 3.5 with no clamp at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38702 A droplet that never lands in the last samples

- **Parent / sub-features:** child of AMB-38700, children AMB-38702.1 (the tail), AMB-38702.2 (the listener), AMB-38702.3 (limits)
- **What it does:** Records that `generateDropletImpulses` only places a droplet when its 120 sample decay fits, so the final 120 samples hold no new droplet, and sets the rule that this gap never makes a loop seam audible.
- **Rules and edge cases:**
  - 1. A droplet is placed only when its whole decay fits in the buffer, on the rule in AMB-23600.
  - 2. The app never leaves an audible gap at the loop point, on the rule in AMB-38704.
  - 3. A listener on a long session hears an even patter across the seam, on the rule in AMB-38702.
  - 4. The app never doubles droplets near the seam to cover the gap, on the rule in AMB-38702.
  - 5. A test counts droplets in the last 120 samples and finds none, on the rule in AMB-38701.
  - 6. The app never lets a short buffer under 120 samples place a droplet, on the rule in AMB-38704.
  - 7. A change to the decay length needs the seam check to be re-run, on the rule in AMB-38700.
- **Data:** the buffer's own length and density.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the generator.
- **Dependencies:** AMB-38700.
- **Acceptance:**
  - [ ] Whole decay fits.
  - [ ] Seam not heard.
  - [ ] Even patter.
  - [ ] No doubling.
  - [ ] Short buffers safe.
- **Test plan:** unit (tail holds no new droplet), manual script (loop a rain preset for ten minutes).
- **Sources:** `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-soundscape.ts` checks `i + decayLen < numSamples` at commit 37105ab, and no spec line covers the seam.
- **Arabic and RTL:** Direction independent.

### AMB-38703 A thunder burst that starts and ends at silence

- **Parent / sub-features:** child of AMB-38700, children AMB-38703.1 (the envelope), AMB-38703.2 (the listener), AMB-38703.3 (limits)
- **What it does:** Records that `generateThunderBurstSamples` shapes brown noise with an envelope that is zero at both ends, and sets the rule that bursts join the base layer with no click.
- **Rules and edge cases:**
  - 1. A thunder burst starts and ends at silence, on the rule in AMB-23600.
  - 2. The app never lets a burst start with a click, on the rule in AMB-38704.
  - 3. A listener hears the burst rise and fall, on the rule in AMB-38703.
  - 4. The app never clamps a negative envelope value to anything but zero, on the rule in AMB-38703.
  - 5. A test finds the first and last samples within a small bound of zero, on the rule in AMB-38702.
  - 6. The app never plays two bursts so close that they stack past full scale, on the rule in AMB-38704.
  - 7. A change to the envelope needs the join check to be re-run, on the rule in AMB-38700.
- **Data:** the burst's own length.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the generator.
- **Dependencies:** AMB-38700.
- **Acceptance:**
  - [ ] Silent ends.
  - [ ] No click.
  - [ ] Rise and fall.
  - [ ] Zero clamp.
  - [ ] No stacking.
- **Test plan:** unit (first and last samples), manual script (play a thunder preset for five minutes).
- **Sources:** `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` `packages/core/src/focus-soundscape.ts` applies `Math.max(0, envelope)` at commit 37105ab, and no spec line covers burst joins.
- **Arabic and RTL:** Direction independent.

### AMB-38704 Limits of the noise generators

- **Parent / sub-features:** child of AMB-38700, children AMB-38704.1 (the limits), AMB-38704.2 (the listener), AMB-38704.3 (checks)
- **What it does:** Holds the limits for generated buffers, and never lets one case widen what the engine promises.
- **Rules and edge cases:**
  - 1. The generators follow the limits here, on the rule in AMB-23600.
  - 2. The app never promises a sound as heard in a real place, on the rule in AMB-38704.
  - 3. A reader of the spec finds the limits in plain words, on the rule in AMB-38704.
  - 4. The app never changes a limit for one preset, on the rule in AMB-38700.
  - 5. A tester who hits a limit sees which one, on the rule in AMB-38701.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38703.
  - 7. A tester who reports a limit finds it logged, on the rule in AMB-38702.
- **Data:** the generators' own limits.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the generators.
- **Dependencies:** AMB-38700.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No real-place claim.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits next to the catalog).
- **Sources:** `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the catalog at commit 37105ab and no rule covers generator limits.
- **Arabic and RTL:** Direction independent.
