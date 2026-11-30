# Obsidian research - Area 4: Plugins and extensibility

Docs-only research for the Learning Hub feature spec. Sources fetched 2026-11-29 (Africa/Cairo); measured fetch times are listed per source. No source code is reproduced (developer docs were read for behavior only) and no Learning Hub status is claimed.

Provenance tags: [V] source-stated; [D] dated or version-bound; [I] inferred proposal; [U] not stated.
Checkboxes are proposed acceptance tests, not executed results.

## Sources (measured fetch times, 2026-11-29 EET)

- 00:40:34 https://help.obsidian.md/plugins
- 00:40:34 https://help.obsidian.md/community-plugins
- 00:40:34 https://help.obsidian.md/Extending+Obsidian/Plugin+security
- 00:42:26 https://help.obsidian.md/Extending+Obsidian/Community+directory
- 00:40:34 https://help.obsidian.md/obsidian
- 00:41:55 https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin
- 00:41:55 https://docs.obsidian.md/Plugins/Getting+started/Anatomy+of+a+plugin
- 00:41:55 https://docs.obsidian.md/Plugins/User+interface/Views
- 00:41:55 https://docs.obsidian.md/Plugins/User+interface/Commands
- 00:41:55 https://docs.obsidian.md/Plugins/User+interface/Settings
- 00:41:55 https://docs.obsidian.md/Plugins/User+interface/Modals
- 00:41:55 https://docs.obsidian.md/Plugins/Events
- 00:41:55 https://docs.obsidian.md/Plugins/Vault
- 00:41:55 https://docs.obsidian.md/Reference/Manifest
- 00:41:55 https://docs.obsidian.md/Plugins/Releasing/Plugin+guidelines
- 00:41:55 https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin

Fetch times are each call's measured start time from the fetch tool's timing output; pages requested in one batch were retrieved within that same call.

Inaccessible at fetch time: https://docs.obsidian.md/Plugins/Releasing/Submission+requirements+for+plugins (empty content), https://docs.obsidian.md/Developer+policies (not found, and an encoded variant returned empty), https://help.obsidian.md/Community+directory (not found at that path; the page exists at the Extending+Obsidian path listed above). Consequence: submission requirements and the developer policies text are summarized only where other pages quote them.

---

## 1. Plugin model

### 1.1 Two tiers of plugin

- **Behavior/UX** [V]: Core plugins are built and supported by the Obsidian team and ship with the app; some are disabled by default and are enabled under Settings, Core plugins. Community plugins are built by third parties and installed separately.
- **Testable detail** [V]: The team also maintains some plugins distributed through the community store rather than bundled: Importer and Maps. So "core" and "team-maintained" are not the same set.
- **Data model hint (proposal)** [I]: one plugin record with `origin` (bundled | community), `maintainer`, `enabled`, `builtin`, and `canDisable` flags rather than two unrelated feature systems.
- **Proposed tests (not run)**:
  - [ ] A bundled plugin can be disabled and its UI disappears without a restart.
  - [ ] A team-maintained community plugin shows in the community list, not in the core list.
  - [ ] The app distinguishes "disabled" from "not installed" for both tiers.

### 1.2 Core plugin catalog (source-verified inventory)

- **Behavior/UX** [V]: The documented set is 28 core plugins, each with a one-line purpose, plus the 2 team-maintained community plugins noted above. Listing them as capability units:

| Plugin              | Purpose as documented                                           |
| ------------------- | --------------------------------------------------------------- |
| Audio recorder      | Record and save audio recordings directly in a note             |
| Backlinks           | See all links and unlinked mentions of a note                   |
| Bases               | Custom views to edit, sort and filter files by their properties |
| Bookmarks           | Save links to notes, headings, searches and more                |
| Command palette     | Access commands from the keyboard                               |
| Daily notes         | Create and open notes based on the current date                 |
| File explorer       | Browse files and folders in the vault                           |
| File recovery       | Recover work from regular snapshots                             |
| Footnotes view      | Show a list of footnotes from the current note                  |
| Graph view          | Visualize relationships between notes                           |
| Note composer       | Merge two notes or split one into two                           |
| Outgoing links      | Show all links for the active note                              |
| Outline             | Table of contents for the active note                           |
| Page preview        | Preview note contents by hovering a link                        |
| Properties view     | List all properties in the vault and for the active note        |
| Publish             | Host notes as a website, wiki or documentation                  |
| Quick switcher      | Search, create and open notes from the keyboard                 |
| Random note         | Open a random note                                              |
| Search              | Find files in the vault                                         |
| Slash commands      | Run commands inside the editor with `/`                         |
| Slides              | Create a presentation from notes                                |
| Sync                | Sync notes across devices                                       |
| Tags view           | List all tags in the vault                                      |
| Templates           | Insert pre-defined content                                      |
| Unique note creator | Create a note with a time-coded title                           |
| Web viewer          | Open external links inside Obsidian                             |
| Word count          | Show word and character counts                                  |
| Workspaces          | Save layouts and switch between them                            |

- **Testable detail** [V]: Several of these are cross-cutting infrastructure rather than features a user opens (File explorer, Command palette, Search), while others are content tools (Slides, Canvas, Audio recorder). A feature inventory that treats them uniformly will mis-size the work.
- **Data model hint (proposal)** [I]: tag each capability by role - surface (explorer, palette), content type (slides, canvas), index (search, tags, properties), and integration (publish, sync) - so the spec can decide which are table stakes.
- **Proposed tests (not run)**:
  - [ ] Every listed plugin can be located from settings search by its documented name.
  - [ ] Disabling a surface plugin (file explorer) leaves the vault readable through another surface.
  - [ ] The catalog in-app matches the documented list for the installed version.

### 1.3 Plugin as the unit of optional capability

- **Behavior/UX** [V]: Obsidian's stated stance is that it ships "a foundation and numerous functional building blocks" instead of one opinionated product, and that plugins add isolated capabilities without cluttering the interface for users who do not need them.
- **Testable detail** [V]: The same page names CSS snippets, themes and community plugins as further customization layers, so the extension model is layered: capability, appearance, then full third-party code.
- **Data model hint (proposal)** [I]: capability boundaries should be visible in the UI (a plugin name attached to each surface it adds) so users can attribute and remove behavior.
- **Proposed tests (not run)**:
  - [ ] Every UI surface contributed by a plugin can be traced to that plugin in settings.
  - [ ] Disabling the plugin removes all of its surfaces in one action.
  - [ ] A first-run experience with zero extra plugins is usable without any dead ends.

### 1.4 Lifecycle: load and unload

- **Behavior/UX** [V]: A plugin has `onload()` when the user starts using it and `onunload()` when it is disabled. Resources configured at load must be released at unload to avoid affecting performance after disable.
- **Testable detail** [V]: The documented failure mode is leftover work after disable (listeners, intervals, views), which is why the API offers registration helpers that clean up automatically.
- **Data model hint (proposal)** [I]: a per-plugin resource registry (listeners, intervals, views, DOM nodes) owned by the host, disposed on disable, is what makes "disable" actually reversible.
- **Proposed tests (not run)**:
  - [ ] After disabling a plugin, no listener it registered still fires.
  - [ ] After disabling a plugin that added a sidebar view, the view closes and the layout is intact.
  - [ ] Enabling, disabling and re-enabling a plugin repeatedly does not duplicate its commands.

### 1.5 Manifest: the plugin's identity card

- **Behavior/UX** [V]: Every plugin has a `manifest.json`. Required for plugins and themes: `author`, `minAppVersion`, `name`, `version` (semantic `x.y.z`). Optional: `authorUrl`, `fundingUrl` (single URL or a map of label to URL). Plugin-only required: `description`, `id`, `isDesktopOnly`.
- **Testable detail** [V]: `id` uses lowercase letters and hyphens only, cannot end with `plugin`, and cannot contain `obsidian`. `isDesktopOnly` marks plugins that need Node or Electron APIs. For local development the folder name must match `id`, otherwise some callbacks (for example external settings change) do not fire.
- **Testable detail** [V]: Display names are constrained: no core plugin or feature names, no "Obsidian" variants, no "Plugin" in a plugin name, unique across the directory, Basic Latin only with limited punctuation.
- **Data model hint (proposal)** [I]: treat the manifest as the single source of truth for identity, compatibility and display, and validate it at install time rather than at first load.
- **Proposed tests (not run)**:
  - [ ] Installing a plugin whose folder name differs from its `id` is flagged, and the documented callbacks are known to be affected.
  - [ ] A manifest missing a required field is refused with the field named.
  - [ ] A name colliding with a core plugin name is refused at submission.
  - [ ] `isDesktopOnly` hides or disables the plugin on mobile with an explanation.

### 1.6 Local install layout

- **Behavior/UX** [V]: Plugins live in a `plugins` directory inside the vault's `.obsidian` configuration folder, one folder per plugin, containing a compiled `main.js`, the `manifest.json`, and optionally `styles.css`.
- **Testable detail** [V]: Development requires a separate vault because "one mistake can lead to unintended changes to your vault"; plugin reload happens by disabling and enabling, by a reload command, or through a third-party hot-reload plugin.
- **Data model hint (proposal)** [I]: keep plugin code outside the note namespace and never index it as content, but do show it in a settings-level "installed plugins" list with version and origin.
- **Proposed tests (not run)**:
  - [ ] A manually copied plugin folder appears in the installed list after a reload.
  - [ ] Deleting a plugin folder removes it from the list without leaving a broken entry.
  - [ ] Plugin files never appear in search results or the graph.

---

## 2. Community plugin marketplace

### 2.1 The restricted-mode gate

- **Behavior/UX** [V]: Obsidian runs in Restricted Mode by default to prevent third-party code execution. Installing community plugins requires turning community plugins on. Turning Restricted Mode back on keeps installed plugins in the vault but Obsidian ignores them.
- **Testable detail** [V]: The gate is a single global switch, not per-plugin, and it does not delete anything, which makes it reversible.
- **Data model hint (proposal)** [I]: model restricted mode as a vault-level execution policy checked at load time, not as an install-time flag, so re-enabling restores the previous set exactly.
- **Proposed tests (not run)**:
  - [ ] A fresh vault cannot install a community plugin until the switch is turned on.
  - [ ] Turning restricted mode on stops all community plugin code from running while keeping settings intact.
  - [ ] Turning it off again restores exactly the previously enabled set.

### 2.2 Browsing and filtering

- **Behavior/UX** [V]: Settings, Community plugins, Browse lists available plugins with a text filter over name, author and description. The same catalog is browsable on the web at community.obsidian.md.
- **Testable detail** [V]: The in-app list and the web directory are the same catalog; each entry has a public listing page.
- **Data model hint (proposal)** [I]: one catalog service with search over (name, author, description) and stable entry ids, consumed by both the in-app browser and the web page.
- **Proposed tests (not run)**:
  - [ ] Searching an author name returns that author's plugins.
  - [ ] A plugin visible on the web listing is installable in-app at the same version.
  - [ ] Empty search returns the full list in a stable order.

### 2.3 Install, enable, update, uninstall

- **Behavior/UX** [V]: Install then enable are two steps; enabling can be done immediately after install or later from the installed list. Updates are deliberately manual: "for security purposes, community plugins don't update automatically"; the user checks for updates, then updates all or one at a time.
- **Testable detail** [V]: Uninstall is a separate confirmed action (trash icon, then Uninstall). Enable/disable is a toggle that keeps the plugin installed.
- **Data model hint (proposal)** [I]: separate states `available`, `installed`, `enabled`, and `update-available` so the UI never conflates "installed but off" with "not installed".
- **Proposed tests (not run)**:
  - [ ] Installing does not enable, and the UI says so.
  - [ ] No plugin updates without an explicit user action, including after app restart.
  - [ ] Uninstalling asks for confirmation and removes the plugin's files.
  - [ ] Disabling keeps settings and data for the next enable.

### 2.4 Installed-plugin management row

- **Behavior/UX** [V]: Each installed plugin row offers: settings (if it has options), hotkeys for its commands, funding link, uninstall, and an enable/disable toggle. Above the list: refresh to reload all plugins, a folder icon to open the plugins folder in the configuration folder, and a search field.
- **Testable detail** [V]: The settings and hotkeys icons appear per plugin, so command and settings contributions are discoverable from the plugin's own row rather than only from global settings.
- **Data model hint (proposal)** [I]: a plugin record should expose counts of contributed settings pages and commands so the row can show or hide those actions accurately.
- **Proposed tests (not run)**:
  - [ ] A plugin with no settings shows no settings action rather than an empty page.
  - [ ] The hotkeys action opens the hotkey editor filtered to that plugin's commands.
  - [ ] Refresh reloads plugin code without restarting the app.
  - [ ] The folder action opens the real plugins directory on each platform.

### 2.5 Listing page anatomy

- **Behavior/UX** [V]: A listing has a header (icon, name, "Official" badge if made by the original creators, author, total downloads, "Add to Obsidian"), an Overview tab (screenshots, long description, README excerpt, related entries in the same category), a Scorecard tab, an Updates tab (release history with version and date, link to GitHub releases), and a sidebar (health and review summaries, description, current version, created and last-updated dates, update and download counts, compatible Obsidian version, supported platforms, license, Payments section, Support link, author or organization).
- **Testable detail** [V]: "Add to Obsidian" opens the entry in the app to install it, so the web directory is a real install entry point, not just a catalog.
- **Data model hint (proposal)** [I]: an entry needs both catalog metadata (category, license, platforms, pricing) and live repository signals (releases, commits, issues) with their own timestamps.
- **Proposed tests (not run)**:
  - [ ] Every listing shows version, compatible app version, platforms and license.
  - [ ] "Add to Obsidian" deep-links to that exact entry and does not install silently.
  - [ ] Archived entries are not installable and say so.

### 2.6 Scorecard: health and review

- **Behavior/UX** [V]: The Scorecard shows an overall health rating (for example "Excellent") broken into hygiene (README, license, contributing guide, description present), maintenance (recent commits and releases), responsiveness (issues closed, active contributors recently) and adoption (installs, stars). The review section shows the latest automated scan result (for example "Passed") grouped into passed checks, disclosures and other notes.
- **Testable detail** [V]: Passed checks named on the page include no known vulnerable dependencies, no obfuscated code, verified GitHub artifact attestations, and which Obsidian APIs the entry uses (for example "Vault Read", "Vault Write"). Disclosures include clipboard access and requests to external domains. Other notes include using browser storage instead of the plugin data APIs.
- **Testable detail** [V]: The page frames a lower score as "not necessarily unsafe" and gives a traffic-light reading: few or no disclosures is low risk, a handful is worth checking (clipboard, network), several is worth a careful review before installing.
- **Data model hint (proposal)** [I]: a capability declaration per plugin (files read, files write, network hosts, clipboard) is the piece that makes a disclosure list meaningful; scanning can infer it, but a declared list is what a store can show before install.
- **Proposed tests (not run)**:
  - [ ] A plugin that reads the clipboard shows that as a disclosure before install.
  - [ ] The API-usage list distinguishes read from write access.
  - [ ] The scorecard shows the scan date, so a stale pass is visible.
  - [ ] Disclosures are visible without expanding a details panel.

### 2.7 Pricing labels and archiving

- **Behavior/UX** [V]: Listings are labeled Free (no payments), Optional payment (relies on a paid third-party service or locks some features but stays usable free), or Paid (only accessible with payment). Archiving removes an entry from the directory and prevents new installations.
- **Testable detail** [V]: The distinction between "optional payment" and "paid" is about whether the plugin remains usable without paying, not about whether money changes hands.
- **Data model hint (proposal)** [I]: pricing should be a structured field with a human-readable explanation, not a free-text blurb, or the three labels will drift.
- **Proposed tests (not run)**:
  - [ ] An "optional payment" entry states what is locked and what still works.
  - [ ] An archived entry cannot be installed from the app or the web listing.
  - [ ] Existing installs of an archived plugin keep working.

---

## 3. Safety model

### 3.1 No permission scoping

- **Behavior/UX** [V]: Obsidian states it "cannot reliably restrict plugins to specific permissions or access levels", so plugins inherit the app's access. Documented examples: plugins can access files on the computer, connect to the internet, and install additional programs.
- **Testable detail** [V]: The only global control is Restricted Mode; the recommended mitigation for sensitive data is an independent security audit of the plugin before use.
- **Data model hint (proposal)** [I]: a Learning Hub plugin model that wants real isolation must run third-party code in a separate process or sandbox with an explicit capability grant, because a same-process model cannot honestly promise scoping.
- **Proposed tests (not run)**:
  - [ ] Any plugin capability claim in the product is matched by an enforcement mechanism, or the claim is removed.
  - [ ] The install flow states plainly that a plugin can read and change files.
  - [ ] A vault-level "no third-party code" state is one switch and is honored everywhere.

### 3.2 Review pipeline

- **Behavior/UX** [V]: All community plugins must follow the developer policies; Obsidian automatically scans every plugin version for security vulnerabilities, code quality issues and malware; each listing shows the result as a safety scorecard; manual review continues for popular, featured and flagged plugins.
- **Testable detail** [V]: Reporting paths: the plugin's own security.md or readme.md, Obsidian support for critical flaws, and flagging from the directory page or to moderators.
- **Data model hint (proposal)** [I]: a version-scoped scan record (plugin id, version, checks, result, date) is the minimum needed to show "this version passed", since a pass for an older version says nothing about a newer one.
- **Proposed tests (not run)**:
  - [ ] A new release without a scan result is shown as unreviewed rather than as passed.
  - [ ] Flagging an entry is possible from the listing page in one action.
  - [ ] A plugin flagged by users is routed to manual review.

### 3.3 Review outcomes the user sees

- **Behavior/UX** [V]: The user-facing outcome is a rating plus three buckets (passed checks, disclosures, notes) and a traffic-light interpretation, not a binary safe/unsafe verdict.
- **Testable detail** [V]: Disclosures are explicitly "not necessarily issues", which is a deliberate choice to inform without blocking.
- **Data model hint (proposal)** [I]: keep the buckets separate in the data model; collapsing them into a single score destroys the information the user needs to decide.
- **Proposed tests (not run)**:
  - [ ] Each disclosure names the concrete capability, not a category.
  - [ ] A plugin with zero disclosures is distinguishable from one that was never scanned.
  - [ ] The user can reach the plugin's repository from the listing.

---

## 4. What a plugin can add (user-facing surface)

### 4.1 Commands

- **Behavior/UX** [V]: A plugin registers commands that appear in the command palette and can be bound to hotkeys. Conditional commands appear only when they can run; editor commands appear only when an editor is active.
- **Testable detail** [V]: Conditional commands are checked twice - once to decide whether to show or enable, once to run - so state can change in between and the command must re-validate. Default hotkeys are discouraged because they collide with other plugins and with the user's own bindings.
- **Data model hint (proposal)** [I]: every command needs an availability predicate separate from its action, and the palette should reflect availability live rather than at open time.
- **Proposed tests (not run)**:
  - [ ] A command whose precondition is false does not appear in the palette (or appears disabled, consistently).
  - [ ] A plugin command bound to a hotkey stops firing when the plugin is disabled.
  - [ ] Two plugins declaring the same default hotkey produce a visible conflict, not silent shadowing.
  - [ ] An editor command is absent when no editor is open and present immediately after one opens.

### 4.2 Views and workspace integration

- **Behavior/UX** [V]: Plugins add custom views identified by a type string, with a display name and their own content; views open in workspace leaves, including sidebar leaves, and can be revealed if their sidebar is collapsed.
- **Testable detail** [V]: The documented contract is that the host may call a view's factory more than once, so plugins must not hold references to view instances; access goes through a query for leaves of that type. Duplicate views of the same type are resolved by reusing an existing leaf.
- **Data model hint (proposal)** [I]: workspace layout should persist view type plus per-view state, and reopening a layout with an unavailable plugin should leave a placeholder rather than drop the pane.
- **Proposed tests (not run)**:
  - [ ] A saved layout restores a plugin view after restart.
  - [ ] With the plugin disabled, the layout opens without the pane and without an error dialog.
  - [ ] Activating an already-open plugin view reveals it instead of opening a second copy.
  - [ ] Two panes of the same view type keep independent state.

### 4.3 Settings tabs

- **Behavior/UX** [V]: Plugins add a settings tab; the documented data helpers store and retrieve plugin data from disk, with defaults merged under saved values. Newer guidance describes declaring settings definitions rather than building controls imperatively, and there is a hook for external settings changes.
- **Testable detail** [V]: Settings text follows house style: sentence case, no word "settings" in section headings, and no top-level heading when there is only one section.
- **Data model hint (proposal)** [I]: per-plugin settings should be a versioned object with defaults, validation and migration, and changes made outside the app (file sync, another device) must trigger a reload rather than being overwritten on next save.
- **Proposed tests (not run)**:
  - [ ] A plugin with no saved settings starts from documented defaults.
  - [ ] Editing the settings file outside the app updates the open settings UI (or warns).
  - [ ] Settings written by a newer version are not silently truncated by an older one.
  - [ ] Uninstalling asks whether to keep or delete plugin data.

### 4.4 Ribbon, status bar and notices

- **Behavior/UX** [V]: Plugins add ribbon icons, status-bar items and transient notices. The documented examples are a ribbon icon that greets the user and a status-bar item updated on a timer.
- **Testable detail** [V]: Status-bar updates use registered intervals so they stop when the plugin unloads; unregistered timers are the documented performance hazard.
- **Data model hint (proposal)** [I]: each contributed surface should carry the plugin id so the host can remove them all at once and so the user can see what added what.
- **Proposed tests (not run)**:
  - [ ] Removing a plugin removes its ribbon icon, status item and any open notice.
  - [ ] A status item that stops updating is identifiable as stale rather than frozen silently.
  - [ ] Notices never block input.

### 4.5 File and vault access

- **Behavior/UX** [V]: Plugins read and write vault files through a vault API: list Markdown files or all files, read (cached or fresh), modify, process atomically, delete or trash, and check whether a path is a file or a folder. Files in hidden folders are only reachable through a lower-level adapter API.
- **Testable detail** [V]: The documented rule is to prefer the atomic process operation over read-then-write to avoid clobbering concurrent edits, prefer the vault API over the adapter for caching and serialized operations, and avoid scanning all files to find one by path.
- **Data model hint (proposal)** [I]: if third-party code can write notes, the host needs a per-write audit trail (plugin id, path, timestamp) to answer "what changed this note", which is also what a conflict UI needs.
- **Proposed tests (not run)**:
  - [ ] A plugin write to a file open in the editor updates the editor without losing cursor position.
  - [ ] Two plugins writing the same file do not corrupt it (one wins, one is reported).
  - [ ] Deleting through the plugin API honors the user's trash setting.
  - [ ] Hidden configuration files are not readable by ordinary plugin file access.

### 4.6 Events

- **Behavior/UX** [V]: The app exposes events such as file creation; plugins subscribe and must detach on unload. Registered handlers are cleaned up by the host.
- **Testable detail** [V]: The documented example subscribes to a vault "create" event, which is the natural hook for automations that react to new notes.
- **Data model hint (proposal)** [I]: events should carry stable ids and enough payload (path, type, timestamp) that subscribers do not need to re-read the vault, and should be replayable for missed windows.
- **Proposed tests (not run)**:
  - [ ] A subscriber receives exactly one event per file creation.
  - [ ] Events stop after the plugin is disabled, with no queued backlog delivered later.
  - [ ] An event handler that throws does not break other subscribers.

### 4.7 Editor extensions and styling

- **Behavior/UX** [V]: Plugins can register editor extensions and must reconfigure them through the workspace rather than replacing arrays in place; styling must use CSS classes and the app's CSS variables instead of hardcoded colors, and themes and snippets are separate extension points.
- **Testable detail** [V]: The guideline against `innerHTML`-style DOM construction is a security rule, not a style preference: user input rendered that way can execute code.
- **Data model hint (proposal)** [I]: if editor behavior is extensible, the spec must decide whether extensions compose (multiple plugins modifying one transaction) or are exclusive per editor mode.
- **Proposed tests (not run)**:
  - [ ] A plugin's editor extension updates live after its settings change.
  - [ ] A light and a dark theme both render plugin UI with correct contrast.
  - [ ] A snippet can override plugin styling without editing the plugin.

---

## 5. Publishing path (what the ecosystem requires)

### 5.1 Repository prerequisites

- **Behavior/UX** [V]: A submitted plugin needs a GitHub repository with `README.md` (excerpt shown on the listing, relative links and images rewritten), a `LICENSE`, and a `manifest.json`; it must follow the developer policies and submission requirements.
- **Testable detail** [V]: The directory reads the `manifest.json` at the HEAD of the default branch, so an uncommitted or inaccurate manifest blocks review.
- **Data model hint (proposal)** [I]: treat the repository as the release source and the directory as an index over it, with the manifest hash recorded per submission.
- **Proposed tests (not run)**:
  - [ ] A submission with no license is rejected with a clear reason.
  - [ ] README relative images render on the listing page.
  - [ ] A manifest changed after submission is picked up at the next review, not silently.

### 5.2 Releases and install source

- **Behavior/UX** [V]: A release must carry `main.js`, `manifest.json` and optionally `styles.css`; the release tag must equal the manifest version. Users download those assets from the GitHub release whose tag matches the manifest version.
- **Testable detail** [V]: Only the initial version is submitted; later releases are pulled from GitHub directly by the app, which is why the release assets, not the directory, are the install artifact.
- **Data model hint (proposal)** [I]: pin the exact artifact (version, tag, asset hashes) that was reviewed, and refuse to install a tag whose assets changed after review.
- **Proposed tests (not run)**:
  - [ ] A release whose tag does not match the manifest version is refused.
  - [ ] Installing pulls exactly the assets for the manifest version.
  - [ ] A missing optional stylesheet does not break the install.
  - [ ] A changed asset hash after review is surfaced before install.

### 5.3 Review feedback loop

- **Behavior/UX** [V]: After submission the plugin is reviewed automatically and the directory shows guidance for corrections; the entry can be edited and republished at any time but is not installable from the app until automated-review errors are resolved.
- **Testable detail** [V]: Fixing feedback means updating the repository and publishing a new release with an incremented version, so review is versioned, not a one-time gate.
- **Data model hint (proposal)** [I]: review status per version with reasons, visible to the author and summarized to users, is what makes "not yet installable" understandable.
- **Proposed tests (not run)**:
  - [ ] An entry with unresolved errors is visible on the web but not installable in-app.
  - [ ] Each reported error names the file or check that failed.
  - [ ] A fixed version clears the error without re-reviewing earlier versions.

### 5.4 Conduct rules that shape the ecosystem

- **Behavior/UX** [V]: Guidelines that affect behavior a user can feel: no unnecessary console logging, clean up resources on unload, no default hotkeys, no hardcoded styling, use the vault API over the adapter, use atomic frontmatter updates, normalize user-supplied paths, and do not detach panes on unload.
- **Testable detail** [V]: "Do not detach leaves in onunload" exists so that updating a plugin reinitializes open panes in their original position, which is a user-visible upgrade behavior.
- **Data model hint (proposal)** [I]: these rules map to testable host checks (lint rules plus runtime assertions), which is cheaper than relying on review alone.
- **Proposed tests (not run)**:
  - [ ] Updating a plugin keeps open panes where the user put them.
  - [ ] A plugin that logs on every keystroke is flagged by the scan.
  - [ ] Path input with mixed separators resolves correctly on all platforms.

---

## 6. Data-model sketch (proposal, inferred)

```
plugin { id, name, origin(bundled|community), maintainer, version, min_app_version,
         is_desktop_only, description, author, funding[], license, pricing(free|optional|paid),
         enabled, installed, archived }
plugin_release { plugin_id, version, tag, assets[{name, sha256}], released_at, scan{result, checks[], date} }
plugin_capability { plugin_id, kind(read|write|network|clipboard|process), detail }
plugin_settings { plugin_id, schema_version, values }
plugin_surface { plugin_id, kind(command|view|setting_tab|ribbon|status|event), id, label }
```

- [U] The docs do not state where plugin data files live, how settings are versioned, or whether capability lists are declared by authors or inferred only by scanning.

## 7. Unknowns and open questions

- [U] Whether the automated scan's checks are published in full, and how long a scan result stays valid for an unchanged version.
- [U] Whether users can pin or block a plugin version, and whether downgrades are supported.
- [U] Whether plugin data survives uninstall by default (the docs describe uninstall only as removing the plugin).
- [U] Whether community plugin installs are counted or rate-limited per vault.
- [U] How plugin-provided commands interact with the app's own command ids (collision handling is not documented on these pages).
- [U] Whether `minAppVersion` blocks install, disables the plugin, or only warns.
- [U] Submission requirements and the developer policies text could not be fetched; both are summarized here only through other pages.

## Overlap and correction notes for assembly

- Links chunk owns link syntax; this chunk only notes that link behavior is delivered through core plugins (Backlinks, Outgoing links, Page preview) that can be disabled.
- Canvas chunk owns canvas behavior; Canvas is listed here only as one core plugin among 28.
- Sync chunk owns Obsidian Sync; this chunk lists Sync only as a core plugin that exists and is separately purchased.
- Search chunk, if one exists, owns search syntax; Search is listed here only as a core plugin.
- Do not duplicate the AppFlowy inventory's extension points; every entry above is Obsidian-specific (manifest rules, restricted mode, scorecard, listing anatomy).
