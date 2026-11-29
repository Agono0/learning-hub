# 49.07 Visual template builder: security, testing and rollout

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Everything below is our design. Security reuses the existing posture: templates are untrusted input, as blueprint files are (`docs/study-blueprints.md`, "Files are untrusted input"), channel manifests are verified before trust, and the share channel code treats a hostile backup or manifest as an expected case (`docs/share-channels.md`, "Invite token format and integrity notes").

### VTB-700 Threat model

- **Parent / sub-features:** root of area. Children VTB-700.1 (hostile creator), VTB-700.2 (hostile host), VTB-700.3 (tampered package), VTB-700.4 (stolen channel key)
- **What it does:** Lists who can attack and what each is blocked by, so every control in this folder has a reason.
- **Rules and edge cases:**
  - 1. **Hostile creator:** a template that tries to run code, restyle the app, read data it did not declare, phish with a fake login, or send data out. Blocked by: no code in the format (VTB-100 rule 8), closed property list (VTB-121), scoped CSS (VTB-600 rule 3), declared needs (VTB-420), closed data sources and actions (VTB-320, VTB-340), no network from the renderer (VTB-610), link confirmation (VTB-360), no remote assets (VTB-160).
  - 2. **Hostile host:** a host serving a different package than the creator published. Blocked by: signed manifest, hash of every file (VTB-400).
  - 3. **Replay of an old release:** a host serving an old version to downgrade a learner onto a known bad release. Blocked by: version ordering and a refusal to install a lower version than the installed one unless the learner chose rollback (VTB-500 rule 7, VTB-530).
  - 4. **Stolen channel key:** an attacker publishes as the creator. Mitigation: key rotation invalidates tokens (existing behavior), a new key requires the learner to confirm a "creator key changed" notice before applying anything from it, and a yanked release flow (VTB-540). Full recovery policy is `unknown` and needs a decision.
  - 5. **Phishing inside a template:** a page that imitates an app screen to ask for a password or a payment. The app never asks for secrets inside a template: widgets have no password or payment field type. A banner marks every template page with the template name and creator handle in the chrome the template cannot style.
  - 6. **Data exfiltration through links:** query parameters carrying learner data. Blocked by: links are static strings, never built from learner data in the first wave (a link prop cannot bind to a data source).
  - 7. **Denial of service:** huge documents, deep trees, expensive expressions. Blocked by: limits (VTB-100 rule 6, VTB-140 rule 4, VTB-340 rule 4).
  - 8. **Abuse content:** harmful material in a template. The channel model has no central moderation; listing in the marketplace goes through `../07-design-marketplace/` moderation. A learner can report and remove any template.
- **Data:** none.
- **API and events:** none.
- **UI:** the template chrome banner (rule 5) and the creator key change notice (rule 4).
- **Repo placement:** controls live in the entries cited.
- **Dependencies:** all of the above.
- **Acceptance:**
  - [ ] Each rule has a named test in VTB-710.
  - [ ] A template cannot style or cover the chrome banner (visual test).
  - [ ] A link prop cannot bind to learner data (validator test).
- **Test plan:** see VTB-710.
- **Sources:** our design. Webstudio runs published projects on separate isolated workers so a malicious script cannot reach other projects (architecture article, "Decoupled publishing", verified); our approach is to run no creator code at all.
- **Baseline:** `[~]` channels verify schema and checksums before trust (`docs/share-channels.md`).
- **Arabic and RTL:** The chrome banner mirrors and shows the handle with direction isolation.

### VTB-710 Test plan for the whole area

- **Parent / sub-features:** child of VTB-700. Children VTB-710.1 (unit), VTB-710.2 (property), VTB-710.3 (fixtures), VTB-710.4 (UI), VTB-710.5 (security), VTB-710.6 (manual)
- **What it does:** The tests every part of this folder must have before it is ticked.
- **Rules and edge cases:**
  - 1. **Unit:** each pure module in `packages/core/src/template-doc/`, `template-editor/`, `template-package/` and `template-runtime/` has a vitest file under `packages/core/tests/`.
  - 2. **Property tests** (names): valid patches keep the document valid; undo all returns the start; merge never changes learner-owned rows; applying a release twice equals once; the computed release level is never below the true level; computed needs cover usage; resolve is deterministic.
  - 3. **Fixtures:** a hostile fixtures folder with one file per threat in VTB-700 rule 1 to 7. Each must be refused or neutralized.
  - 4. **UI:** Playwright flows: create from a starter, edit at three breakpoints, publish to a local host, install on a second profile, publish an update, see the change log, apply, roll back.
  - 5. **Security:** the hostile fixtures plus a network-blocked render of every starter.
  - 6. **Manual script:** install and update on the Windows build and an Android device. Not run in this spec.
  - 7. The final end-to-end flow is a single test and also the demo script: a creator publishes 1.0.0, a learner installs it and types an answer, the creator publishes 1.1.0 with a note, the learner updates and the answer is still there.
- **Data:** fixtures under `packages/core/tests/fixtures/templates/` (new).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** tests and fixtures.
- **Dependencies:** all.
- **Acceptance:**
  - [ ] The end-to-end flow in rule 7 passes in CI.
  - [ ] Every hostile fixture is refused.
- **Test plan:** this entry is the test plan.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** The end-to-end flow also runs once in Arabic with RTL.

### VTB-720 Rollout phases

- **Parent / sub-features:** child of VTB-700. Children VTB-720.1 to VTB-720.5 (phases)
- **What it does:** Orders the work so each phase ships something a person can use, and the risky parts come after the safe base.
- **Rules and edge cases:**
  - 1. **Phase 1, document and runtime (size L, split before starting):** VTB-100 to VTB-140, VTB-600, VTB-610, VTB-620, a few widgets, starters rendering read-only on all platforms. Acceptance: starters render on web, Windows and Android.
  - 2. **Phase 2, builder:** VTB-200 to VTB-280, the first-wave catalog (VTB-310), actions and data sources (VTB-320, VTB-340). Acceptance: a creator builds and saves a template from a starter.
  - 3. **Phase 3, publish and install:** VTB-400 to VTB-450, share channel extension. Acceptance: publish to a local host and install on a second profile.
  - 4. **Phase 4, updates:** VTB-500 to VTB-540. Acceptance: the end-to-end flow in VTB-710 rule 7.
  - 5. **Phase 5, polish:** accessibility conformance pass (VTB-640), performance (VTB-630), phone editor (VTB-270), blueprint widget (VTB-350), motion (VTB-330), audio (VTB-332), creator insights, beta channel.
  - 6. Collaboration (VTB-290), a central marketplace and paid templates are not scheduled. They need decisions listed in `00-webstudio-study-and-architecture.md` (Q1 to Q3).
  - 7. Each phase is behind a feature flag and off for learners until its acceptance passes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** as listed.
- **Acceptance:**
  - [ ] Each phase has a written acceptance run recorded in its PR.
- **Test plan:** per phase acceptance.
- **Sources:** our design. Effort sizes follow the legend in `../00-README.md`.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Arabic and RTL tests are part of each phase's acceptance, not a later phase.

### VTB-730 Learning-science tie-in

- **Parent / sub-features:** child of VTB-700
- **What it does:** Keeps templates from being only a layout tool. A template is a study system, and the engine stays the source of truth for learning.
- **Rules and edge cases:**
  - 1. Study widgets call the normal review, focus and blueprint paths, so scheduling, XP and history behave as they do outside a template.
  - 2. A template cannot alter scheduling algorithms, XP rules, streak rules or leaderboards. It can only read their results (VTB-340) and start sessions (VTB-320).
  - 3. Because leagues and competition reward real study, a template cannot award XP or fake progress: charts draw from data sources only (VTB-310 rule 4).
  - 4. The starters (VTB-260) are built on retrieval practice, spaced review and reflection widgets, which `../10-learning-integration/` ties to the engine.
  - 5. Template creators can see aggregate install and update counts only (VTB-540), never per-learner results.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** VTB-310, VTB-340.
- **Acceptance:**
  - [ ] No registry action or data source can change scheduling or XP.
- **Test plan:** unit (registry lint: no write path to scheduling).
- **Sources:** product vision as recorded for the project: study material sharing where creator updates propagate to installers, and a plugin and blueprint system for custom study systems. See also `../LANES.md` rule on the learning tie-in.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** No direction-specific behavior.
