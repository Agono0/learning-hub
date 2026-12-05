# 08.35 Ambient focus: rules for authoring scenes and sound packs

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/pack-audio-rules.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `apps/web/src/lib/audio-graph.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. These rules govern packs a publisher submits, and they are checked at review rather than trusted.

### AMB-3300 What a pack must declare

- **Parent / sub-features:** child of AMB-100, children AMB-3300.1 (manifest), AMB-3300.2 (required), AMB-3300.3 (limits)
- **What it does:** Requires every scene or sound pack to carry a manifest that states what it needs and what it does, so review and the app can both read the same facts.
- **Rules and edge cases:**
  - 1. The manifest declares kind, layers or scene assets, a still frame, a motion layer count, a frame budget, and whether time of day variants exist.
  - 2. A sound pack declares each layer's file, its loop points and its measured loudness.
  - 3. A scene declares its still frame, because a scene without one cannot run under reduced motion (AMB-2801) or on a weak device (AMB-2804).
  - 4. The manifest declares any dependency on a block type or another pack, using the marketplace dependency rules (MKT-2500).
  - 5. A pack without a complete manifest is rejected at review with the missing field named.
  - 6. The manifest is stored with the pack and shown in its details panel, so a user can see what it needs.
  - 7. The manifest schema lives in one file and a change to it requires review.
- **Data:** pack manifest.
- **API and events:** none.
- **UI:** a details panel listing the manifest facts.
- **Repo placement:** pack loader, pack schema.
- **Dependencies:** AMB-100, MKT-2500.
- **Acceptance:**
  - [ ] Manifest fields required.
  - [ ] Sound layers declare loop points and loudness.
  - [ ] Still frame required for scenes.
  - [ ] Missing field named at rejection.
- **Test plan:** unit (schema validation), integration (submit an incomplete pack).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/manifest-rules.ts` holds the fields each kind must declare, the missing field named in a refusal, the declared dependencies, the manifest shown in the details panel and the single schema file; `audio/packs.ts` already validated an installed manifest and still does.
- **Arabic and RTL:** Manifest values are language neutral; labels in the details panel are translated.

### AMB-3301 Audio rules for a sound pack

- **Parent / sub-features:** child of AMB-3300, children AMB-3301.1 (levels), AMB-3301.2 (loops), AMB-3301.3 (limits)
- **What it does:** Sets the audio quality bar a pack must meet, so a quiet pack and a loud pack behave the same under the app's ceiling.
- **Rules and edge cases:**
  - 1. Every layer is delivered at a stated sample rate of 44.1 or 48 kHz, mono or stereo, with no clipping in the file.
  - 2. Loop points must produce no click and no gap, verified by an automated render of 30 seconds across the loop.
  - 3. Measured loudness per layer is supplied and must fall within the pack reference range, or the pack is rescaled at build.
  - 4. No layer may contain a sudden transient louder than the rest by more than 6 dB, which would trip the limiter audibly.
  - 5. A pack's total download size is capped at 8 MB, the same cap the import path enforces (`PACK_MAX_BYTES`, AMB-1904 rule 1), and a pack over the cap is refused with the size stated; a cap set above the import gate would bind nothing, so the review cap is the gate's number. The 25 MB this rule carried until 2026-12-02 opened a band: a pack between 8 and 25 MB passed review here and was then refused at both import points, so an author who followed the rules shipped a pack nobody could install. Naming the band is what keeps 25 from coming back.
  - 6. Files are delivered without embedded metadata, cover art or trailing silence, and the build strips any it finds.
  - 7. A pack that fails any of these is refused at review with the failing check named, not silently fixed.
- **Data:** per layer loudness and loop points.
- **API and events:** none.
- **UI:** none; failures appear in the review outcome.
- **Repo placement:** pack build, review checks.
- **Dependencies:** AMB-3300, AMB-2405.
- **Acceptance:**
  - [ ] Stated sample rate, no clipping.
  - [ ] Automated loop render check.
  - [ ] Loudness within reference range.
  - [ ] 8 MB cap with the size stated.
- **Test plan:** audio (loop render and transient check), unit (size cap).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/audio-rules.ts` holds the two sample rates, the clipping, loop click, loop gap, loudness, transient and metadata checks each named, the 8 MB cap with the size stated, and the refusal that fixes nothing silently. `PACK_MAX_BYTES` in `packages/core/src/audio/packs.ts` cites AMB-1904 rule 1 in its own comment, so the constant documented its rule while this entry drifted to 25: where a document and an enforced constant disagree, the constant is the fact until someone shows the constant is wrong.
- **Arabic and RTL:** Not applicable; audio is language neutral.

### AMB-3302 Motion rules for a scene pack

- **Parent / sub-features:** child of AMB-3300, children AMB-3302.1 (layers), AMB-3302.2 (frames), AMB-3302.3 (limits)
- **What it does:** Sets the motion bar a scene must meet so a scene cannot make a device hot or make a room restless.
- **Rules and edge cases:**
  - 1. At most three moving layers, and the manifest states each layer's kind.
  - 2. No scene animates faster than 30 frames per second by design, and no scene uses a flash or a strobe (AMB-2805 rule 2).
  - 3. A scene must supply a still frame that the author chose, not a frame extracted at random.
  - 4. A scene's brightest and darkest frames must both keep the clock's contrast requirement when a clock is shown (AMB-3005).
  - 5. A scene must not animate in response to a person's activity or presence (AMB-2805 rule 7).
  - 6. A scene's assets are capped at 8 MB, and a scene over the cap is refused with the size stated.
  - 7. A scene that fails the frame budget on the reference device twice in review is refused with the measurement shown.
- **Data:** scene layer kinds, still frame, asset sizes.
- **API and events:** none.
- **UI:** none; measurements appear in the review outcome.
- **Repo placement:** pack build, review checks.
- **Dependencies:** AMB-3300, AMB-2800.
- **Acceptance:**
  - [ ] Three moving layers maximum.
  - [ ] Authored still frame required.
  - [ ] Contrast kept at both brightness extremes.
  - [ ] 8 MB cap and frame budget measured.
- **Test plan:** performance measurement on the reference device, contrast measurement, unit (size cap).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/scene-rules.ts` holds the three moving layer ceiling, the 30 fps cap, the refusal of flash and strobe, the chosen still frame, the clock contrast at both ends, the refusal of activity-bound motion, the 8 MB cap and the two missed budgets in review. This 8 MB is a review rule and not a runtime cap: no scene-pack type, store or import path exists anywhere in the tree, so unlike the sound pack's cap there is nothing enforcing it yet, and the two 8 MBs must not be read as two enforced kinds.
- **Arabic and RTL:** Scenes must state whether they mirror in RTL; a scene that cannot mirror must say so in its manifest.

### AMB-3303 Content rules for pack names and text

- **Parent / sub-features:** child of AMB-3300, children AMB-3303.1 (names), AMB-3303.2 (prohibited), AMB-3303.3 (limits)
- **What it does:** Keeps pack names and any text inside a pack descriptive and free of claims, since a pack's name is the first thing a user reads.
- **Rules and edge cases:**
  - 1. A pack name describes the scene or sound in plain words and must not include a benefit, a superlative or a health term.
  - 2. Any text drawn inside a scene must be declared in the manifest with its language, so it can be translated or removed.
  - 3. Text inside a scene must not be the only carrier of session state, because the app provides that separately (AMB-2803).
  - 4. A pack must not include a logo, a brand mark or another product's name.
  - 5. Prohibited terms are checked with the same list used for listings (MKT-2602), including Arabic equivalents.
  - 6. A pack whose scene contains text in a language it did not declare is refused at review.
  - 7. A pack name that impersonates a known app, scene or sound is refused with the conflict named.
- **Data:** pack name, declared text with language.
- **API and events:** none.
- **UI:** a text list in the details panel.
- **Repo placement:** review checks, pack schema.
- **Dependencies:** AMB-3300, MKT-2602.
- **Acceptance:**
  - [ ] Plain descriptive names only.
  - [ ] Scene text declared with language.
  - [ ] No brand marks.
  - [ ] Undeclared text refused.
- **Test plan:** review (name and text check), unit (declared text validation), copy review of the Arabic terms.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/naming-rules.ts` holds the prohibited name terms, the refusal that names a conflict or the terms found, the declared scene text with its language, the rule that scene text never carries session state and the shared prohibited terms list.
- **Arabic and RTL:** Names may be in any language; declared scene text is checked in its own language and direction.

### AMB-3304 Packs and privacy

- **Parent / sub-features:** child of AMB-3300, children AMB-3304.1 (no collection), AMB-3304.2 (no network), AMB-3304.3 (limits)
- **What it does:** Stops a pack from doing anything except drawing and playing sound, so installing a scene cannot become installing a tracker.
- **Rules and edge cases:**
  - 1. A pack contains no executable code; scenes are data, and the app's renderer draws them.
  - 2. A pack declares no network access, and the build rejects a pack whose assets reference a remote URL.
  - 3. A pack cannot read session state, notes, habits or any other user data.
  - 4. A pack's assets are stored with the pack and served locally, never fetched at run time.
  - 5. A pack cannot request a permission of any kind; the permission list for packs is empty by design.
  - 6. A test asserts the pack loader exposes no data or network interface to a pack.
  - 7. A pack that attempts any of these is refused at review and named in the review outcome.
- **Data:** none.
- **API and events:** none.
- **UI:** a line in the details panel stating that a pack cannot access data or the network.
- **Repo placement:** pack loader, review checks.
- **Dependencies:** AMB-3300.
- **Acceptance:**
  - [ ] No code in a pack.
  - [ ] No remote asset references.
  - [ ] No data access.
  - [ ] Loader exposes no interface.
- **Test plan:** unit (loader interface test), review (asset reference scan).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/privacy-rules.ts` holds the refusal of executable files, the refusal of remote references, no data interface, no permission list, local serving and the loader that exposes no data or network interface, with the refusal naming what was attempted.
- **Arabic and RTL:** The line is translated; pack assets keep their own direction where they carry text.

### AMB-3305 Testing a pack before submission

- **Parent / sub-features:** child of AMB-3300, children AMB-3305.1 (harness), AMB-3305.2 (checks), AMB-3305.3 (limits)
- **What it does:** Gives publishers the same checks review will run, so a pack is not refused for something they could have measured themselves.
- **Rules and edge cases:**
  - 1. A local harness runs the loop render, loudness measurement, frame budget, size and contrast checks and prints a pass or fail per check.
  - 2. The harness uses the same thresholds as review, from the same configuration file.
  - 3. A failing check names the asset and the measured value against the threshold.
  - 4. The harness runs offline and needs no account.
  - 5. Its output can be attached to a submission, and review still runs its own pass rather than trusting the attachment.
  - 6. The harness never uploads anything on its own.
  - 7. A pack that passes the harness can still be refused for content reasons, and the submission form says so.
- **Data:** harness output.
- **API and events:** none.
- **UI:** none; the harness is a command line tool.
- **Repo placement:** pack tooling.
- **Dependencies:** AMB-3301, AMB-3302.
- **Acceptance:**
  - [ ] Same thresholds as review, one config.
  - [ ] Failing check names asset and values.
  - [ ] Runs offline with no account.
  - [ ] Review still runs its own pass.
- **Test plan:** unit (threshold parity), manual script (run the harness on a failing pack).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/harness.ts` holds the five checks, the shared threshold file, a pass or fail per check with asset and both numbers, the offline run with no account, no upload, review not trusting the attachment and a pass promising nothing.
- **Arabic and RTL:** Harness output is English only and that is stated in its help.

### AMB-3306 What the rules do not promise

- **Parent / sub-features:** child of AMB-3300, children AMB-3306.1 (no quality claim), AMB-3306.2 (wording), AMB-3306.3 (review)
- **What it does:** States that passing these rules means a pack is well formed, not that it is good, safe for every device or beneficial.
- **Rules and edge cases:**
  - 1. The review outcome says the pack passed the listed checks, and nothing about quality or taste.
  - 2. No listing or pack details claim a pack is optimised, tested on all devices or guaranteed smooth.
  - 3. Measurements are reported as measured on the reference device, with that phrase in the details panel.
  - 4. No rule implies a health, sleep or concentration benefit, and a pack description claiming one is refused (AMB-2806).
  - 5. The rules are described as form checks in the publisher help.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. A test asserts the review outcome template has no quality field.
- **Data:** outcome text.
- **API and events:** none.
- **UI:** the details panel measurement line and the outcome text.
- **Repo placement:** review outcome, strings file.
- **Dependencies:** AMB-3300.
- **Acceptance:**
  - [ ] Outcome states checks only.
  - [ ] Measurements named as reference device.
  - [ ] No optimisation or guarantee claim.
  - [ ] No quality field in the template.
- **Test plan:** copy review, unit (template test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-rules/outcome.ts` holds the outcome template with no quality field, the prohibited listing claims, the reference device phrase, the benefit claim check, the form-checks wording in the publisher help and no quality field in the template.
- **Arabic and RTL:** The wording is translated with the same limits; no quality claim is added in translation.
