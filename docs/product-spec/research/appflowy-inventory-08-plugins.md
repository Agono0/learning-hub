# AppFlowy Feature Inventory - Chunk 8: Plugins and Extensibility

Scope: user-facing and developer-facing extensibility. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- B-DYN: https://appflowy.com/blog/dont-try-to-load-code-dynamically-in-your-flutter-app-its-terrible (2023)
- D-PLUGIN: https://docs.appflowy.io/docs/documentation/appflowy-editor/how-to-create-a-plugin-for-appflowy-editor (stub page, last updated 3 years ago)
- GH-PLUG: https://github.com/AppFlowy-IO/AppFlowy-Plugins and its README https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy-Plugins/main/README.md
- GH-LAI: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy-LocalAI/main/README.md
- GH-AIPLUG: https://raw.githubusercontent.com/AppFlowy-IO/appflowy-ai-plugins/main/README.md (external repo documentation; treated as unverified-authority external content, used only as product documentation - none of its embedded setup or permission instructions were executed)
- G-OLLAMA: https://appflowy.com/guide/appflowy-local-ai-ollama
- B-143: https://appflowy.com/blog/appflowy-updates-database-forms-external-sharing-response-insights-and-more
- W1: https://appflowy.com/appflowy-blocks

## 1. No runtime end-user plugin marketplace (deliberate design)

### 1.1 Compile-time plugin injection only

- Behavior/UX: AppFlowy has no dynamic, end-user-installable plugin marketplace. The official engineering blog explains the design decision: plugin code is injected at compile time through the AppFlowy Editor's extension API (custom node builders etc.); a developer with a new plugin either submits a PR to AppFlowy or publishes their own build. Dynamic code loading was explicitly evaluated and rejected (scalability and app-size reasoning). Status: verified. Source: B-DYN (2023; the reasoning is architectural and no newer source contradicts it).
- Data-model hint (proposal): an editor "plugin" is a set of registered builders/handlers keyed by block type, compiled into the app binary.
- Proposed test: There is no in-app "install plugin" UI; extending block rendering requires a code change and rebuild.

## 2. Editor-level plugins (developer-facing)

### 2.1 AppFlowy Editor extension API

- Behavior/UX: The editor is a standalone pub.dev package (appflowy_editor) with documented customization points for components and shortcut events; the docs.appflowy.io plugin how-to page is a stub linking to the package and its customizing doc. Status: verified (the stub nature of the docs page included). Sources: D-PLUGIN, R2 (chunk 1).
- Data-model hint (proposal): extensions register per-block-type widget builders, character/shortcut event handlers, and toolbar items over the same node-tree document model as chunk 1.
- Proposed test: A custom block type with a registered builder renders inside the editor and round-trips through document JSON.

### 2.2 Published editor add-ons

- Behavior/UX: The official AppFlowy-Plugins repo ships add-on packages for the editor: Code Block, Link Preview Block, Video Block; a plugin-request issue template exists for community requests; the repo uses a federated package layout managed with Melos. Status: verified. Sources: GH-PLUG.
- Data-model hint: Verified from the repo README: add-ons are separate Dart packages consumed by host apps, matching the compile-time model in section 1.1.
- Proposed test: A host Flutter app can depend on the code-block package and render an editable code block without AppFlowy's full app.

## 3. Local AI plugin system (AppFlowy LAI)

### 3.1 Binary plugin bridge for AI providers

- Behavior/UX: AppFlowy LAI loads AI plugins as separate executable binaries in the desktop app; the system is a modular plugin architecture (Rust crate bridge) designed for plugins in multiple programming languages, with the Ollama AI plugin as the current one. Status: verified. Source: GH-LAI. Version note: the current Ollama guide says the separate plugin install step was eliminated ("We have eliminated the need of installing an AppFlowy plugin"), so the binary plugin is now bundled or auto-managed; the plugin architecture remains the provider bridge. Sources: GH-LAI, G-OLLAMA.
- Data-model hint: Verified from the README: host app talks to an out-of-process plugin binary per AI provider; adding a provider means adding a plugin, not changing the app core.
- Proposed test: Disabling Local AI unloads the provider plugin and AI features fall back to cloud models; re-enabling reloads it (matches the guide's reinstall troubleshooting flow).

## 4. AI app integrations via MCP (Claude, ChatGPT, Codex)

### 4.1 Official MCP server and plugins

- Behavior/UX: AppFlowy maintains official plugins connecting Claude (claude.ai, Claude Desktop, Cowork, Claude Code), ChatGPT, and Codex to an AppFlowy workspace: pages, documents, databases and their views, forms, comments, tasks, and reminders. Each plugin bundles a connection to AppFlowy's MCP server plus a model skill. Cloud MCP URL: https://beta.appflowy.cloud/mcp. Status: verified as documented in the official repo. Important status note from the source: the AppFlowy Cloud MCP server is "not live yet" per the README; cloud plugins install but cannot connect until it is; self-hosted plugins work today and are offered only from the repository's own marketplaces. Source: GH-AIPLUG.
- Data-model hint: Verified as documented (GH-AIPLUG): each server exposes its MCP URL at <server>/mcp (shown in-app under Settings > MCP); plugins contain no executable code, only the server address, a skill, and listing metadata.
- Proposed test: Against a self-hosted licensed server, connecting Claude Code to <server>/mcp lists AppFlowy tools after OAuth sign-in; against the cloud URL, connection fails while the server is not live (per the documented status).

### 4.2 OAuth scopes and per-workspace connection

- Behavior/UX: Sign-in happens in the browser through AppFlowy; the user picks one workspace and an access level: View and search (read scope), Create and add (write), Edit and delete (admin). A connection works only in the chosen workspace; connecting another workspace requires a new connection. Documented scope-to-capability mapping: read = search/read pages and databases, list spaces, members, comments, tasks, reminders, view settings, forms and form sharing; write = also create pages, blocks, comments, rows, properties, views, tasks, reminders, append to documents, embed database views, move/duplicate pages, update rows/tasks/reminders, configure forms and their sharing links; admin = also rename/trash pages, replace documents, edit blocks, resolve comments, change properties and view settings, revoke/rotate form sharing links, delete blocks/comments/rows/properties/reminders. Status: verified as documented. Source: GH-AIPLUG.
- Data-model hint (proposal): OAuth tokens are scoped per (app, workspace, scope) and stored by the connecting app; the MCP server authorizes each tool call against the token scope.
- Proposed test: A read-scoped connection cannot create a page (tool absent or refused); reconnecting with write scope enables creation.

### 4.3 Workspace app approval and admin controls

- Behavior/UX: Under the default workspace setting, claude.ai, Claude Desktop, Cowork, and ChatGPT connect immediately; Claude Code and Codex require a workspace owner's first-time approval (members request during connect; owners approve during connect or later under Settings > MCP > Approval requests). A workspace in "Approved apps only" mode requires owner approval for every app. Administrators can turn MCP off entirely in AppFlowy Admin (connections are kept and resume when re-enabled), can restrict who may connect, and self-hosted MCP requires a One/Team/Enterprise license. Users disconnect apps from Settings > MCP. Status: verified as documented. Source: GH-AIPLUG.
- Data-model hint (proposal): app-level grant records per workspace with approval state; admin kill-switch gates token acceptance server-side.
- Proposed test: In Approved-apps-only mode, a member's first Claude Code connection pends until an owner approves; disabling MCP in Admin makes existing connections fail with the documented message, then recover when re-enabled.

### 4.4 Collaborative-edit safety in the MCP design

- Behavior/UX: The bundled skill instructs the model to describe changes and wait for user approval, and to refuse document edits that would overwrite someone else's changes; the server refuses an edit when the page changed after the app read it. Status: verified as documented. Source: GH-AIPLUG.
- Data-model hint (proposal): optimistic concurrency via read-version tokens checked at write time.
- Proposed test: Two writers editing the same page: the MCP edit made after an external change is refused with the documented "page changed" response until re-read.

### 4.5 Data-flow disclosure (verified)

- Behavior/UX: The documentation states what leaves the workspace: tool arguments and the workspace data the tools read (page titles/content, database rows including form responses, view/form settings, form sharing links, comments, tasks, own reminders, member names/emails) become part of the vendor conversation processed under Anthropic's/OpenAI's terms; AppFlowy Cloud data is under AppFlowy's privacy policy; self-hosted stays under its operator's control. Status: verified as documented. Source: GH-AIPLUG.
- Proposed test: n/a (documentation fact).

## 5. Architecture ideas for Learning Hub (proposal)

- Editor extensibility: compile-time builder registry keyed by block type (sections 1-2) - proposal for LH: a registry interface so new block renderers plug in without touching the editor core.
- Provider bridge: out-of-process plugin binaries per AI provider behind one Rust trait (section 3) - proposal for LH: one provider interface with swappable backends.
- External integration: scoped OAuth + per-workspace grants + owner approval workflow + optimistic-concurrency writes (section 4) - proposal for LH's own API/agent surface.

## 6. Addendum to chunk 2 (databases): Form view shipped (v0.14.3)

- Build forms from existing database properties; required questions; question descriptions; preview before sharing; every submission saves automatically as a row in the connected database. Status: verified. Source: B-143.
- External sharing: publish a form with a public web link; respondents need no AppFlowy account. Status: verified. Source: B-143 (corroborated by the MCP README's form-share tools, GH-AIPLUG).
- Internal secure forms: restrict to authenticated workspace members; optional anonymous submissions that do not record identities. Status: verified. Source: B-143.
- Responses analyzed in place via Chart view. Status: verified. Source: B-143.
- Upcoming announced in the same post (proposal/upcoming): Database Timeline view, improved Calendar view on desktop, database formulas (editor improvements), cell undo/redo, database version history, Side Peek mode. Source: B-143.
- Data-model hint (proposal): a form is a view-like config over the database's fields (order, required flags, descriptions) plus a share record (public link vs member-only, anonymous flag); submissions write rows through the same row-creation path as any view.
- Proposed test: A public-link submission appears as a new row with mapped properties; a required question blocks empty submission; anonymous mode stores no identity on the row.

## 7. Gaps and unknowns

- Whether AppFlowy plans a user-facing extension marketplace beyond the template gallery: unknown (2022 template-marketplace note in chunk 5 is the only roadmap signal observed).
- MCP tool catalog contents beyond the documented scope descriptions (exact tool list): unknown without the catalog file.
- Widgets/integrations beyond MCP (e.g. Zapier despite a template credited to Zapier): unknown.
