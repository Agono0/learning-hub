# 06.18 Page designer: the template gallery

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the templates entries in `05-templates-offline-permissions.md` (DSG-400 to DSG-407) and the page tree in the pages area. Everything below is our design unless a Sources line says otherwise.

### DSG-1800 Gallery structure

- **Parent / sub-features:** child of DSG-021, children DSG-1800.1 (groups), DSG-1800.2 (cards), DSG-1800.3 (search)
- **What it does:** Templates are shown in a gallery grouped by purpose, each with a real preview, so a user picks by looking rather than by reading names.
- **Rules and edge cases:**
  - 1. Groups: study, planning, project, reference, journal, and personal (the user's own saved templates).
  - 2. Each card shows a rendered preview of the first screen of the template, its name, its block count and the surfaces it is designed for.
  - 3. Previews are rendered from the template itself, never a screenshot, so they stay accurate.
  - 4. Search filters by name and by block type present ("has a table").
  - 5. The gallery shows at most 12 cards per group before a "show all" action.
  - 6. An empty group is hidden rather than shown empty.
  - 7. The gallery works offline from a bundled set, and the personal group comes from local storage.
- **Data:** template index with preview data.
- **API and events:** none.
- **UI:** grouped card grid with a search field.
- **Repo placement:** template gallery screen, template renderer.
- **Dependencies:** DSG-021, DSG-400.
- **Acceptance:**
  - [ ] Six groups with the personal one from local storage.
  - [ ] Previews rendered live.
  - [ ] Search by block type works.
  - [ ] Gallery works offline.
- **Test plan:** UI (search, show all), visual (preview accuracy after a template edit), manual script (offline).
- **Sources:** our design.
- **Baseline:** `[~]` templates are described in DSG-400 to DSG-407; a gallery screen is not defined.
- **Arabic and RTL:** Previews render in the user's direction with Arabic sample text; card labels are translated.

### DSG-1801 Applying a template to a new page

- **Parent / sub-features:** child of DSG-1800, children DSG-1801.1 (create), DSG-1801.2 (place), DSG-1801.3 (bindings)
- **What it does:** Applying a template creates a page with the template's blocks and asks for the few bindings that cannot be guessed.
- **Rules and edge cases:**
  - 1. The new page takes the template's blocks, style and layout, and a title from the user.
  - 2. Bindings that reference a source are shown as a short list of questions, one per binding, with a sensible default of "create new".
  - 3. The page is created inside the folder the user chose, defaulting to the current folder in the tree.
  - 4. Applying a template never modifies the template itself.
  - 5. The created page records which template and version it came from, for later updates (DSG-1803).
  - 6. A template with a required binding the user cancels creates the page with that block removed and says so.
  - 7. The whole flow is at most two steps: choose a place and answer bindings.
- **Data:** page with `fromTemplate` reference.
- **API and events:** events `page.created` with `templateId`.
- **UI:** a short dialog for title, folder and bindings.
- **Repo placement:** template gallery, page creation path.
- **Dependencies:** DSG-1800, DSG-021.
- **Acceptance:**
  - [ ] Template never modified.
  - [ ] Binding questions are explicit with a default.
  - [ ] Cancelled binding removes the block and says so.
  - [ ] Template reference recorded.
- **Test plan:** UI (apply with and without bindings), handler (template unchanged after apply).
- **Sources:** our design.
- **Baseline:** `[ ]` no template application path.
- **Arabic and RTL:** The dialog is translated; created pages take the template's direction.

### DSG-1802 Applying a template to an existing page

- **Parent / sub-features:** child of DSG-1801, children DSG-1802.1 (merge), DSG-1802.2 (preview), DSG-1802.3 (conflict)
- **What it does:** A template can be applied to an existing page, adding its blocks at a chosen position without removing what is already there.
- **Rules and edge cases:**
  - 1. The flow shows the page as it will look with the template blocks inserted, before confirming.
  - 2. Insert position: top, bottom, or after a chosen block; the default is bottom.
  - 3. Existing blocks are never removed or reordered by an apply.
  - 4. A block id collision is impossible because inserted blocks get new ids, and the template reference is recorded per inserted group.
  - 5. Style conflicts (a template setting a page style the page already has) are shown as a choice, defaulting to keeping the page's own style.
  - 6. Applying to a page that was itself created from a template asks whether to replace or add, and never silently replaces.
  - 7. The apply is one undo step.
- **Data:** inserted block group with `fromTemplate`.
- **API and events:** events `page.template.applied`.
- **UI:** a preview with an insert position control and a style choice.
- **Repo placement:** template gallery, page editor.
- **Dependencies:** DSG-1801.
- **Acceptance:**
  - [ ] Nothing removed or reordered.
  - [ ] New block ids.
  - [ ] Style conflict is a choice.
  - [ ] One undo step.
- **Test plan:** UI (insert at each position, style conflict), unit (id generation).
- **Sources:** our design.
- **Baseline:** `[ ]` no merge apply.
- **Arabic and RTL:** Insert positions are logical (top, bottom, after block) and the preview mirrors.

### DSG-1803 Keeping a page in sync with its template

- **Parent / sub-features:** child of DSG-1802, children DSG-1803.1 (link), DSG-1803.2 (update), DSG-1803.3 (detach)
- **What it does:** A page created from a template records that link, and the user can pull template updates into the page with a diff, or detach it for good.
- **Rules and edge cases:**
  - 1. The link stores the template id and the version the page was created from.
  - 2. When the template changes, the page shows a small "template updated" note in the editor only, never to readers.
  - 3. Updating shows a diff of blocks added, changed and removed, and lets the user apply all or a subset.
  - 4. Locally edited blocks are never overwritten without an explicit choice per block, defaulting to keep local.
  - 5. Detaching removes the link and the note, and the page keeps everything it has.
  - 6. There is no automatic update; a page only changes when the user pulls.
  - 7. A page whose template was deleted keeps working and shows the link as unavailable.
- **Data:** page `templateLink` with version, per block sync state.
- **API and events:** events `page.template.updated`, `page.template.detached`.
- **UI:** a note with a review action and a per block choice list.
- **Repo placement:** page editor, template module.
- **Dependencies:** DSG-1802.
- **Acceptance:**
  - [ ] No automatic update.
  - [ ] Local edits kept by default.
  - [ ] Detach keeps everything.
  - [ ] Deleted template handled.
- **Test plan:** UI (pull with local edits), handler (deleted template), unit (diff computation).
- **Sources:** our design.
- **Baseline:** `[ ]` no template link.
- **Arabic and RTL:** The diff list is translated and mirrors; block text keeps its own direction.

### DSG-1804 Saving a page as a template

- **Parent / sub-features:** child of DSG-1800, children DSG-1804.1 (save), DSG-1804.2 (strip), DSG-1804.3 (personal)
- **What it does:** Any page can be saved as a personal template, with its content stripped to placeholders so the template does not carry the user's data.
- **Rules and edge cases:**
  - 1. Saving keeps structure, style, layout and block settings, and replaces text with short placeholder text.
  - 2. Database views keep their filters but lose their data, and their source becomes a binding question (DSG-1801).
  - 3. Images stay only if the user marks them as part of the design; other images are replaced with a placeholder block.
  - 4. The personal template is named by the user and appears in the personal group.
  - 5. Saving never modifies the page.
  - 6. A page with more than 200 blocks cannot be saved as a template, and the message states the limit.
  - 7. The template records the app version it was saved from, for the migration path (DSG-1105).
- **Data:** personal template document.
- **API and events:** events `template.saved`.
- **UI:** a save as template action with a name field and an image choice.
- **Repo placement:** page editor, template module.
- **Dependencies:** DSG-1800, DSG-1105.
- **Acceptance:**
  - [ ] Text replaced with placeholders.
  - [ ] Views lose data, keep filters.
  - [ ] Image choice respected.
  - [ ] Block limit enforced.
- **Test plan:** unit (strip function on a fixture page), UI (save and apply the result), manual script (check no personal text leaked).
- **Sources:** our design.
- **Baseline:** `[ ]` no save as template.
- **Arabic and RTL:** Placeholder text is written in the page's language; the template keeps its direction.

### DSG-1805 Sharing a template

- **Parent / sub-features:** child of DSG-1804, children DSG-1805.1 (export), DSG-1805.2 (import), DSG-1805.3 (community)
- **What it does:** A personal template can be exported as a file and imported by someone else, and publishing it to the community uses the same package rules as themes.
- **Rules and edge cases:**
  - 1. Export is a JSON file with the template document, under 128 KB, with no user ids and no data.
  - 2. Import validates the schema version and refuses a newer one with the version named.
  - 3. A community template goes through the content filter and the package limits, and its preview is rendered at publish.
  - 4. A community template is free; there is no price field and no store path.
  - 5. Imported templates land in the personal group and are marked as imported once.
  - 6. A community template that references a plugin widget lists that dependency, and the widget renders neutral when missing (MKT-1006 rules apply).
  - 7. Removing a community template never deletes pages created from it.
- **Data:** template export schema, community record.
- **API and events:** events `template.exported`, `template.published`.
- **UI:** export and import actions, and a publish flow with a preview.
- **Repo placement:** template module, worker publish path.
- **Dependencies:** DSG-1804, MKT-700.
- **Acceptance:**
  - [ ] No ids or data in the export.
  - [ ] Newer schema refused.
  - [ ] No price field.
  - [ ] Pages survive a template removal.
- **Test plan:** unit (export scan for ids), handler (import newer version), manual script (publish and remove).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/worker/src/index.ts` has a signed publish path for community items; a template kind does not exist.
- **Arabic and RTL:** Exported templates record direction; imported ones apply the importer's locale for sample text.

### DSG-1806 Template quality checks

- **Parent / sub-features:** child of DSG-1805, children DSG-1806.1 (checks), DSG-1806.2 (report), DSG-1806.3 (fix)
- **What it does:** A template is checked for common problems before it is published, and the report says what to fix in plain words.
- **Rules and edge cases:**
  - 1. Checks: empty sections, blocks with no content and no placeholder, hardcoded numbers in spacing, missing direction, more than three gap values in a section, and any block type that is deprecated.
  - 2. Each finding names the block and gives a one line fix.
  - 3. Checks run on save as a personal template and again at publish; personal templates may carry warnings.
  - 4. Publishing blocks on any finding of the deprecated block type and warns on the rest.
  - 5. The report can be copied as text for a bug report.
  - 6. A fix action is offered for spacing and direction, because those are mechanical.
  - 7. The checks never change the template without the user's action.
- **Data:** template check report.
- **API and events:** events `template.checked` with counts.
- **UI:** a findings list with fix actions.
- **Repo placement:** template module.
- **Dependencies:** DSG-1805, DSG-905.
- **Acceptance:**
  - [ ] Six checks implemented.
  - [ ] Deprecated block type blocks publish.
  - [ ] Fix offered for the two mechanical cases.
  - [ ] Nothing changes automatically.
- **Test plan:** unit (one fixture per check), UI (fix spacing), manual script (publish a deprecated block template).
- **Sources:** our design.
- **Baseline:** `[ ]` no template checks.
- **Arabic and RTL:** A missing direction finding appears for templates saved without one; the report is translated.
