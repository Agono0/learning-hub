# 49.00 Visual template builder: what we learned from Webstudio and how we apply it

**Status:** reachable - `apps/web/src/lib/use-windowed-list.ts` exists and the import graph reaches it; `apps/web/tests/share-channels-manifest-route.test.ts` imports it; not driven in a browser.

Repo checked at branch head `docs/product-spec-1` (tip 0d54a43). Template: `../00-entry-template.md`. This folder specifies a visual builder where a creator designs a study template page (a Notion-like page built from blocks, widgets and layout), publishes it, and every learner who installed it gets later updates with a change log. It runs on web, mobile and desktop from one renderer. Entry ids use the prefix `VTB`.

## 49.00.1 Licensing and the clean-room rule

The Webstudio README states that its core is free and open source under AGPL-3.0-or-later and that the optional `sdk-components-animation` package is proprietary under a vendor EULA (https://raw.githubusercontent.com/webstudio-is/webstudio/main/README.md, fetched 2026-11-29, verified). The repo LICENSE file is the GNU Affero General Public License version 3 (https://raw.githubusercontent.com/webstudio-is/webstudio/main/LICENSE, verified).

Rules that follow, in the same terms the spec already applies to AppFlowy:

1. We study Webstudio's public documentation and public architecture write-ups for ideas. No Webstudio source code, schemas, type names, strings, icons or assets are copied into Learning HUB.
2. Contributors must not paste code from `webstudio-is/webstudio` into a PR. Reviewers reject any change that looks copied.
3. Names in this folder (Node, StyleLayer, Token, Breakpoint, Binding, Slot, Release, Subscription) are ours. Where a Webstudio term is mentioned it is in quotes and labeled as theirs.
4. We do not use the proprietary animation package, and no entry depends on it.
5. Webstudio's patent and trademark position was not reviewed. We use no Webstudio name or logo in the product.

Provenance of what we learned: the sources below are public web pages read on 2026-11-29. A claim marked `unverified` was not seen in a fetched page and is our inference. We did not clone the repo or read its source files, so nothing here describes Webstudio code beyond what those pages say. DeepWiki pages are third-party generated summaries of the repo and are labeled as such.

## 49.00.2 What Webstudio is, from the sources

Webstudio calls itself an open source visual development platform where the user owns data, components and infrastructure, with a hosted version and a self-host path (README, verified). The ideas we take, each with its source:

| #   | Idea (Webstudio wording in quotes)                                                                                                                                | Source                                                                                                                         | Status                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| 1   | Keep lower-level web semantics visible so what a designer learns transfers ("Alignment with the web")                                                             | https://webstudio.is/blog/webstudios-architecture-an-overview                                                                  | verified                                           |
| 2   | A JSON-serializable, fully typed representation of CSS values, so the style panel and a code-style editor can stay in sync                                        | same article                                                                                                                   | verified                                           |
| 3   | Reusable style groups ("Design Tokens") instead of classes, plus per-element local styles and per-tag styles; all are style sources merged in a visible order     | same article, https://docs.webstudio.is/university/foundations/design-tokens                                                   | verified                                           |
| 4   | Breakpoints: a base with no media condition and smaller or larger conditions that override it in a cascade; max-width (desktop-first) or min-width (mobile-first) | https://docs.webstudio.is/university/foundations/breakpoints                                                                   | verified                                           |
| 5   | Variables scoped to an element and its children, distinct from style variables                                                                                    | https://docs.webstudio.is/university/foundations/variables                                                                     | verified                                           |
| 6   | The builder and the published site are decoupled: the builder stores the project as JSON, and a separate step compiles it into an app that can be hosted anywhere | architecture article, section "Decoupled publishing"                                                                           | verified                                           |
| 7   | The builder stores edits as small JSON patches, which it sends to the server and to the canvas, and which give undo and redo                                      | architecture article, sections "JSON Patches" and "Undo-redo"                                                                  | verified                                           |
| 8   | The canvas runs in an iframe as a follower of the builder, which is the leader; messages pass by postMessage and reactive stores                                  | architecture article ("Sandboxing on Canvas"), https://deepwiki.com/webstudio-is/webstudio/4.1-builder-and-canvas-architecture | verified (article), third-party summary (DeepWiki) |
| 9   | A project holds a "dev" build (latest working state) and a "prod" build created at publish, so publish is a snapshot                                              | https://deepwiki.com/webstudio-is/webstudio/7.1-database-schema                                                                | third-party summary, unverified against source     |
| 10  | The tree, styles, props and breakpoints are stored as large JSON fields so a snapshot is cheap and atomic                                                         | same DeepWiki page                                                                                                             | third-party summary                                |
| 11  | Share links with permission levels (view, content-only edit, build, admin) and a "clone" action, which the docs themselves say can deliver paid or free templates | https://docs.webstudio.is/university/foundations/share-links                                                                   | verified                                           |
| 12  | Content-only editing: a client edits text and images inside designated areas without the style panel                                                              | same page                                                                                                                      | verified                                           |
| 13  | A plugin surface that runs in an iframe with reactive stores and can add panels                                                                                   | architecture article, section "Plugins"                                                                                        | verified, described as work in progress in 2023    |
| 14  | Components declare metadata (label, category, states, preset styles) so the builder can list and configure them                                                   | architecture article, "Native extensibility"                                                                                   | verified, article calls the API unstable           |
| 15  | Real-time collaboration and offline-first were stated goals, not finished in the article (2023); conflict resolution is an open research issue                    | article, https://github.com/webstudio-is/webstudio/issues/46                                                                   | verified                                           |
| 16  | A copy and paste transfer of a style group between projects, through a payload                                                                                    | https://docs.webstudio.is/university/mcp                                                                                       | verified                                           |

What we do not take: its hosting model (a Cloudflare worker per project), its domains and DNS verification, its React and Remix framework choice, its paid tiers and its marketplace business rules. Those do not fit a local-first study app.

## 49.00.3 Where our product differs, and why that changes the design

Webstudio builds public websites for a visitor. We build a study template for a learner who installs it into their own workspace and keeps working in it. Four differences drive most decisions:

1. **Installed copy has learner data.** A Webstudio clone is a new project. Our installed template holds the learner's notes, answers, scheduling state and progress. An update must never overwrite those. The existing share channel merge rules (`docs/share-channels.md`, "Merge rules") already state this and we reuse them.
2. **Updates flow to installers.** Webstudio's clone is a one-time copy. Ours is a subscription: the creator publishes a release and subscribers receive it. This is the channel model we already have, extended from decks and courses to template pages.
3. **No remote code.** The product rule says shared designs and templates are data, never script (`00-README.md`, rules). Webstudio lets a developer bring React components. We allow only a fixed registry of built-in widgets plus declarative bindings.
4. **One renderer on every device.** Web, the Windows app and the Android app all render with the same TypeScript renderer (the native apps wrap the web export in Tauri, see `docs/native.md` and `apps/native/src-tauri/tauri.conf.json`). A template is therefore one JSON document and one renderer, with breakpoints for phone, tablet and desktop.

## 49.00.4 Architecture in one view

```
Creator device                                         Learner device
+-----------------------------+                        +------------------------------+
| Builder (leader)            |                        | Template runtime             |
|  command bus, patch log     |                        |  Renderer (shared)           |
|  inspector, navigator       |   signed Release       |  Binding resolver            |
|  Canvas iframe (follower) --+--> package  -----------+->  Learner state store       |
+--------------+--------------+   via share channel    |  Update checker + merger     |
               |                  (HTTPS, file, link)  +--------------+---------------+
        Draft store (SQLite)                                          |
        Release store (hosted manifest)                       Local SQLite + encrypted sync
```

Layers, bottom to top:

1. **Document model** (`VTB-1xx`): a template is a tree of nodes with style layers, breakpoints, variables and bindings. Pure TypeScript in core, validated by a schema, no I/O.
2. **Builder** (`VTB-2xx`): an editor that changes the document only through commands that produce patches. Patches drive undo, autosave, the canvas and collaboration later.
3. **Widget registry and sandbox** (`VTB-3xx`): the fixed set of things a node can be, each declaring its settings and its bindings. Nothing executes creator code.
4. **Publishing and distribution** (`VTB-4xx`): a release is an immutable signed snapshot published to a channel; learners install and subscribe.
5. **Updates, change log and merge** (`VTB-5xx`): version rules, diffs, a change log written by the creator and checked by the system, learner-safe merging, rollback.
6. **Runtime on every platform** (`VTB-6xx`): the renderer, performance, offline, accessibility, Arabic and RTL.
7. **Security, testing and rollout** (`VTB-7xx`): threat model, test plan, phases.

## 49.00.5 Mapping to existing code

| Need                                                            | Existing piece (verified path)                                                                                                                                  | What we do                                                                                                         |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Versioned publishing, subscribe, merge preserving learner state | `packages/core/src/share-channels/engine.ts`, `transport.ts`; `packages/db/src/repos/share-channels.ts`; `apps/web/src/server/handlers/share-channels/route.ts` | Add a `template` item kind to channels. Reuse manifest, checksum, invite token, conditional fetch and merge rules. |
| Study methods as data, strictly validated, untrusted input      | `packages/core/src/blueprint/schema.ts`, `validate.ts`; `docs/study-blueprints.md`                                                                              | Reuse the validation style (zod, size caps, untrusted file rules). A blueprint can be a widget's behavior source.  |
| Extension contract                                              | `packages/core/src/plugin.ts`, `docs/plugins.md`                                                                                                                | Widgets register through a registry that mirrors the plugin contribution model but accepts no code from templates. |
| Style tokens                                                    | `packages/core/src/design-tokens/index.ts`; spec `07-design-marketplace/`                                                                                       | Template token layers map onto the app's existing custom properties.                                               |
| Page designer and templates                                     | `06-page-designer/` (DSG ids), esp. `39-page-templates.md`, `18-template-gallery.md`                                                                            | VTB extends DSG: DSG is the learner-side page designer, VTB is creator-side authoring, packaging and updates.      |
| Marketplace trust                                               | `07-design-marketplace/` (MKT ids), esp. `41-release-notes.md`, `08-theme-packaging-and-updates.md`                                                             | Reuse version rules, change note rule and trust rules.                                                             |
| Delta updates of the app itself                                 | `packages/core/src/update/`, `docs/updates.md`                                                                                                                  | Template releases use the same content-addressed manifest idea, but the template channel is separate from app OTA. |
| Local-first sync with encryption                                | `packages/db/src/sync.ts`, `packages/core/src/crypto-sync.ts`                                                                                                   | Drafts and installed copies sync through it. A learner's template state is end-to-end encrypted like other rows.   |
| Native shells                                                   | `apps/native/src-tauri/` (Windows, Android under `gen/android`)                                                                                                 | No native renderer. The web renderer runs in the shell.                                                            |
| Windowed lists                                                  | `apps/web/src/lib/use-windowed-list.ts`                                                                                                                         | Starting point for large template pages.                                                                           |

## 49.00.6 Decisions and open questions

Decided here (proposals, to be confirmed by the owner before implementation):

- D1. The template document is JSON, versioned by a `schema` field, and the renderer refuses a newer schema than it knows (it shows the update-the-app message, VTB-620).
- D2. Updates are pulled by the learner's device on a check, and shown as an "update available" state. A template never auto-applies a major version (VTB-520).
- D3. The creator can mark nodes as **locked** (creator owns, update replaces) or **open** (learner owns after install, update never touches). Default is locked for layout and open for content blocks that hold learner input. See VTB-510.
- D4. Hosting is the creator's own channel host or a peer instance, as the share channel design already allows. A central marketplace is out of scope for the first wave and is covered in `07-design-marketplace/`.

Open (need a decision, not guessed here):

- Q1. Do paid templates exist? The README rules forbid a paid service as a dependency, so this folder treats price as a marketplace listing field only (see MKT) and does not design payment.
- Q2. Is the first wave self-hosted channels only, or does the team want the central marketplace first? This folder assumes self-hosted first.
- Q3. Real-time co-editing of a draft by two creators. Webstudio itself lists it as unfinished research. We specify the patch format so it can be added later (VTB-290) and do not specify live collaboration.
