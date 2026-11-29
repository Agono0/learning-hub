# 19.38 Blueprint plugin bridge and library rules

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/blueprint/plugin.ts` (header, counters, `describeBlueprint`, `blueprintToPlugin` and `installBlueprint` read) and `library.ts` (`installIntoLibrary`, `uninstallFromLibrary`, `startInLibrary` and `readLibrary` read): installing a blueprint registers a regular plugin through the existing loader, named `blueprint-` plus the id, so it shows up as a command palette action, a dashboard widget, an MCP tool named `blueprint_<id>_plan`, a CLI command and event listeners that feed its counters; blueprints never run code of their own and the plugin is generated from validated data; counters live in a process-wide map; `describeBlueprint` gives a plain text plan (name, version, estimated minutes, summary, numbered phases with kind, title and instructions, and counters); an id already installed is reported as an issue because the loader dedupes by name; the library holds installed blueprints and sessions by id; installing the same id replaces it and deletes its running session; uninstalling removes the session too; `readLibrary` keeps at most `MAX_INSTALLED_BLUEPRINTS` 50, drops duplicates and invalid entries, and keeps a session only when its blueprint version matches and its phase still exists.

### PLN-403 A blueprint becomes a plugin with no code of its own

- **Parent / sub-features:** PLN-380.
- **What it does:** Installing a blueprint registers a generated plugin from validated data.
- **Rules and edge cases:**
  - 1. 1. `installBlueprint` validates first and registers only a valid blueprint.
  - 2. 2. The plugin name is blueprint- plus the id.
  - 3. 3. The plugin adds a palette action, a dashboard widget, an MCP tool and a CLI command.
  - 4. 4. The MCP tool is named blueprint, the id with dashes as underscores, and plan.
  - 5. 5. The tool and command only return the plan text.
  - 6. 6. No blueprint field is run as code.
  - 7. 7. Warnings from validation are returned with the install.
  - 8. 8. A test installs a sample and asserts the four surfaces and the names.
- **Data:** the registered plugin.
- **API and events:** an MCP tool per blueprint, read only.
- **UI:** a palette entry and a widget.
- **Repo placement:** `packages/core/src/blueprint/plugin.ts:45` and `:99`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Only valid blueprints register.
  - [ ] Surfaces are read only.
- **Test plan:** a four-surface test; a name test; a no-code test.
- **Sources:** `packages/core/src/blueprint/plugin.ts:1` to `:9`, `:45` to `:90` and `:99`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Palette labels are English, Arabic labels are a gap.

### PLN-404 Installing the same id twice

- **Parent / sub-features:** PLN-403.
- **What it does:** The plugin path refuses a second install of one id and the library path replaces it.
- **Rules and edge cases:**
  - 1. 1. The plugin loader dedupes by name, so a second install returns an issue that the blueprint is already installed.
  - 2. 2. The library path replaces the blueprint with the same id, any version.
  - 3. 3. A replace deletes the running session built on the old phases.
  - 4. 4. The learner is told that the session was reset.
  - 5. 5. The two paths differ, which is a finding: one refuses and one replaces.
  - 6. 6. The learner sees one consistent message, `proposal`.
  - 7. 7. History of earlier sessions is kept.
  - 8. 8. A test installs twice by each path and asserts the refusal and the replace with the session gone.
- **Data:** none.
- **API and events:** none.
- **UI:** a replace confirm dialog, `proposal`.
- **Repo placement:** `packages/core/src/blueprint/plugin.ts:99` and `library.ts:22`.
- **Dependencies:** PLN-403.
- **Acceptance:**
  - [ ] A replace resets the session.
  - [ ] The difference is documented.
- **Test plan:** a plugin-twice test; a library-replace test; a history test.
- **Sources:** `packages/core/src/blueprint/plugin.ts:91` to `:110` and `library.ts:22` to `:42`.
- **Baseline:** `[x]` both exist, the dialog `[ ]`.
- **Arabic and RTL:** The dialog mirrors.

### PLN-405 Counters are in memory

- **Parent / sub-features:** PLN-403.
- **What it does:** Event counters live in process memory and can be reset.
- **Rules and edge cases:**
  - 1. 1. A counter map exists per blueprint id.
  - 2. 2. It starts at 0 for each trigger counter.
  - 3. 3. A matching event adds 1.
  - 4. 4. Counters reset when the process restarts, a finding.
  - 5. 5. `getBlueprintCounters` returns a copy.
  - 6. 6. `resetBlueprintCounters` clears all for tests and hot reload.
  - 7. 7. The status text says counters are since this start, `proposal`.
  - 8. 8. A test fires events, reads a copy, changes it and asserts the store is unchanged.
- **Data:** an in-memory map.
- **API and events:** none.
- **UI:** a counter line with a since-start note.
- **Repo placement:** `packages/core/src/blueprint/plugin.ts:19` to `:30`.
- **Dependencies:** PLN-403.
- **Acceptance:**
  - [ ] Reads are copies.
  - [ ] The limit is stated.
- **Test plan:** a copy test; a reset test; a restart test.
- **Sources:** `packages/core/src/blueprint/plugin.ts:19` to `:30`.
- **Baseline:** `[x]` exists, the note `[ ]`.
- **Arabic and RTL:** The line mirrors.

### PLN-406 The plain text plan

- **Parent / sub-features:** PLN-403.
- **What it does:** One text plan is shared by the tool, the command and the page.
- **Rules and edge cases:**
  - 1. 1. The first line holds name, version and estimated minutes.
  - 2. 2. The second line is the summary.
  - 3. 3. Each phase is a numbered line with kind, title and instructions.
  - 4. 4. Counter lines follow, with label or counter key and value.
  - 5. 5. The estimate uses default params.
  - 6. 6. The text is plain and has no markup.
  - 7. 7. The same blueprint gives the same text.
  - 8. 8. A test describes a three-phase sample and asserts 3 numbered lines.
- **Data:** none.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/blueprint/plugin.ts:32`.
- **Dependencies:** PLN-403.
- **Acceptance:**
  - [ ] The text is deterministic.
  - [ ] Phases are numbered.
- **Test plan:** a line-count test; a default-params test; a counters test.
- **Sources:** `packages/core/src/blueprint/plugin.ts:31` to `:43`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Instructions in Arabic print as they are.

### PLN-407 Uninstall removes the session

- **Parent / sub-features:** PLN-403.
- **What it does:** Uninstalling takes the blueprint and its session out of the library.
- **Rules and edge cases:**
  - 1. 1. The blueprint is removed by id.
  - 2. 2. Its session is removed with it.
  - 3. 3. History is not touched by uninstall.
  - 4. 4. Uninstalling an unknown id changes nothing.
  - 5. 5. The learner confirms first, `proposal`.
  - 6. 6. The plugin registration is removed too, `[unverified]` since the loader code was not opened.
  - 7. 7. Sample blueprints can be installed again.
  - 8. 8. A test uninstalls an installed blueprint with a session and asserts both are gone.
- **Data:** none.
- **API and events:** none.
- **UI:** an uninstall button with a confirm.
- **Repo placement:** `packages/core/src/blueprint/library.ts:43`.
- **Dependencies:** PLN-403.
- **Acceptance:**
  - [ ] The session goes with it.
  - [ ] History stays.
- **Test plan:** a both-gone test; an unknown-id test; a history test.
- **Sources:** `packages/core/src/blueprint/library.ts:43` to `:48`.
- **Baseline:** `[x]` the library step exists, plugin removal `[unverified]`.
- **Arabic and RTL:** The button mirrors.

### PLN-408 Which stored sessions survive a load

- **Parent / sub-features:** PLN-403.
- **What it does:** A stored session is kept only if it still fits its blueprint.
- **Rules and edge cases:**
  - 1. 1. A session needs an installed blueprint with the same id.
  - 2. 2. Its blueprint version must equal the installed version.
  - 3. 3. Its current phase must still exist.
  - 4. 4. Its history must be a list.
  - 5. 5. Any other session is dropped and counted.
  - 6. 6. Duplicate blueprint ids keep the first.
  - 7. 7. The library keeps at most 50 blueprints, and extras are dropped and counted.
  - 8. 8. A test loads a session whose version changed and asserts it is dropped and counted.
- **Data:** none.
- **API and events:** none.
- **UI:** a dropped count line.
- **Repo placement:** `packages/core/src/blueprint/library.ts:83`.
- **Dependencies:** PLN-403.
- **Acceptance:**
  - [ ] Stale sessions are dropped.
  - [ ] Drops are counted.
- **Test plan:** a version test; a missing-phase test; a cap-on-read test.
- **Sources:** `packages/core/src/blueprint/library.ts:70` to `:116`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The line mirrors.
