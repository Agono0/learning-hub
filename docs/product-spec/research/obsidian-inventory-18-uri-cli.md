# Obsidian URI, CLI, Headless, Web viewer — docs-only research chunk

Area: Obsidian → Obsidian URI / CLI and other platform pieces (chunk 13). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 0. Overlap notice (per peer note re links chunk 1.21)

Obsidian URI basics (protocol format and the documented actions) were already covered in the delivered links chunk (peer reference 1.21). Section 2 below is a compact reconciliation listing of what the official URI page documents as of this fetch; treat any item the links chunk already has as NOT unique credit. The unique bulk of this chunk is the Obsidian CLI (§3), Obsidian Headless + Headless Sync/Publish (§4), and Web viewer (§5).

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:54 EET; not estimated.

| #   | URL                                                                                                         | Status                                                                         | Measured time                                          |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| U1  | https://obsidian.md/help/uri                                                                                | Fetched (Obsidian URI) from the official mirror                                | 645 ms wall clock, 3-URL batch with U4 and one failure |
| U2  | https://help.obsidian.md/cli                                                                                | Fetched (Obsidian CLI)                                                         | 613 ms wall clock, 3-URL batch with U5 and one failure |
| U3  | https://help.obsidian.md/headless                                                                           | Fetched (Obsidian Headless)                                                    | part of U1 batch                                       |
| U4  | https://help.obsidian.md/sync/headless                                                                      | Fetched (Headless Sync)                                                        | 639 ms wall clock, two-URL call with U6                |
| U5  | https://help.obsidian.md/plugins/web-viewer                                                                 | Fetched (Web viewer)                                                           | part of U2 batch                                       |
| U6  | https://obsidian.md/help/publish/headless                                                                   | Fetched (Headless Publish)                                                     | same call as U4                                        |
| —   | https://help.obsidian.md/obsidian-uri, /headless-sync, /headless-publish, /headless/sync, /headless/publish | INACCESSIBLE: CRAWL_NOT_FOUND (wrong slug guesses; correct slugs are U1/U4/U6) | 613 ms, 645 ms, 603 ms, 557 ms batches                 |
| —   | two `web_search` calls to resolve URI/headless slugs                                                        | succeeded                                                                      | 276 ms and 243 ms                                      |

## 2. Obsidian URI — reconciliation listing (overlap with links chunk 1.21) [V U1]

Documented as of this fetch; cross-check against the delivered links chunk before counting as new:

- Format `obsidian://action?param=value`; values must be percent-encoded (`/` → `%2F`, space → `%20`). [V U1]
- Actions: `open`, `new`, `daily`, `unique`, `search`, `choose-vault`, plus a Hook integration (`obsidian://hook-get-address`). [V U1]
- `open`: vault by name or 16-character vault ID; `file` (name or vault-relative path, `.md` optional); `path` (absolute filesystem path, overrides vault/file, resolves the most specific containing vault); heading/block navigation via `%23` / `%23%5E`; `paneType` = tab / split / window (window is desktop-only; default replaces last active tab). "Copy Obsidian URL" exists via Command palette, More options, and File explorer context menu. [V U1]
- `new`: `name` (uses default new-note location) or `file` (overrides name) or `path`; `content` or `clipboard`; `silent`; `append`/`prepend` (merge properties) with `heading` to target a section and `spacing` = auto/newline/inline; `overwrite` only when neither append nor prepend is set; `x-success`. [V U1]
- `daily`: same parameters as `new`, requires the Daily notes plugin. `unique`: requires Unique note creator. `search`: optional `query`. [V U1]
- x-callback-url: `x-success`/`x-error`; the success callback receives `name`, `url` (obsidian:// URI), and `file` (desktop-only file:// URL). [V U1]
- Shorthand forms: `obsidian://vault/<vault>/<note>` and `obsidian:///<absolute path>`. [V U1]
- Registration: Windows/macOS register on first run; Linux needs a `obsidian.desktop` file with `Exec=executable %u` (AppImage may need unpacking). [V U1]

## 3. Obsidian CLI [V U2]

- Official command-line interface for scripting/automation; "Anything you can do in Obsidian you can do from the command line." Requires the Obsidian 1.12 installer (1.12.7+ for registration); enable in Settings → General → "Command line interface", which runs a PATH registration. [D U2]
- Requires the desktop app RUNNING (the first command launches it if not); for sync without the desktop app, see Headless (§4). [V U2]
- Two modes: single commands (`obsidian <command>`) and a TUI (`obsidian` bare) with autocomplete, command history, reverse search (`Ctrl+R`), and keyboard shortcuts. [V U2]
- Parameters as `name=value` (quote values with spaces; `\n`/`\t` escapes), boolean flags bare (e.g. `open`, `overwrite`), `--copy` to copy output. Vault targeting: current working directory if it is a vault, else active vault, else `vault=<name>` as FIRST parameter (in-TUI `vault:open`). File targeting: `file=` uses wikilink-style resolution by name; `path=` needs the exact vault-relative path; default is the active file. [V U2]
- Command families (names as documented): general (`help`, `version`, `reload`, `restart`); bases (`bases`, `base:views`, `base:create`, `base:query` with `format=json|csv|tsv|md|paths`); bookmarks (`bookmarks`, `bookmark`); command palette/hotkeys (`commands`, `command`, `hotkeys`, `hotkey`); daily notes (`daily`, `daily:path`, `daily:read`, `daily:append`, `daily:prepend`); file history (`diff`, `history`, `history:list`, `history:read`, `history:restore`, `history:open`); files/folders (`file`, `files`, `folder`, `folders`, `open`, `create`, `read`, `append`, `prepend`, `move`, `rename`, `delete`); links (`backlinks`, `links`, `unresolved`, `orphans`, `deadends`); outline (`outline`); plugins (`plugins`, `plugins:enabled`, `plugins:restrict`, `plugin`, `plugin:enable`, `plugin:disable`, `plugin:install`, `plugin:uninstall`, `plugin:reload`); properties (`aliases`, `properties`, `property:set`, `property:remove`, `property:read`); publish (`publish:site`, `publish:list`, `publish:status` with new/changed/deleted filters, `publish:add` with a `changed` flag, `publish:remove`, `publish:open`); random notes (`random`, `random:read`); search (`search`, `search:context`, `search:open`); sync (`sync on|off`, `sync:status`, `sync:history`, `sync:read`/`sync:restore` with required `version=`, `sync:open`, `sync:deleted`); tags (`tags`, `tag`); tasks (`tasks` with status/done/todo/verbose/daily/total and `format=json|tsv|csv`, `task` with `ref=path:line`, toggle, and arbitrary status characters); templates (`templates`, `template:read`, `template:insert`); themes/snippets (`themes`, `theme`, `theme:set`, `theme:install`, `theme:uninstall`, `snippets`, `snippets:enabled`, `snippet:enable`, `snippet:disable`); unique notes (`unique`); vault (`vault`, `vaults`, `vault:open`); web viewer (`web`); word count (`wordcount`); workspace (`workspace`, `workspaces`, `workspace:save`, `workspace:load`, `workspace:delete`, `tabs`, `tab:open`, `recents`). [V U2]
- Developer commands: `devtools`, `dev:debug` (CDP attach/detach), `dev:cdp` (raw CDP method + JSON params), `dev:errors`, `dev:screenshot` (base64 PNG or path), `dev:console` (level filter, limit, clear), `dev:css`, `dev:dom` (selector queries, text/inner/attr/css/total), `dev:mobile` (mobile emulation), `eval` (arbitrary JavaScript in the app context). Docs position these for agentic coding tools to test and debug plugins/themes. [V U2]
- Troubleshooting: re-toggle the CLI setting after upgrading from an earlier version; restart the terminal after registration. Windows uses an `Obsidian.com` terminal redirector next to `Obsidian.exe` (GUI apps can't do terminal I/O on Windows). macOS creates `/usr/local/bin/obsidian` → app-bundled `obsidian-cli` (admin prompt; legacy `~/.zprofile` entries removable). Linux copies the binary to `~/.local/bin/obsidian` (temporary-dir install methods can't be symlinked). [V U2]

## 4. Obsidian Headless (open beta) [V U3, U4, U6]

- Standalone client for Obsidian services without the desktop app; use cases listed: automated remote backups, automated site publishing, vault access for agentic tools, syncing a team vault to a server, scheduled automations (daily→weekly aggregation, auto-tagging). Requires Node.js 22+; installed from npm as `obsidian-headless`; binary invoked as `ob`. [D U3]
- Auth: `ob login` (interactive email/password, `--email`/`--password`/`--mfa` options, 2FA requested when enabled), `ob logout` clears stored credentials. [V U3]
- Headless Sync (requires a Sync subscription; same end-to-end encryption as the desktop app): `ob sync-list-remote`, `ob sync-list-local`, `ob sync-create-remote --name [--encryption standard|e2ee] [--password] [--region]`, `ob sync-setup --vault [--path] [--password] [--device-name] [--config-dir]`, `ob sync [--path] [--continuous]`, `ob sync-config` (mode bidirectional/pull-only/mirror-remote, conflict strategy merge|conflict, file types, config categories, excluded folders), `ob sync-status`, `ob sync-unlink`. Documented warnings: back up first, and never run desktop Sync and Headless Sync on the same device (conflict risk). A prebuilt N-API v3 native addon preserves file birthtime on Windows/macOS; Linux has no birthtime support and syncs without it. [V U4]
- Headless Publish (requires a Publish subscription): `ob publish-list-sites`, `ob publish-create-site --slug`, `ob publish-setup [--site] [--path]`, `ob publish [--path] [--all] [--dry-run] [--yes]` (by default only `publish: true` files are included), `ob publish-config` (include/exclude folders), `ob publish-site-options` (site name, index file, logo, navigation/graph/outline/search/backlinks/hover-preview/theme-toggle toggles, default theme, readable line length, strict line breaks, hide title, sliding window, nav order/hidden), `ob publish-unlink`. [V U6]

## 5. Web viewer (core plugin) [V U5]

- Opens external links inside Obsidian on desktop as tabs (rearrange, split, pop out); canvas web page cards open as web viewer tabs; explicitly "not a replacement for your primary browser". [V U5]
- Reader view uses Mozilla's Readability library; "Save to vault" saves the page (location configurable in Settings → Web viewer); ad blocking on by default with custom lists such as Easylist. [V U5]
- Security: based on the Chromium webview feature also used for canvas embeds; independently audited (Cure53 second client audit, linked); docs recommend using a primary browser for sensitive tasks because third-party plugins are not sandboxed and have full access to Web viewer cookies while Obsidian runs. [V U5]

## 6. Overlap notes

- Links chunk 1.21 owns URI basics (see §0). The `obsidian://` external-link form was also mentioned in the editing-syntax chunk as an external link target.
- Bases/Bookmarks/Search/Daily notes/Publish/Sync chunks own the app-side semantics; the CLI and Headless commands here are control surfaces over those same features (the `publish:true`-only default in Headless Publish matches the Publish chunk's property rule). [V U6]
- Canvas chunk: canvas web cards opening as web viewer tabs is the only canvas tie. [V U5]
- Notion/AppFlowy: no equivalent CLI/URI surface was in those inventories; no cross-product claims. [I]

## 7. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a URI action layer (open/new/daily/search) resolving vault by name or stable ID, with percent-encoding rules and pane targeting. [I]
- Data model hint (proposal): a single command registry exposed consistently through palette, hotkeys, URI, and a CLI, so any app action is scriptable. [I]
- Data model hint (proposal): file addressing with two modes — fuzzy link-style resolution and exact path — defaulting to the active file. [I]
- Data model hint (proposal): a headless service client separated from the desktop app (sync/publish only), with explicit conflict warnings when both run on one device. [I]
- Data model hint (proposal): machine-readable output formats (json/csv/tsv/md) as first-class command options for scripting. [I]

## 8. Proposed acceptance checks (proposed tests only)

- [ ] `obsidian://open?vault=X&file=Y` focuses vault X and opens Y; an unencoded reserved character breaks parsing predictably.
- [ ] `new` with `append` and `heading` inserts content under that heading and merges properties.
- [ ] A CLI command run with no target file acts on the active file; `path=` requires the exact path.
- [ ] `obsidian tasks todo` lists incomplete tasks; `task ref="Note.md:3" status=-` sets a custom status character.
- [ ] `base:query` returns results in the requested format.
- [ ] `ob publish --dry-run` lists changes without publishing; by default only flagged files publish.
- [ ] Running Headless Sync and desktop Sync on one device is rejected or warned (documented conflict rule).
- [ ] A web viewer tab can save its page to the vault at the configured location.

## 9. Unknown / not covered

- The full CLI parameter set per command is longer than reproduced here; the page's own tables are the authority. [V U2]
- TUI keyboard-shortcut tables (navigation/editing/autocomplete/history) were inventoried but not enumerated. [U]
- Headless is open beta; GA timeline is not stated. [D U3]
- Whether Web viewer exists on mobile is not stated (page says desktop). [V U5]
