# Learning Hub research: Logseq chunk 5 — Plugins, marketplace, themes

Area: Logseq (docs-only). Self-contained; numbering starts at 1. Chunks 1-4 of this Logseq series covered outliner/block references, queries, journals/graph/search, flashcards/whiteboards.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Logseq docs repo `logseq/docs`, raw Markdown via commit-pinned paths at `db1d242dfb09b56013bfd8c16d55fba0788c48de` (authored 2026-11-27T10:33:48Z). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible. Marketplace.md is a one-line stub pointing to the marketplace GitHub repo; Marketplace demo.md is a one-line stub. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch Q1, 5 pages (Plugins, Plugins 101, Plugins 01, Marketplace, plugins.edn): 00:58:55.673–00:58:56.772 (1.10 s). [V]
  - Batch Q2, 5 pages (Custom theme, theme modes, Publishing, Publishing (Desktop App Only), Publish Web): 00:58:56.772–00:58:58.320 (1.55 s). Only theme pages used in this chunk. [V]
  - Batch Q3, 4 pages (Export, export.css, Marketplace demo, Plugins 02): 00:58:58.320–00:59:00.534 (2.21 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Plugins

- Desktop-only feature; not available on mobile or browser. Plugins dashboard via `t p`; from there, marketplace plugins can be searched, installed, updated, removed; "Load unpacked plugin" loads out-of-marketplace distributions. Each plugin has its own settings (gear icon). Plugin updates are checked every 12 hours. Themes are a type of plugin. [V — Plugins.md]
- plugins.edn (initial-version 0.8.9): global file at `~/.logseq/config/plugins.edn`, auto-maintained on install/update/remove, listing a user's current plugins; "Install plugins from plugins.edn" command (or dashboard menu) installs another user's plugin set; plugin data lives in `~/.logseq/plugins`, preferences in `~/.logseq/settings`. [V — plugins.edn.md; D]
- Developer model: the plugin system is documented as work-in-progress ("use with caution"). A plugin is a web app (HTML/JS/CSS) with a `package.json` requiring `name`, `main`, and a `logseq` config object; the SDK is `@logseq/libs` (global `logseq` object), with `logseq.ready(...)` as the entry callback. Each plugin runs in an iframe separate from the main app; the main app exposes APIs through the SDK (block operations, app settings), shows/hides the plugin's iframe UI, and lets plugins inject UI elements at specific positions. Event handlers for injected UI are passed via a registered "model" object (`logseq.provideModel`), since functions cannot cross the template-string boundary. Developer mode must be enabled in Settings to develop plugins. API docs live at plugins-doc.logseq.com; a React template and sample repos exist. [V — Plugins 01.md, Plugins 02.md, Plugins 101.md]

### 2.2 Marketplace

- The docs' Marketplace page is a stub whose only content is the link to github.com/logseq/marketplace; a community-maintained table lists plugins and themes. [V — Marketplace.md; U — marketplace mechanics not documented in the docs repo]

### 2.3 Themes

- Three installation routes: Marketplace theme install (themes ride on the plugin system, so they work only where plugins are supported — i.e. desktop); editing `custom.css` from Settings; or a `:custom-css-url` entry in `logseq/config.edn` importing CSS by URL. [V — Custom theme.md]
- Theme modes: light, dark, and system (follows OS); `t t` toggles light/dark outside text editing. [V — setting/theme modes.md]
- Publish Web exception: plugins (and therefore themes-as-plugins) do not run in published apps; the documented workaround is an `@import` of a theme's CSS URL in custom.css. A separate `logseq/export.css` applies only to the published app and takes precedence over custom.css there. [V — Publishing.md, export.css.md]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Plugin isolation: run third-party extensions in iframes with a narrow SDK surface (content operations, settings, UI injection points) rather than in-process; callback registry ("model") for string-injected UI. [I — informed by 2.1]
- Plugin inventory as a declarative file (plugins.edn model): one machine-readable list enables one-command replication of a plugin setup across machines or users. [I — informed by 2.1]
- Themes as ordinary plugins plus two escape hatches (local custom.css, URL-imported CSS) so styling works where plugins cannot run. [I — informed by 2.3]
- Separate publish-only stylesheet (export.css model) with precedence over the app stylesheet, since published surfaces lack the plugin runtime. [I — informed by 2.3]
- Platform-gate features explicitly in docs metadata (platforms property) so capability matrices generate from source. [I — informed by 2.1-2.3 frontmatter patterns]

## 4. Acceptance checks (proposed tests only)

- [ ] Plugins cannot be installed on mobile/browser builds; the dashboard exists only on desktop. (Tests 2.1)
- [ ] Installing a plugin updates the inventory file; "install from inventory" on a second machine reproduces the set. (Tests 2.1)
- [ ] A plugin's iframe cannot touch app internals except through SDK calls. (Tests 2.1)
- [ ] A theme installed as a plugin changes app styling but not the published site; the same theme via CSS @import styles the published site. (Tests 2.3)
- [ ] export.css rules override custom.css rules on the published site only. (Tests 2.3)
- [ ] Theme mode `system` follows an OS light/dark change without restart. (Tests 2.3)

## 5. Overlap with already delivered chunks

- Obsidian plugins chunk (364): Obsidian's community plugin system is covered there. Kept here only Logseq-specific deltas: iframe isolation with model callbacks, plugins.edn replication, 12-hour update checks, themes-as-plugins.
- Obsidian editing-syntax and themes-adjacent chunks: CSS snippet mechanics belong to the Obsidian worker's area; Logseq's custom.css/config.edn/export.css split is Logseq-specific.
- Wonderspace themes chunk (818): separate product; no overlap.
- Logseq chunk 6 (mine, following): publishing covered there; only the publish-side theme exception is stated here, cross-referenced.

## 6. Source ledger (exact URLs, commit-pinned)

Official, `logseq/docs@db1d242dfb09b56013bfd8c16d55fba0788c48de`:

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Plugins.md
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Plugins%20101.md
3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Plugins%2001.md
4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Plugins%2002%20-%20Build%20a%20mind%20map%20plugin.md
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Marketplace.md
6. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Marketplace%20demo.md
7. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/plugins.edn.md
8. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Custom%20theme.md
9. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/setting___theme%20modes.md
10. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/export.css.md
