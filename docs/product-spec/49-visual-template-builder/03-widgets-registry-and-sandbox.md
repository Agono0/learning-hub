# 49.03 Visual template builder: widgets, data sources and the no-code sandbox

**Status:** reachable - `apps/web/src/components/template-runtime/action-runner.ts` exists and the import graph reaches it; `apps/web/tests/template-action-runner.test.ts` imports it; not driven in a browser.

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Document model: `01-template-document-model.md`. Everything below is our design. The product rule is that shared templates are data and never script (`../00-README.md`, "No remote code"). Webstudio lets developers bring their own components and runs third party components in an iframe (architecture article, verified). We do not take that path: a template can only use widgets that ship inside the app. Creators extend the product by shipping a new app version or a plugin that the learner installs separately and approves (`../../plugins.md`), never by embedding code in a template.

### VTB-300 Widget registry

- **Parent / sub-features:** root of area. Children VTB-300.1 (entry shape), VTB-300.2 (versions), VTB-300.3 (categories), VTB-300.4 (capabilities)
- **What it does:** A fixed table of every kind a node can be. Each entry declares the widget's settings, the data it can read, the actions it can take, whether it takes children, and how it renders on each platform.
- **Rules and edge cases:**
  - 1. An entry has `kind`, `since` (the document schema version that introduced it), `category`, `label` and `description` (localized), `acceptsChildren`, `propsSchema`, `defaults`, `slots`, `reads` (data source ids), `actions` (action ids), `a11y` (role, name source, keyboard model) and `states` (the style states it supports).
  - 2. The registry is code in core, reviewed with the app. A template cannot add or change an entry.
  - 3. `propsSchema` is the single source for validation (VTB-110), inspector controls (VTB-240) and the transfer payload (VTB-250).
  - 4. An entry is never removed. A retired widget becomes `deprecated` with a `replacedBy`, so old templates keep rendering (VTB-620 rule 2).
  - 5. A widget declares `capabilities` it needs: `readLearnerData`, `writeLearnerState`, `playAudio`, `useCamera`, `openLink`. A capability not declared cannot be used by that widget. The renderer enforces this, not the widget.
  - 6. `since` is checked against the installed app's schema version: a template using a widget the app lacks shows the update-the-app state (VTB-620).
  - 7. `useCamera` is not available in the first wave. Listing it here reserves the name; no widget may declare it until a permission entry exists in `../11-permissions-security/`.
- **Data:** static registry in core. No migration.
- **API and events:** a read-only route `GET /api/template-registry` returns the registry to the builder (the builder could import it directly; the route exists for the MCP and CLI surfaces, `unknown` whether they need it).
- **UI:** insert menu categories (VTB-250).
- **Repo placement:** core `packages/core/src/template-runtime/registry.ts` (new), one file per widget under `template-runtime/widgets/` (new). Tests `packages/core/tests/template-registry.test.ts` (new).
- **Dependencies:** VTB-100.
- **Acceptance:**
  - [ ] Every entry has a props schema, defaults that validate against it, and an a11y model.
  - [ ] A widget using a capability it did not declare fails in a test.
  - [ ] No entry is deleted compared to the previous snapshot (a snapshot test fails on removal).
- **Test plan:** unit, snapshot (registry kinds list, so removal shows in review), property test (defaults validate).
- **Sources:** Webstudio's components declare metadata with label, category, states and preset styles so the builder can list and configure them (architecture article, "Native extensibility", verified; the article calls the API unstable). Our entry shape and capabilities list are our design.
- **Baseline:** `[~]` `packages/core/src/plugin.ts` defines contributions for plugins (palette actions, widgets, MCP tools, CLI commands per `docs/plugins.md`). Whether its dashboard widget contribution can be reused as a registry entry is `unknown` and the first implementation task is to read it and decide.
- **Arabic and RTL:** Every label and description is localized (Arabic included). The a11y model names the widget in the learner's language.

### VTB-310 First-wave widget catalog

- **Parent / sub-features:** child of VTB-300. Children VTB-310.1 (layout), VTB-310.2 (content), VTB-310.3 (study), VTB-310.4 (progress), VTB-310.5 (input)
- **What it does:** The widgets creators can use first. A short list with real behavior beats a long list of stubs.
- **Rules and edge cases:**
  - 1. Layout: `box` (flex or grid container), `stack`, `columns`, `tabs`, `accordion`, `divider`, `spacer`, `part` (VTB-150).
  - 2. Content: `heading`, `text`, `image`, `callout`, `quote`, `list`, `table` (read-only, up to 12 columns and 200 rows), `link`, `icon`.
  - 3. Study: `reviewButton` (starts a review session over a deck or tag), `deckList`, `cardPreview`, `dueCount`, `studyTimer` (starts a focus session), `blueprintRunner` (runs a study blueprint, VTB-350), `courseOutline`.
  - 4. Progress: `streak`, `progressRing`, `accuracyChart`, `heatmap`, `examCountdown`, `levelBadge`. Charts draw from data sources only (VTB-340), no pasted numbers.
  - 5. Input: `noteField`, `checklist`, `choice`, `reflectionPrompt`, `confidenceRating`. Their values are learner-owned state (VTB-510).
  - 6. Each widget has its own entry with props, states, a11y and tests. The catalog is a list of those entries, not one big file.
  - 7. A widget that shows learner data shows a clear empty state when there is none, never zero as if it were a result.
  - 8. No widget loads remote content. `image` uses assets only (VTB-160). `link` opens https links in the system browser after the learner confirms the address (VTB-360).
- **Data:** none beyond the registry.
- **API and events:** each widget declares events it emits to the app event bus (for example `review.completed` exists in the platform event catalog, listed in `docs/plugins.md`; any new event is added to the catalog first).
- **UI:** per widget.
- **Repo placement:** `packages/core/src/template-runtime/widgets/*.ts` (props, validation) and `apps/web/src/components/template-runtime/widgets/*.tsx` (rendering), both new.
- **Dependencies:** VTB-300, VTB-340.
- **Acceptance:**
  - [ ] Each listed widget validates, renders, has an empty state and passes its a11y test.
  - [ ] Table limits enforced.
  - [ ] No widget makes a network request on render (a test blocks network and renders every widget).
- **Test plan:** unit per widget, visual (each widget at three breakpoints and in RTL), a11y (axe-style check, `unknown` whether a tool is in the repo; the repo's own `packages/core/src/a11y/wcag.ts` handles contrast).
- **Sources:** our design. Widgets map to features in `../02-editor-blocks/` (content blocks), `../10-learning-integration/` and the study studios under `apps/web/app/`.
- **Baseline:** `[~]` registry shipped with layout, content and the study widgets `dueCount`, `reviewButton`, `deckList`, `cardPreview`, `studyTimer`, `blueprintRunner`, `courseOutline` (`packages/core/tests/template-widgets.test.ts`, `apps/web/tests/template-study-widgets.test.ts`). Content widgets `image`, `quote`, `link` and `icon` also shipped (`apps/web/tests/template-study-widgets.test.ts` covers their empty states). Progress widgets `streak`, `progressRing`, `accuracyChart`, `heatmap`, `examCountdown` and `levelBadge` also shipped, each showing a value or an honest "no data yet" instead of a zero. `table` also shipped with its 12-column and 200-row limits enforced in `template-runtime/widgets/table.ts` (it says when it truncated). The input widgets `noteField`, `checklist`, `choice`, `reflectionPrompt` and `confidenceRating` also shipped (AS-BUILT: values are checked against the widget's current props in `template-runtime/widgets/input.ts`, covered by `packages/core/tests/template-input-widgets.test.ts` and `apps/web/tests/template-input-widgets.test.ts`; the widgets draw read only in the builder's edit view and live in preview mode and in `TemplateActionHost`, which keeps values in memory and reports changes through `onInputChange`; a new input widget starts as an `input` node). Not built yet: storing the values in the install's `nodeState` on the device, an axe-style a11y pass, and per-widget events on the app bus. The first acceptance box therefore stays unticked.
- **Arabic and RTL:** Each widget's visual test includes Arabic content and RTL. Charts mirror their time axis only when the locale reads right to left (a proposal to confirm with `../13-settings-i18n/`).

### VTB-320 Actions

- **Parent / sub-features:** child of VTB-300. Children VTB-320.1 (action list), VTB-320.2 (confirmation), VTB-320.3 (results)
- **What it does:** A widget can do things when the learner taps it: start a review, open a page, set a variable. Actions are named and fixed, like data sources.
- **Rules and edge cases:**
  - 1. The action registry is a closed list: `navigate(pageId)`, `openLink(url)`, `startReview(scope)`, `startFocus(minutes)`, `setVariable(id, value)`, `toggleVariable(id)`, `markDone(itemId)`, `openBlueprint(ref)`.
  - 2. An action's arguments are typed and validated against the document at publish: `navigate` must name an existing page, `startReview` a deck or tag the template declares as a dependency (VTB-420).
  - 3. An action that leaves the template (open link) needs confirmation the first time per address (VTB-360).
  - 4. An action that changes learner data outside the template (start a review session writes scheduling state through the normal review path) goes through the app's own code, never through the template.
  - 5. No action deletes learner data. There is no delete action in the registry.
  - 6. Actions run on the learner's device only and never send data off the device.
- **Data:** action references on nodes `{event, action, args}`.
- **API and events:** emits `template.action.run` (local analytics event, off by default, see VTB-540).
- **UI:** an actions list in the inspector with the argument form.
- **Repo placement:** core `template-runtime/actions.ts` (new), web executor `apps/web/src/components/template-runtime/action-runner.ts` (new).
- **Dependencies:** VTB-300, VTB-420.
- **Acceptance:**
  - [x] Action to a missing page is a publish error. (`checkAction`/`validateActions` emit `action-target-missing`; the validator turns it into a publish error.)
  - [x] No registry action can delete learner data. (The closed list has no delete; a test asserts none of the names match delete/remove/destroy.)
  - [x] External link needs a first-time confirmation. (The runner returns `needs-confirmation` and the learner host asks once per address on the device.)
- **Test plan:** unit (argument validation), UI.
- **As built:** core `template-runtime/actions.ts` (closed registry, typed args, `checkAction` plans, `validateActions` wired into the validator as publish errors), the web runner `action-runner.ts`, and `TemplateActionHost` for learner pages (tap handling, once-per-address link dialog). The actions inspector lists and adds actions with an argument control per action. Study actions (startReview, openBlueprint) only run when the page passes the app's handlers; no learner page mounts the host yet.
- **Baseline:** `[~]` registry, validation, runner, host and inspector shipped; the host is not mounted on a learner page yet.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** No direction-specific behavior. Confirmation dialog text is localized.

### VTB-330 Motion presets

- **Parent / sub-features:** child of VTB-300
- **What it does:** A small set of fixed animations (fade in, slide in from inline-start, number count up) that respect the learner's reduced-motion setting.
- **Rules and edge cases:**
  - 1. Presets are ids in a closed list. A template cannot define keyframes.
  - 2. Under reduced motion every preset resolves to its final state with no movement (the app already honors this via `useReducedMotion` as `../00-README.md` rules state).
  - 3. A preset may not flash more than 3 times per second.
  - 4. Duration is clamped to 100 to 800 ms.
  - 5. Webstudio's animation package is proprietary and under a vendor EULA (README, verified), so it is not used and not copied.
- **Data:** preset id and duration on a node.
- **API and events:** none.
- **UI:** a motion section in the inspector with a live preview that obeys the creator's own reduced-motion setting.
- **Repo placement:** core `template-runtime/motion.ts` (new).
- **Dependencies:** VTB-121.
- **Acceptance:**
  - [x] Reduced motion produces no movement. (`motionClass`/`motionStyle` return nothing under reduced motion; the CSS also has a `prefers-reduced-motion` guard, and the editor preview passes the creator's setting.)
  - [x] Duration clamped. (`clampMotionDuration` clamps to 100-800 ms; the schema rejects out-of-range values.)
- **Test plan:** unit, UI with reduced motion emulated.
- **As built:** core `template-runtime/motion.ts` (closed presets, clamping, reduced-motion resolution), `motion` on the node, renderer classes plus the keyframes and reduced-motion guard in globals.css, the Motion section in the inspector, and `setMotion` in the command layer. The RTL mirror uses `--lh-motion-dir` on `[dir='rtl']`.
- **Sources:** Webstudio README license note (verified). Rest is our design.
- **Baseline:** `[~]` reduced motion is honored in `apps/web/app/globals.css`; presets, clamping and the inspector shipped on this branch.
- **Arabic and RTL:** "slide in from inline-start" mirrors.

### VTB-332 Audio clips

- **Parent / sub-features:** child of VTB-300
- **What it does:** Lets a widget play a short clip that ships in the package (a pronunciation, a listening item).
- **Rules and edge cases:**
  - 1. Format: one agreed open format, `unknown` which until the audio entries in `../08-ambient-focus/` fix it. Limit 300 KB per clip, 20 clips per template (proposal).
  - 2. Playback starts only on a learner action, never on load.
  - 3. The widget has a visible control and a text alternative (a transcript field is required before publish).
  - 4. Clips respect the device mute state and the app's audio ducking rules.
- **Data:** `assets` entries with `mime` audio.
- **API and events:** `playAudio` capability.
- **UI:** audio widget in the catalog.
- **Repo placement:** widget `audioClip` (new).
- **Dependencies:** VTB-160, VTB-300.
- **Acceptance:**
  - [ ] No autoplay.
  - [ ] Transcript required.
- **Test plan:** unit, UI.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Transcript carries its own language tag.

### VTB-340 Data source registry

- **Parent / sub-features:** child of VTB-300. Children VTB-340.1 (entry shape), VTB-340.2 (read-only adapter), VTB-340.3 (cost limits), VTB-340.4 (empty and error results)
- **What it does:** The closed list of values a template can read from the learner's own data. It is the only door from a template to learner data.
- **Rules and edge cases:**
  - 1. Each source has `id`, `args` (typed), `result` type, `cost` class (cheap, indexed, scan), `privacy` class (`aggregate`, `item`, `content`), and the capability it needs.
  - 2. First-wave sources are aggregates: due counts, streak, accuracy per deck, minutes studied per day, exam date. `content` sources (card text, note text) exist only for items inside decks and notes the template itself declared as dependencies (VTB-420).
  - 3. The adapter is read-only. It uses repo read functions in `packages/db/src/repos/` and has no write path.
  - 4. `scan` cost sources are cached per page view and limited to one run per 5 seconds per source (proposal). A page with more than 20 distinct data source calls fails the performance check (VTB-640).
  - 5. A source returns `{status: "ok" | "empty" | "error", value}`. Widgets render empty and error states; a template cannot read the error text.
  - 6. A source never returns data of another person. Group and league data are separate sources with their own privacy class and are not in the first wave.
  - 7. Sources that read data tied to the encrypted private vault (`../27-encryption-private-vault/`) return `empty` unless the vault is unlocked, and never log values.
- **Data:** static registry.
- **API and events:** none.
- **UI:** the binding picker (VTB-140) lists sources with their type and a plain-words privacy label.
- **Repo placement:** core `template-runtime/data-sources.ts` (new), db read adapter `packages/db/src/template-data-adapter.ts` (new).
- **Dependencies:** VTB-140, `packages/db/src/repos/`.
- **Acceptance:**
  - [ ] The adapter module imports no write function (a lint test greps the import list).
  - [ ] A template can read an undeclared deck's content: no.
  - [ ] Over-budget pages are flagged.
- **Test plan:** unit (adapter against a fixture DB), property test (a random template cannot request an undeclared item), handler.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** Values are raw. Formatting is the widget's job at render (VTB-140 rule on `format`).

### VTB-350 Study blueprint widget

- **Parent / sub-features:** child of VTB-310
- **What it does:** Lets a template include a study method defined as a blueprint, so a custom study system (phases, timers, counters) runs inside a template page. This ties the visual builder to the blueprint and plugin system the product already has.
- **Rules and edge cases:**
  - 1. A template can embed a blueprint document in its package. It is validated with the same rules as an installed blueprint (`packages/core/src/blueprint/validate.ts`).
  - 2. The embedded blueprint runs through the existing runtime (`packages/core/src/blueprint/runtime.ts`), not a copy.
  - 3. Embedding does not register the blueprint as a palette action or MCP tool. It is visible only inside the template unless the learner chooses "also install as a method".
  - 4. A blueprint update comes through a template release and follows the merge rules (VTB-510). Session history from `history.ts` stays on the learner's device.
- **Data:** blueprint JSON inside the package; session history in the existing blueprint history store.
- **API and events:** existing blueprint events.
- **UI:** blueprint runner widget in the catalog.
- **Repo placement:** widget `blueprintRunner` (new), using `packages/core/src/blueprint/*` (verified present).
- **Dependencies:** VTB-300.
- **Acceptance:**
  - [ ] An invalid blueprint blocks publish.
  - [ ] Session history survives a template update.
  - [ ] No palette or MCP registration without the learner's choice.
- **Test plan:** unit, handler.
- **Sources:** `docs/study-blueprints.md` (repo, read). Our design.
- **Baseline:** `[~]` blueprints exist and run on `/blueprints`; they are not embeddable in pages.
- **Arabic and RTL:** Blueprint phase text uses the blueprint's own language fields.

### VTB-360 Links that leave a template

- **Parent / sub-features:** child of VTB-320
- **What it does:** Protects a learner from a template that sends them somewhere they did not expect.
- **Rules and edge cases:**
  - 1. Only `https` is allowed. The visible text and the target address are both shown before the first open per address, and a link whose text looks like an address but points elsewhere shows a warning.
  - 2. The first confirmation is remembered per template and address, and cleared when an update changes the address.
  - 3. Links open in the system browser, never inside the template frame.
  - 4. The creator cannot set tracking parameters in the first wave: query strings longer than 100 characters are refused (proposal).
- **Data:** `template_install_state` link confirmations.
- **API and events:** none.
- **UI:** confirmation sheet.
- **Repo placement:** action runner.
- **Dependencies:** VTB-320.
- **Acceptance:**
  - [x] Non-https refused.
  - [~] Mismatch warning shown. The text-versus-address check and the warning text are unit-tested; the sheet itself was not rendered or captured.
  - [~] Address change on update clears confirmation. The pruning rule is unit-tested and the host calls it on every template update; no UI run covered the update path.
- **Test plan:** unit, UI.
- **Sources:** our design.
- **Baseline:** `[ ]`.
- **Arabic and RTL:** The address is shown left to right inside an RTL sheet with isolation marks.
