# 07.26 Design marketplace: item dependencies

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/courses-submissions.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `plugin-loader.ts` and `apps/web/src/lib/plugins.ts`. Corrected 2026-12-02: MKT-2504's two budgets are recorded as unbuilt after a grep of the code for the figure and for any dependency size limit; the number stands and only the mechanism is missing. Everything below is our design unless a Sources line says otherwise.

### MKT-2500 Declaring what an item needs

- **Parent / sub-features:** child of MKT-200, children MKT-2500.1 (kinds), MKT-2500.2 (required), MKT-2500.3 (display)
- **What it does:** Makes every item declare what it depends on before publication, so an install never half works because a block type or another item was missing.
- **Rules and edge cases:**
  - 1. Dependencies come in three kinds: another marketplace item, a built in block type, and a minimum app version.
  - 2. Every dependency is declared at submission; an undeclared dependency found at review blocks publication.
  - 3. A dependency on another item names the item and a minimum version, never a version range.
  - 4. The listing shows the dependency list in plain words with each dependency's own state: available, missing, or not permitted in this workspace.
  - 5. A dependency that is itself not permitted in a workspace makes the item uninstallable there, and the listing says which dependency blocks it.
  - 6. The app version dependency is shown as a plain sentence, not a version comparison the user has to parse.
  - 7. Circular dependencies between items are rejected at review, and the review reports the cycle.
- **Data:** dependency list per item.
- **API and events:** none.
- **UI:** a dependency section on the listing.
- **Repo placement:** item model, listing page.
- **Dependencies:** MKT-200, MKT-1200.
- **Acceptance:**
  - [ ] Three dependency kinds.
  - [ ] Undeclared dependency blocks publication.
  - [ ] Version range rejected.
  - [ ] Cycles rejected with the cycle named.
- **Test plan:** unit (validation and cycle detection), integration (install with a missing dependency).
- **Sources:** our design.
- **Baseline:** `[ ]` `plugin.ts` has no dependency field.
- **Arabic and RTL:** The dependency section is translated; item names keep their own direction.

### MKT-2501 Installing with dependencies

- **Parent / sub-features:** child of MKT-2500, children MKT-2501.1 (resolution), MKT-2501.2 (consent), MKT-2501.3 (limits)
- **What it does:** Installs an item together with what it needs in one confirmed step, listing everything that will be added before anything is added.
- **Rules and edge cases:**
  - 1. The install dialog lists the item and every dependency that is not already installed, with each one's publisher and size.
  - 2. One confirmation covers the whole set; nothing is installed before the user confirms.
  - 3. A dependency that fails review, is on hold, or is not permitted in the workspace stops the whole install with the reason named.
  - 4. Installing an item never silently upgrades a dependency that is already installed at an older version; the dialog says an upgrade is needed and asks.
  - 5. If the user declines a required dependency, nothing is installed, including the item.
  - 6. Dependencies that are optional are marked optional and can be skipped; the item then installs with a stated reduction in function.
  - 7. A failed install partway leaves nothing installed, and the dialog says so plainly.
- **Data:** install plan, dependency resolution result.
- **API and events:** install events per item.
- **UI:** an install dialog with the full list and one confirm.
- **Repo placement:** plugin loader, marketplace install.
- **Dependencies:** MKT-2500, MKT-300.
- **Acceptance:**
  - [ ] Full list before install.
  - [ ] One confirmation.
  - [ ] Blocked dependency stops everything.
  - [ ] No silent dependency upgrade.
- **Test plan:** integration (install with two dependencies, one blocked), failure test (abort mid install).
- **Sources:** our design.
- **Baseline:** `[~]` `plugin-loader.ts` resolves plugins; dependency resolution is not confirmed.
- **Arabic and RTL:** Dialog text translated; sizes and counts use locale digits.

### MKT-2502 When a dependency is removed or changed

- **Parent / sub-features:** child of MKT-2500, children MKT-2502.1 (removal), MKT-2502.2 (breaking), MKT-2502.3 (notice)
- **What it does:** Handles the case where a dependency is withdrawn or changes in a way that breaks its dependents, without leaving installed items quietly broken.
- **Rules and edge cases:**
  - 1. Withdrawing an item that others depend on is refused while dependents are published, and the dependent list is shown to the publisher.
  - 2. A publisher can request withdrawal anyway; the marketplace team then decides, and the decision and reason are recorded on the item.
  - 3. A breaking version of a dependency must be published as a new major version; dependents keep resolving to the old one.
  - 4. An installed item whose dependency becomes unavailable shows a banner in its settings naming the dependency, and keeps working with the last known version until the next app start.
  - 5. After the dependency is gone, the dependent item is disabled rather than removed, and the user is told what to do: remove it or find a replacement.
  - 6. Disabling never deletes the user's settings for the item, so a replacement install keeps them where the setting names match.
  - 7. Every dependent is notified in the app, once, when a dependency is withdrawn.
- **Data:** dependency graph, dependent notifications.
- **API and events:** dependency change events.
- **UI:** a banner in the item's settings.
- **Repo placement:** dependency graph, plugin loader.
- **Dependencies:** MKT-2501, MKT-2000.
- **Acceptance:**
  - [ ] Withdrawal refused with dependents listed.
  - [ ] Breaking change requires a new major.
  - [ ] Disabled, not removed.
  - [ ] Settings preserved.
- **Test plan:** integration (withdraw a depended on item), unit (major version resolution).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency graph.
- **Arabic and RTL:** The banner is translated; item names keep their direction.

### MKT-2503 Showing the dependency tree to a user

- **Parent / sub-features:** child of MKT-2500, children MKT-2503.1 (tree), MKT-2503.2 (reverse), MKT-2503.3 (limits)
- **What it does:** Lets a user see what an installed item pulled in, and what would break if they removed something, before they remove it.
- **Rules and edge cases:**
  - 1. An installed item's settings show its dependencies as a tree, one level deep per item, with installed versions.
  - 2. Removing an item lists the installed items that depend on it, with a count, before the removal is confirmed.
  - 3. A dependency shared by two items is marked shared, and removing one dependent does not remove the shared dependency.
  - 4. The tree is capped at 50 nodes, with a count beyond that.
  - 5. Nothing in the tree is editable; it is a view.
  - 6. A dependency installed by the user directly, not pulled in, is marked as user installed and is never removed automatically.
  - 7. The tree works offline from installed state.
- **Data:** installed dependency graph.
- **API and events:** none.
- **UI:** a dependency tree in item settings and a dependents list on removal.
- **Repo placement:** item settings, plugin loader.
- **Dependencies:** MKT-2501, MKT-2502.
- **Acceptance:**
  - [ ] Tree with versions.
  - [ ] Dependents listed before removal.
  - [ ] Shared dependencies marked.
  - [ ] User installed never auto removed.
- **Test plan:** integration (install a chain and remove the middle), offline test, UI (node cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependency view.
- **Arabic and RTL:** Tree lines mirror; names keep their own direction; versions are ASCII.

### MKT-2504 Dependency budgets

- **Parent / sub-features:** child of MKT-2500, children MKT-2504.1 (depth), MKT-2504.2 (size), MKT-2504.3 (refusal)
- **What it does:** Caps how deep and how heavy a dependency chain can get, so one install cannot pull in twenty items and slow the workspace down.
- **Rules and edge cases:**
  - 1. Maximum dependency depth is 3 items.
  - 2. Maximum total install size for one install operation is 25 MB across the item and its dependencies.
  - 3. A chain exceeding either limit is refused at submission, with the numbers named.
  - 4. The install dialog shows the total size before confirming.
  - 5. A dependency already installed does not count toward the size total, because nothing new is downloaded.
  - 6. The limits are in one configuration file and a change requires review.
  - 7. An item that would exceed the limit by adding a dependency gets a review warning before publication, not after.
- **Data:** dependency depth, size totals, limit configuration.
- **API and events:** none.
- **UI:** total size in the install dialog.
- **Repo placement:** marketplace validation, install.
- **Dependencies:** MKT-2500, MKT-2501.
- **Acceptance:**
  - [ ] Depth capped at 3.
  - [ ] Size capped at 25 MB.
  - [ ] Already installed items excluded from the total.
  - [ ] Limits in one config file.
- **Test plan:** unit (limit enforcement), integration (install size display).
- **Sources:** our design.
- **Baseline:** `[ ]` UNBUILT. Nothing enforces either budget. `packages/core/src/marketplace/install.ts` caps kept versions (`MAX_KEPT_VERSIONS = 3`) and `install-dialog.ts` checks requirements and sample data; no module under `packages/core/src/marketplace` mentions a dependency at all (`git grep -i dependenc` over that directory returns nothing). No constant carries the figure: the only three `25 * 1024 * 1024` constants in the tree are `TOTAL_BYTES_MAX` (`packages/core/src/courses/submissions.ts:10`), `INLINE_MEDIA_MAX_BYTES` (`packages/core/src/platform-media/index.ts:62`) and `DIAGNOSTICS_BUNDLE_MAX_BYTES` (`packages/core/src/platform-recovery/index.ts:100`), and none of them is an install chain. The 25 MB stays as written: the entry is right about the number and wrong about the mechanism, and a documented limit with no enforcement is a promise nothing keeps.
- **Arabic and RTL:** Numbers use locale digits; limit messages are translated.

### MKT-2505 Dependencies and offline installs

- **Parent / sub-features:** child of MKT-2500, children MKT-2505.1 (cached), MKT-2505.2 (missing), MKT-2505.3 (limits)
- **What it does:** Settles whether an item can be installed offline when its dependencies are cached but the item is not, and what the user is told.
- **Rules and edge cases:**
  - 1. An offline install is allowed only when the item and every required dependency are present in the local cache.
  - 2. When any dependency is missing from the cache, the install is refused with the missing dependency named, and the item stays available to install later.
  - 3. A cached dependency older than the item's minimum version blocks the offline install and says which version is needed.
  - 4. Offline installs are marked in the item's settings with the cache date.
  - 5. A partial cache never produces a partially installed item.
  - 6. The offline install dialog shows the same list and size as the online one, so the decision is the same shape.
  - 7. Coming back online does not upgrade a dependency installed offline without asking (MKT-2501 rule 4).
- **Data:** cache contents per item.
- **API and events:** none.
- **UI:** an offline note in the install dialog.
- **Repo placement:** offline cache, install.
- **Dependencies:** MKT-2501, MKT-900.
- **Acceptance:**
  - [ ] Offline install only when fully cached.
  - [ ] Missing dependency named.
  - [ ] Version mismatch blocks with the needed version.
  - [ ] No partial installs.
- **Test plan:** offline tests (fully cached, partly cached, stale dependency).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline install.
- **Arabic and RTL:** The offline note is translated; dates locale formatted.

### MKT-2506 What a dependency declaration does not promise

- **Parent / sub-features:** child of MKT-2500, children MKT-2506.1 (no guarantee), MKT-2506.2 (wording), MKT-2506.3 (review)
- **What it does:** States that a declared dependency is the publisher's statement, not a guarantee that the item works with the dependency in every workspace.
- **Rules and edge cases:**
  - 1. The listing says the dependency list is declared by the publisher and checked against the catalog, not tested in every workspace.
  - 2. No copy claims an item is compatible, verified or works with everything.
  - 3. The dependency check is described as a catalog check, and its result is a state, not a quality mark.
  - 4. A dependency that exists but is broken in a workspace is a support matter (MKT-2101), and the listing does not claim otherwise.
  - 5. The wording is checked against the prohibited claims list used in this folder.
  - 6. The statement appears once in the dependency section, not as a modal.
  - 7. The app never tells a user an install is safe because the dependencies resolved.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the dependency section.
- **Repo placement:** listing page, strings file.
- **Dependencies:** MKT-2500.
- **Acceptance:**
  - [ ] Statement names the publisher as declarant.
  - [ ] No compatibility claim.
  - [ ] Appears once.
  - [ ] Wording tested.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is translated with the same scope; no guarantee is added in translation.
