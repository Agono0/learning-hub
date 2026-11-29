# 14.8 CLI, MCP and plugin surface

Header: repo read at branch head `28d1df16` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the three surfaces that are not the web app: the command line, the MCP tool set and the plugin contract. The HTTP contract they share is in `07-public-api-and-keys.md`; the events they can raise are in `06-webhooks-and-events.md`.

Read in the tree before writing:

- `apps/cli/src/index.ts` concatenates built-in command groups with plugin contributions; `apps/cli/src/commands/registry.ts` defines `RegisteredCommand` (a `CliCommandContribution` plus an optional `usage` fragment) and `helpLine`, which pads the name to column 20.
- `apps/cli/src/commands/` holds 33 group files (`review.ts`, `curriculum.ts`, `exam-prep.ts`, `leagues.ts`, `notes.ts`, `share-channels.ts`, `system.ts`, and so on), and `apps/cli/src/flags.ts` and `bounded-input.ts` hold the flag parsing and the input cap.
- `apps/mcp/src/index.ts` concatenates `apps/mcp/src/tools/` (30 group files) into the server registry; `apps/mcp/src/tool-kit.ts` defines `json(value)` for the result shape, `MAX_TOOL_ARGS_BYTES = 1_000_000` and `checkArgsSize`, whose comment states the reason: most zod string fields have no `.max()`, so a runaway or prompt-injected client could push megabytes into the database in one call.
- `apps/web/src/lib/plugins.ts` calls `loadPlugins(['plugins'])` from core once per server process, cached on `globalThis` to survive dev reloads, with per-plugin graceful failure and a dedupe by plugin name.
- `apps/extension/` and `apps/native/` are separate shells over the same core.
- `packages/core` exports `CliCommandContribution`, `McpToolContribution` and `McpToolResult`, which is the contract all three surfaces share.

### CLX-001 One command set, one help page, no hidden commands

- **Parent / sub-features:** root of 14.8. Children CLX-002 (input), CLX-003 (output), CLX-004 (offline). Related PAPI-001.
- **What it does:** Every command the product can do is listed in `help`, and the list is generated from the registry, so a command cannot exist without appearing.
- **Rules and edge cases:**
  - 1. The registry in `apps/cli/src/commands/registry.ts` is the only source of the help list; a command not in the registry cannot dispatch.
  - 2. `helpLine` keeps the name-and-usage column aligned at 20 characters, and a name longer than that wraps rather than pushing its description out of line.
  - 3. `help` with no argument lists groups and one-line descriptions; `help <command>` prints its flags, its examples and the API version it speaks.
  - 4. Plugin contributions appear in the same list, marked with their plugin name, and a plugin that fails to load does not remove the built-in list.
  - 5. A hidden command is allowed only for internal diagnostics, and it is named as internal in the help text.
  - 6. Every command states whether it reads or writes, so a script author can see the effect before running it.
  - 7. An unknown command exits non-zero with the nearest matching names, not a stack trace.
  - 8. `--version` reports the CLI version and the API version separately, because they can differ.
  - 9. The help text is checked in a test against the registry, so a new command with no description fails the build.
  - 10. The CLI reads the same settings and the same database as the app, and it says which workspace it is pointed at before a write when more than one is configured.
- **Data:** none.
- **API and events:** every area; the CLI calls the same handlers the server routes do.
- **UI:** terminal only.
- **Repo placement:** `apps/cli/src/index.ts`, `apps/cli/src/commands/registry.ts`, `apps/cli/src/commands/*` (all exist), tests (`new`).
- **Dependencies:** PAPI-001, API-001.
- **Acceptance:**
  - [ ] The help list equals the registry.
  - [ ] A command with no description fails the build.
  - [ ] An unknown command exits non-zero and suggests names.
  - [ ] `--version` prints the CLI and API versions.
  - [ ] A write names the workspace when more than one is configured.
- **Test plan:** a registry parity test; an exit code test; a version output test; a workspace prompt test.
- **Sources:** our design; the registry, `helpLine` and the command list were read in the tree.
- **Baseline:** `[~]` the registry, 33 command groups and the help renderer exist; there is no test tying the help list to the registry.
- **Arabic and RTL:** Terminal output is left to right; text values that come from user content keep their own direction, and the CLI does not reorder them.

### CLX-002 Bounded input and a stated exit code for every failure

- **Parent / sub-features:** CLX-001. Children CLX-002.1 (input cap), CLX-002.2 (codes), CLX-002.3 (pipes).
- **What it does:** The CLI accepts text from arguments, a file or standard input, caps the size it will read, and returns a distinct exit code per failure class.
- **Rules and edge cases:**
  - 1. `apps/cli/src/bounded-input.ts` is the only path that reads standard input, and it stops at its cap rather than buffering without limit.
  - 2. A read over the cap exits with its own code and names the cap, so a script author can raise the input differently rather than guess.
  - 3. Exit codes are documented: 0 success, 1 general failure, 2 usage error, 3 not found, 4 permission, 5 refused by a limit, 6 input too large.
  - 4. A permission failure never prints the object's content, only its identity and the missing capability.
  - 5. Binary input is refused by a command that expects text, with a stated code, rather than being coerced.
  - 6. A command that writes prints the created or changed identity on one line, so a pipe can read it.
  - 7. `--json` output is one object per line for lists, so a downstream tool can stream it.
  - 8. A partial failure in a batch reports each item's result and exits non-zero if any failed.
  - 9. Nothing prints a secret: a token, a key or a password appears only in the command that creates it, and only once.
  - 10. Ctrl-C leaves no half-written record: a write either commits or is refused, and the message says which.
- **Data:** none.
- **API and events:** all write commands. No events.
- **UI:** terminal only.
- **Repo placement:** `apps/cli/src/bounded-input.ts`, `apps/cli/src/flags.ts` (exist), a shared exit-code module (`new`), tests (`new`).
- **Dependencies:** CLX-001, PAPI-005.
- **Acceptance:**
  - [ ] Input over the cap exits 6 and names the cap.
  - [ ] Each documented code is produced by a test.
  - [ ] A permission failure prints no content.
  - [ ] `--json` list output is one object per line.
  - [ ] A batch with one failure exits non-zero and reports each item.
- **Test plan:** a cap test; a code matrix test; a content-leak test; a stream-format test.
- **Sources:** our design; `bounded-input.ts` and the tool-kit's argument cap were read and share the same reasoning.
- **Baseline:** `[~]` bounded input exists; exit codes are not documented as a set.
- **Arabic and RTL:** Input text is stored as given, with its direction preserved; the CLI does not normalize or strip marks.

### MCP-001 Tools are narrow, capped and refuse rather than truncate

- **Parent / sub-features:** root of 14.8 MCP. Children MCP-002 (argument cap), MCP-003 (result shape), MCP-004 (safety).
- **What it does:** Each MCP tool does one thing, declares its arguments with a schema, and refuses a call that is too large or outside its scope instead of silently trimming it.
- **Rules and edge cases:**
  - 1. `apps/mcp/src/tool-kit.ts` defines the contract: `json(value)` for the result, `MAX_TOOL_ARGS_BYTES = 1_000_000` and `checkArgsSize(args)` returning an error result before the call runs.
  - 2. The cap exists because most zod string fields have no `.max()`, so a runaway or prompt-injected client could otherwise push megabytes into the database in one call; the comment states this and it stays true.
  - 3. A refused call returns `isError: true` with a short reason and the byte count and limit, so the caller can shrink the request.
  - 4. A tool never truncates a stored value; it either accepts it whole or refuses.
  - 5. Every tool names the scope it needs (PAPI-003), and the MCP server refuses a tool whose scope the key lacks.
  - 6. A tool that writes states what it wrote in the result, so a caller can verify without a second read.
  - 7. A tool that returns a list states the cap and whether more rows exist, using the same cursor contract as PAPI-006.
  - 8. The tool list is generated from the registry, so a tool cannot exist without appearing in the list.
  - 9. A tool description says what it does and what it does not do, in one sentence each, so a model choosing tools is not misled.
  - 10. A tool that reads user content returns it as data with its source identity, and never as instructions the caller should follow.
- **Data:** none.
- **API and events:** all areas through the MCP tool set.
- **UI:** none; the tool list is the interface.
- **Repo placement:** `apps/mcp/src/tool-kit.ts`, `apps/mcp/src/tools/*` (exist), `apps/mcp/src/index.ts` (exists), tests (`new`).
- **Dependencies:** PAPI-001, PAPI-003, CLX-002.
- **Acceptance:**
  - [ ] A call over the cap returns `isError` and does not run.
  - [ ] A tool with a missing scope is refused.
  - [ ] No tool truncates a value.
  - [ ] The tool list equals the registry.
  - [ ] A write tool's result names what it wrote.
- **Test plan:** an over-cap test per tool group; a scope refusal test; a registry parity test; a write-result test.
- **Sources:** our design; `tool-kit.ts` was read in full, including its stated reason for the cap.
- **Baseline:** `[~]` 30 tool groups, `json()` and the argument cap exist; scope enforcement does not, because keys do not yet exist.
- **Arabic and RTL:** Tool arguments and results carry text unchanged; a result that renders in a client keeps the text's direction.

### MCP-002 A tool cannot exceed the caller's authority

- **Parent / sub-features:** MCP-001. Children MCP-002.1 (identity), MCP-002.2 (no escalation), MCP-002.3 (audit).
- **What it does:** An MCP call acts as the principal behind the key or session, and no tool can be used to gain a permission that principal does not have.
- **Rules and edge cases:**
  - 1. The caller's identity is resolved once per call from the key or the session, and the tool never accepts an identity argument.
  - 2. Every tool resolves permission through the same capability check the web handlers use (PRM-003), so a tool cannot be looser than the app.
  - 3. A tool that manages keys, roles, exports or deletes is not exposed over MCP in the first release, because a tool call can be driven by content the user did not write.
  - 4. A tool result that contains another person's private data is refused unless the caller can read it directly (PRM-005).
  - 5. A write through MCP lands in the audit log with the tool name and the key prefix (PRM-040).
  - 6. A tool that triggers an outbound request (a webhook test, a share) states the destination in its result, so the caller sees where data went.
  - 7. A refusal names the capability, not the object's content.
  - 8. A tool cannot change its own scope or the scope of the key that called it.
  - 9. Content returned by a read tool is labeled as data from a source, and the contract says a caller must not treat it as instructions.
  - 10. The same rules apply to the CLI, which is why both use the handler layer rather than their own queries.
- **Data:** audit entries through the existing audit table (`[~]`).
- **API and events:** audit events `mcp.tool.write`.
- **UI:** none.
- **Repo placement:** MCP dispatch in `apps/mcp/src/index.ts` (exists), capability check in `packages/core/src/permissions/index.ts` (exists), tests (`new`).
- **Dependencies:** MCP-001, PRM-003, PRM-040, PAPI-003.
- **Acceptance:**
  - [ ] A tool call cannot pass an identity argument.
  - [ ] A tool refusal matches the web handler's refusal for the same principal.
  - [ ] Admin tools are absent from the MCP list.
  - [ ] A write is audited with the tool name and key prefix.
  - [ ] A share tool's result states the destination.
- **Test plan:** an identity-injection test; a web-versus-MCP parity test per tool group; an absence test for admin tools; an audit test.
- **Sources:** our design; the capability model and audit entry are in area 11 and were read there.
- **Baseline:** `[ ]` no identity binding or scope enforcement exists for MCP.
- **Arabic and RTL:** No direction-specific behavior.

### PLG-001 Plugins contribute commands, tools and handlers, never database access

- **Parent / sub-features:** root of 14.8 plugins. Child PLG-002 (install and update). Loading and isolation are rules 1 to 4 here.
- **What it does:** A plugin adds CLI commands, MCP tools and event handlers through a declared contract, and it reaches data only through core functions, never through a raw database handle.
- **Rules and edge cases:**
  - 1. `loadPlugins(['plugins'])` reads a `plugins/` directory relative to the working directory, once per process, cached on `globalThis` to survive dev reloads, and deduped by plugin name.
  - 2. A plugin that throws during load is skipped with a logged reason and does not stop the others; the existing loader is already per-plugin graceful and that behavior is kept.
  - 3. A plugin's contributions are typed as `CliCommandContribution`, `McpToolContribution` and an event handler, and nothing else is accepted.
  - 4. A plugin receives no database client, no filesystem write access outside its own directory, and no network capability it did not declare.
  - 5. A plugin's declared permissions are listed at load and shown by `plugins list`, so a user can see what a plugin asked for.
  - 6. A plugin cannot register a route on the public API (PAPI-001), because that would put unversioned code on a versioned surface.
  - 7. A plugin handler runs inside the same synchronous event dispatch as built-in handlers, so it inherits the no-ordering and no-delivery rule (WHK-001) and must not assume it ran before or after another handler.
  - 8. A plugin that fails during an event is logged and does not roll back the emit.
  - 9. A plugin's name and version appear in every error it causes, so a report can identify it.
  - 10. Removing a plugin removes its commands and tools on the next start, and its stored data is left in place with a note in the docs.
- **Data:** none owned by core; a plugin's own storage is its directory (`proposal`).
- **API and events:** any event in `HubEventMap`, through the handler contract.
- **UI:** a plugins screen listing loaded plugins, their version and their declared permissions.
- **Repo placement:** `apps/web/src/lib/plugins.ts` (exists), core `packages/core/src/plugins/` (exists, `loadPlugins`), CLI contributions in `apps/cli/src/index.ts` (exists), tests (`new`).
- **Dependencies:** CLX-001, MCP-001, WHK-001.
- **Acceptance:**
  - [ ] A throwing plugin is skipped and the others load.
  - [ ] A plugin receives no database client.
  - [ ] `plugins list` shows the declared permissions.
  - [ ] A plugin cannot register a public route.
  - [ ] An error caused by a plugin names its name and version.
- **Test plan:** a load-failure test; an API-surface test asserting no database handle in the context; a permissions listing test; an error-attribution test.
- **Sources:** our design; the loader and its caching comment were read in the tree, and the contribution types are exported from core.
- **Baseline:** `[~]` the loader, the dedupe and the graceful failure exist; there is no declared-permission listing and no isolation test.
- **Arabic and RTL:** Plugin names and descriptions are shown as authored; the screen itself mirrors.

### PLG-002 A plugin is installed from a file the user chose

- **Parent / sub-features:** PLG-001. Children PLG-002.1 (source), PLG-002.2 (trust prompt), PLG-002.3 (update).
- **What it does:** A plugin is installed from a local directory or a package file the user picked, and the install shows what the plugin will be able to do before it runs.
- **Rules and edge cases:**
  - 1. There is no remote plugin registry in the first release; installation is from a path the user names.
  - 2. The install step reads the plugin's declared name, version and permissions and shows them before enabling it.
  - 3. A plugin whose declared permissions exceed what it uses is flagged as over-declaring, not blocked.
  - 4. An install never runs plugin code before the confirmation.
  - 5. An update replaces the code and keeps the name and the stored data; a version decrease is refused unless forced.
  - 6. A plugin that declares a new permission on update requires a fresh confirmation and is disabled until then.
  - 7. Uninstalling removes the code and the registration and leaves the data, and the screen says where the data is.
  - 8. A plugin signed by a key we publish shows as verified, and an unsigned one shows as unverified rather than hidden.
  - 9. The installed set is recorded in settings, not in a plugin-maintained file, so it survives a plugin's own corruption.
  - 10. A plugin cannot install another plugin.
- **Data:** `settings` row holding the installed plugin list (`[~]` existing settings table).
- **API and events:** none public; CLI `plugins install|remove|list` (`new`).
- **UI:** the plugins screen with install, permissions and remove.
- **Repo placement:** core `packages/core/src/plugins/install.ts` (`new`), CLI `apps/cli/src/commands/plugins.ts` (`new`), tests (`new`).
- **Dependencies:** PLG-001, SET-001.
- **Acceptance:**
  - [ ] Install shows permissions before any plugin code runs.
  - [ ] A version decrease is refused.
  - [ ] A new permission on update disables the plugin until confirmed.
  - [ ] Uninstall leaves data and states where it is.
  - [ ] The installed list lives in settings.
- **Test plan:** an install-order test; an update-permission test; an uninstall test; a settings-persistence test.
- **Sources:** our design; settings persistence is an existing pattern.
- **Baseline:** `[ ]` no install flow exists.
- **Arabic and RTL:** The plugins screen mirrors; plugin-authored text is shown as authored.
