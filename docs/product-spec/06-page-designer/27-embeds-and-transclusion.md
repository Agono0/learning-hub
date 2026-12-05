# 06.27 Page designer: embeds and live references

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2700 Embedding a block from another page

- **Parent / sub-features:** child of DSG-100, children DSG-2700.1 (embed), DSG-2700.2 (live), DSG-2700.3 (limits)
- **What it does:** Puts a live view of a block from another page into this page, so one source of truth can appear in several places without copies drifting apart.
- **Rules and edge cases:**
  - 1. An embed references the source block by anchor and renders its content live, read only in the host page.
  - 2. Editing happens on the source page only; the embed offers a jump to the source rather than an inline editor.
  - 3. The embed shows the source page title in a small caption so a reader knows where the content lives.
  - 4. An embed of a block the reader cannot access shows a placeholder naming the source page and no content.
  - 5. An embed never chains: an embed inside a source block is rendered as a link to that inner source, not expanded, so a loop cannot form.
  - 6. Deleting the source block turns the embed into a removed state with the last known caption (DSG-2400 rule 4).
  - 7. A page cannot embed a block from itself, and the picker excludes the current page.
- **Data:** embed reference with source page and anchor.
- **API and events:** none.
- **UI:** an embed block with a caption and a jump action.
- **Repo placement:** designer canvas, block renderer.
- **Dependencies:** DSG-2400, DSG-2000.
- **Acceptance:**
  - [ ] Live render, read only.
  - [ ] Caption names the source page.
  - [ ] No chained expansion.
  - [ ] Self embed excluded in the picker.
- **Test plan:** integration (embed and edit the source), permission test (reader without source access), unit (loop prevention).
- **Sources:** our design.
- **Baseline:** `[ ]` no embed block type.
- **Arabic and RTL:** Caption translated; embedded content keeps its own direction inside the host page.

### DSG-2701 What an embed inherits from the host page

- **Parent / sub-features:** child of DSG-2700, children DSG-2701.1 (style), DSG-2701.2 (override), DSG-2701.3 (data)
- **What it does:** Decides whether an embed looks like its host page or like its source, with a visible statement of which, so a block does not look broken in a new context.
- **Rules and edge cases:**
  - 1. An embed defaults to the host page's typography and colour tokens, so it fits where it is placed.
  - 2. A user can switch an embed to inherit from the source page instead, for a block whose styling carries meaning.
  - 3. The chosen inheritance is stated in the embed's settings, in one line.
  - 4. Data bindings resolve in the source page's context, so an embed shows the same numbers as the source, not the host's filters.
  - 5. A host page filter never changes an embedded block's data, and the caption says when a filter is not applied.
  - 6. Page level language settings do not change the embed's content language, which comes from the source.
  - 7. Switching inheritance does not change the source block in any way.
- **Data:** per embed inheritance setting.
- **API and events:** none.
- **UI:** an inheritance switch in embed settings.
- **Repo placement:** block renderer, embed settings.
- **Dependencies:** DSG-2700, DSG-1200.
- **Acceptance:**
  - [ ] Host styling by default.
  - [ ] Source styling optional.
  - [ ] Data from the source context.
  - [ ] Filters never applied silently.
- **Test plan:** UI (switch inheritance), integration (host filter and embedded data).
- **Sources:** our design.
- **Baseline:** `[ ]` no embed settings.
- **Arabic and RTL:** The inheritance line is translated; the switch mirrors.

### DSG-2702 Embedding a whole page or a section

- **Parent / sub-features:** child of DSG-2700, children DSG-2702.1 (scope), DSG-2702.2 (depth), DSG-2702.3 (limits)
- **What it does:** Embeds a page's blocks or one section of it as a group, so a shared area can be maintained once and shown in several places.
- **Rules and edge cases:**
  - 1. Scope options are: the whole page body, or a container block and its children.
  - 2. A whole page embed renders its top level blocks in order with no page chrome.
  - 3. A container embed renders the container's children with the container's own layout.
  - 4. Depth is limited to one level: an embedded container's own embeds render as links (rule DSG-2700.5).
  - 5. A whole page embed of a page with more than 100 blocks renders the first 100 and a link to the rest, so a host page cannot be made unreadable by one embed.
  - 6. Embedded pages do not carry their comments or history into the host page.
  - 7. The embed caption names the source page and, for a container, the container's title.
- **Data:** embed scope record.
- **API and events:** none.
- **UI:** scope selector in the embed picker.
- **Repo placement:** block renderer.
- **Dependencies:** DSG-2700.
- **Acceptance:**
  - [ ] Two scope options.
  - [ ] One level depth only.
  - [ ] 100 block cap with a link to the rest.
  - [ ] Comments never carried.
- **Test plan:** integration (embed a page and a container), unit (depth and cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no page or section embed.
- **Arabic and RTL:** Captions translated; embedded layout keeps the source direction.

### DSG-2703 Embed health and broken references

- **Parent / sub-features:** child of DSG-2700, children DSG-2703.1 (states), DSG-2703.2 (repair), DSG-2703.3 (report)
- **What it does:** Tells a page owner when an embed's source moved, was deleted or became inaccessible, with a way to repair it.
- **Rules and edge cases:**
  - 1. Embed states are: healthy, source moved, source deleted, source not accessible, source type unavailable.
  - 2. A moved source is followed automatically through the redirect record from a cross page move (DSG-2404 rule 5) and the embed stays healthy.
  - 3. A deleted source shows the removed state with the last caption and the deletion date when known.
  - 4. A source that became inaccessible shows a placeholder and, to the host page owner only, a repair action to point at a new source.
  - 5. A source type that no longer exists (a removed widget) shows a placeholder naming the type.
  - 6. A page with any unhealthy embed shows a count in the designer toolbar, so problems are findable without scrolling.
  - 7. Repair keeps the embed's position and settings and records the change in page history.
- **Data:** embed state, repair record.
- **API and events:** none.
- **UI:** embed placeholder, toolbar count, repair action.
- **Repo placement:** block renderer, designer toolbar.
- **Dependencies:** DSG-2700, DSG-2200.
- **Acceptance:**
  - [ ] Five states.
  - [ ] Moves followed automatically.
  - [ ] Repair only for the host page owner.
  - [ ] Toolbar count of unhealthy embeds.
- **Test plan:** integration (delete and move a source), permission test (repair visibility).
- **Sources:** our design.
- **Baseline:** `[ ]` no embed health.
- **Arabic and RTL:** State text translated; dates locale formatted.

### DSG-2704 Embeds in exports and offline

- **Parent / sub-features:** child of DSG-2700, children DSG-2704.1 (export), DSG-2704.2 (offline), DSG-2704.3 (staleness)
- **What it does:** Makes an embed render as content in an export and offline, with the source date shown so a reader knows how fresh it is.
- **Rules and edge cases:**
  - 1. In an export an embed is flattened to its content at export time, with the source page named in a caption.
  - 2. In Markdown export the embed becomes a link to the source plus the content, so a round trip keeps the reference.
  - 3. Offline, an embed renders from the last cached source content with a note naming the cache date.
  - 4. An embed with no cached content offline shows the placeholder with the source title, not an empty frame.
  - 5. The caption in every non live context states the source date, because a flattened embed cannot update.
  - 6. An embed never blocks an export; a failing source is exported as the placeholder.
  - 7. Print output shows the embed content with its caption and no interactive elements.
- **Data:** cached source content per embed.
- **API and events:** none.
- **UI:** cache date note in offline contexts.
- **Repo placement:** export renderers, offline cache.
- **Dependencies:** DSG-2700, DSG-2300.
- **Acceptance:**
  - [ ] Flattened with caption in export.
  - [ ] Markdown keeps the reference.
  - [ ] Offline renders from cache with a date.
  - [ ] Export never blocked by an embed.
- **Test plan:** export test (each format), offline test (render an embed with no network).
- **Sources:** our design.
- **Baseline:** `[ ]` no embed export handling.
- **Arabic and RTL:** Captions translated; flattened content keeps its own direction.

### DSG-2705 Who can embed what

- **Parent / sub-features:** child of DSG-2700, children DSG-2705.1 (permission), DSG-2705.2 (leak), DSG-2705.3 (limits)
- **What it does:** Prevents an embed from becoming a way to read a page someone could not otherwise open, at the moment of embedding and at the moment of reading.
- **Rules and edge cases:**
  - 1. Embedding a block requires read access to the source at the time of embedding.
  - 2. Every render re-checks the reader's access to the source, so losing access to the source removes the content from the embed for that reader.
  - 3. A reader with access to the host page but not the source sees a placeholder with the source page title only, never a preview, a snippet or a count of blocks.
  - 4. The caption never reveals the source page title when the reader has no access; it says the content is not available.
  - 5. Sharing a host page does not grant any access to embedded sources.
  - 6. An embed of a page from another workspace requires read access in that workspace and re-checks it on every render.
  - 7. A test asserts that the render path cannot serve cached embed content to a reader who has lost access.
- **Data:** none new; access checks on render.
- **API and events:** none.
- **UI:** placeholder for readers without access.
- **Repo placement:** block renderer, access checks.
- **Dependencies:** DSG-2700, DSG-2000.
- **Acceptance:**
  - [ ] Access checked on every render.
  - [ ] No snippet or count leaked.
  - [ ] Sharing the host grants nothing.
  - [ ] Cache cannot serve revoked readers.
- **Test plan:** permission tests (revoke then read), unit (cache path test).
- **Sources:** our design.
- **Baseline:** `[ ]` no embed access rules.
- **Arabic and RTL:** Placeholder text translated; no source title shown in the restricted case.

### DSG-2706 Turning embeds off for a page or workspace

- **Parent / sub-features:** child of DSG-2700, children DSG-2706.1 (page), DSG-2706.2 (workspace), DSG-2706.3 (existing)
- **What it does:** Lets a page owner or a workspace admin stop embeds, for pages whose content must not appear elsewhere, without breaking what already exists silently.
- **Rules and edge cases:**
  - 1. A page can be marked not embeddable, which blocks new embeds and turns existing ones into placeholders with the page title.
  - 2. A workspace admin can set the default for new pages and can forbid embeds of pages marked sensitive.
  - 3. Turning a page's embeds off does not delete existing embed blocks; they remain as placeholders and become live again if the setting is reversed.
  - 4. The setting is visible in the page properties and in page history when it changes (DSG-2300, DSG-2200).
  - 5. A reader of a placeholder sees the page title and one sentence, never a reason that reveals sensitivity.
  - 6. A workspace default change applies to new pages only, never retroactively to existing pages.
  - 7. The owner of a page with existing embeds elsewhere is not told who embedded it, only that embeds exist (DSG-2402 rules apply).
- **Data:** per page embeddable flag, workspace default.
- **API and events:** none.
- **UI:** a toggle in page properties, a workspace default in admin settings.
- **Repo placement:** page properties, admin settings.
- **Dependencies:** DSG-2700, DSG-2300.
- **Acceptance:**
  - [ ] Page level flag.
  - [ ] Existing embeds become placeholders, not deleted.
  - [ ] Workspace default is not retroactive.
  - [ ] No sensitive reason shown.
- **Test plan:** integration (flag a page and read the host), unit (workspace default scope).
- **Sources:** our design.
- **Baseline:** `[ ]` no embeddable flag.
- **Arabic and RTL:** Toggle labels and the placeholder sentence translated; the properties panel mirrors.
