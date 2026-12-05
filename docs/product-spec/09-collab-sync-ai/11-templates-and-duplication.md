# 09.11 Shared templates and duplication

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`notes.supertag` is a typed note template field on a note, `noteBullets` holds block content with `position`, and no template or duplication table exists), and `packages/core/src/share-channels/engine.ts` (`createChannel`, `publishUpdate`, item ids never reused across versions). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A template today is a `supertag` string on a note. Sharing one, and duplicating a shared page, are the two operations where a copy can quietly carry someone else's identity, comments or attachment bytes. These entries fix what a copy is.

### COL-140 What a template is

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-140.1 to COL-140.3
- **What it does:** Defines a template as its own object rather than a note that happens to be marked, so sharing and instantiating it have one shape.
- **Rules and edge cases:**
  1. A template is a row with an id, a title, a body of blocks, a set of fields with types and defaults, and an owner. It is not a note, and instantiating it creates a note.
  2. The existing `supertag` string stays as the note's record of which template it came from, and instantiating sets it to the template id.
  3. A template body holds block content only: no comments, no history, no members, no attachments by reference. An attachment in a template is a placeholder with a name and a type, not a file.
  4. Template fields have a declared type (text, number, date, select, person) and an optional default. A field with a person type resolves to the instantiating learner, never to the template owner.
  5. A template has a schema version; instantiating an older template applies the template's own converters, so a note created today from a two year old template still opens.
  6. Instantiating is one transaction: either the note exists with all its blocks and fields, or nothing was created.
  7. A template is edited like content, with its own history entry per change, because a template change affects every future note.
  8. A template cannot reference a template. Nesting is refused with `nested-template`, so instantiation has a bounded depth of one.
  9. A template may be marked as a workspace default for new pages, and only one template per workspace may hold that flag.
  10. Deleting a template does not change notes created from it; their `supertag` keeps the id and the note opens with the recorded field values.
- **Data:** `templates` (id, owner, title, body json, fields json, schema_version, workspace_id, is_default, created_at, updated_at).
- **API and events:** `POST /api/templates`, `PATCH /api/templates/:id`, `POST /api/templates/:id/instantiate`; events `template.created`, `template.instantiated`.
- **UI:** template gallery in the workspace, with a preview and a create-from action.
- **Repo placement:** `packages/db/src/schema.ts` (new table), template module in `packages/core/src/` marked `new`, gallery in `apps/web/src/`.
- **Dependencies:** COL-141, COL-142, area 03 block model.
- **Acceptance:**
  - [ ] Instantiating creates a note with blocks and fields in one transaction, proven by a forced failure test.
  - [ ] A person field resolves to the instantiating learner.
  - [ ] A nested template is refused with `nested-template`.
  - [ ] Deleting a template leaves existing notes intact and openable.
- **Test plan:** unit tests for instantiation and field defaults; a forced-failure test; a schema-version converter test.
- **Sources:** none external.
- **Baseline:** [~] `notes.supertag` records a template name on a note. [ ] No template object, no fields, no instantiation path.
- **Arabic and RTL:** Template titles and field labels follow `dir="auto"`; field values of date and number type use locale formatting at instantiation, stored as ISO and formatted on render.

### COL-141 Sharing a template with a workspace

- **Parent / sub-features:** parent COL-140, children COL-141.1 to COL-141.3
- **What it does:** States who can use a shared template, what they can change, and what happens to their notes when the template is edited or withdrawn.
- **Rules and edge cases:**
  1. A template shared with a workspace is readable and instantiable by every member, and editable only by its owner and by members with manage permission on the workspace.
  2. A member's note created from a shared template belongs to that member. The template owner cannot read it.
  3. Editing a shared template affects future instantiations only. Existing notes keep their content and their field values, and no backfill runs.
  4. A template may declare fields as required; a member instantiating it must fill them, and the note is not created until they are filled.
  5. Withdrawing a shared template stops new instantiations and leaves existing notes untouched. The gallery shows it as withdrawn to members who already used it, so they know why it disappeared from the list.
  6. A withdrawn template's notes keep working because they hold their own content.
  7. Sharing a template does not share the notes made from it, and does not create a channel subscription (COL-120 boundary).
  8. A template shared with a workspace is not visible to a guest link visitor unless the workspace explicitly allows guests to use templates.
  9. Template usage counts are visible to the owner as a number only, with no member names, so usage is not a surveillance surface.
  10. Removing a member does not remove their notes made from a shared template, because those notes are theirs.
- **Data:** `templates.workspace_id`, `templates.withdrawn_at`; usage count on the template row.
- **API and events:** share and withdraw actions; events `template.shared`, `template.withdrawn`.
- **UI:** gallery sections for shared and personal templates; a withdrawn state for past users.
- **Repo placement:** template module, workspace routes, gallery view.
- **Dependencies:** COL-140, COL-031, PGS-021, COL-032.
- **Acceptance:**
  - [ ] A member's note from a shared template is not readable by the owner.
  - [ ] Editing a template does not change existing notes.
  - [ ] Withdrawing blocks new instantiation and keeps old notes working.
  - [ ] The usage count exposes no member names.
- **Test plan:** two-account tests for each rule; a withdrawal test.
- **Sources:** none external.
- **Baseline:** [ ] No sharing of templates exists.
- **Arabic and RTL:** Gallery section headings are localized; template titles follow `dir="auto"` and the withdrawn label sits at the inline-end.

### COL-142 Duplicating a page

- **Parent / sub-features:** parent COL-140, children COL-142.1 to COL-142.3
- **What it does:** States exactly what comes with a duplicated page and what is deliberately left behind, because a copy that carries comments or members is a leak.
- **Rules and edge cases:**
  1. A duplicate copies blocks, text, structure, fields, attachments by reference and the page's settings that concern content (such as default view), all with new ids.
  2. It does not copy comments, threads, resolves, page history, version snapshots, members, roles, shares or activity entries.
  3. An attachment on a duplicated page is a new attachment row pointing at the same stored bytes with its own reference count, so deleting the original page does not break the copy.
  4. The duplicate's owner is the person who duplicated it, even when they duplicated a page owned by someone else and could read it.
  5. A page the learner cannot read cannot be duplicated. A page they can read but not edit can be duplicated into their own workspace, because duplication is a read plus a create, and this is stated in the action label.
  6. Internal links between blocks inside the duplicated page are remapped to the new ids; links pointing outside the page keep pointing at the originals.
  7. Comment anchors and history references in the duplicate are absent, so no block claims a thread it does not have.
  8. A duplicate is recorded as a new page with a `duplicated_from` id that only the duplicating learner can see, so the app can show provenance without exposing the original to others.
  9. Duplicating a page with more than 5 000 blocks (proposal) runs as a background job with progress, because a synchronous copy would freeze the editor.
  10. The duplicate's title takes a localized "copy of" pattern, and a second duplicate of the same title gets a numeric suffix rather than failing.
- **Data:** `pages.duplicated_from`; attachments reference counted by `contentHash` (COL-110).
- **API and events:** `POST /api/pages/:id/duplicate`; events `page.duplicated`, `page.duplicate-failed`.
- **UI:** duplicate action with the label stating what is not copied; progress for large pages.
- **Repo placement:** duplication in `packages/core/src/` marked `new`, route in `apps/web/src/server/handlers/`.
- **Dependencies:** COL-140, COL-110, COL-020, HIS-020.
- **Acceptance:**
  - [ ] A duplicate contains no comment, no history entry and no member.
  - [ ] Deleting the original leaves the duplicate's attachments readable.
  - [ ] Internal links are remapped, external links are not.
  - [ ] A 5 001 block page duplicates through the background job.
- **Test plan:** integration tests on a fixture page with comments, an attachment and links; a large-page job test.
- **Sources:** none external. The 5 000 block threshold is a proposal.
- **Baseline:** [~] Blocks and attachments are addressable by id. [ ] No duplication path exists.
- **Arabic and RTL:** The copy title pattern is localized and inserts the original title as `dir="auto"`; the numeric suffix stays at the logical end of the string.

### COL-143 Duplicating part of a page

- **Parent / sub-features:** parent COL-140, children COL-143.1 to COL-143.3
- **What it does:** States what a partial copy of selected blocks carries, since a selection is the common way people move work between pages.
- **Rules and edge cases:**
  1. A selection copy carries blocks, their text, their nesting within the selection and their attachment references.
  2. It does not carry comments on the selected blocks, and the paste target states that.
  3. A selection that includes a block whose children are not selected copies the block and drops the children, with a one-line notice naming the count dropped.
  4. Field values are copied with the block; a person field keeps the person it named, because that is content, not authorship.
  5. Pasting into a page the learner cannot edit is refused by the permission check before any clipboard work happens.
  6. Pasting across workspaces is allowed only when both workspaces are the learner's own or they can edit in the target; the paste is a create under their permission.
  7. A copy of a database view copies the view definition, not its rows, and the notice says so.
  8. The clipboard holds a structured block payload, not HTML, so a paste never smuggles formatting or a script from another app.
  9. Copying 2 000 or more blocks (proposal) offers a "copy as new page" action instead, to avoid a giant paste into a small page.
  10. Undo of a paste is one undo step (HIS-011).
- **Data:** no new table. Clipboard payload is a versioned JSON shape.
- **API and events:** client copy and paste paths; no server route for the clipboard itself.
- **UI:** selection menu with copy; paste notices for dropped children and for views.
- **Repo placement:** editor in `apps/web/src/`, payload schema in `packages/core/src/`.
- **Dependencies:** COL-142, COL-020, HIS-011, PGS-021.
- **Acceptance:**
  - [ ] A paste never includes a comment.
  - [ ] Dropped children are counted in the notice.
  - [ ] A database view paste copies the definition and says so.
  - [ ] Undo removes the whole paste in one step.
- **Test plan:** editor tests with fixtures for each case; an undo test.
- **Sources:** none external. The 2 000 block threshold is a proposal.
- **Baseline:** [ ] No structured clipboard payload exists.
- **Arabic and RTL:** The payload keeps text as stored so direction survives a copy between pages; notices are localized with locale digits.

### COL-144 Templates inside a channel

- **Parent / sub-features:** parent COL-140, children COL-144.1 to COL-144.3
- **What it does:** States how a template travels through a shared channel, given that channels already version items and merge learner state.
- **Rules and edge cases:**
  1. A template can be published as a channel item with its own item key and revision, like any other item.
  2. A channel update to a template changes the channel content of that item. A learner's own edits to their copy of the template are divergence and are kept (HIS-123).
  3. Learner state on a template item holds the learner's field defaults and their own notes about the template, and is never written by a channel update.
  4. A template item in a channel does not create notes for the subscriber. Instantiation is always the learner's action, so a channel update never fills a workspace with pages.
  5. A template's field types cannot change through a channel update without a schema version bump; a version bump is a new item revision and the learner's copy converts on next instantiation.
  6. A template removed from a channel leaves the learner's copy detached (HIS-127) and still instantiable.
  7. A published template carries no attachments, only placeholders, so a channel sync never moves file bytes.
  8. A template item's title is used in the channel list and follows the channel's own title rules.
  9. Instantiation from a channel-sourced template records both the template id and the channel id, so provenance is answerable.
  10. Unsubscribing does not remove notes already created from channel templates.
- **Data:** `templates.channel_id`, `templates.item_key`; instantiated notes record `supertag` and a channel provenance field.
- **API and events:** publish path in `packages/core/src/share-channels/`, template module; events `template.published`.
- **UI:** channel page lists template items with an instantiate action.
- **Repo placement:** `packages/core/src/share-channels/`, template module.
- **Dependencies:** COL-140, HIS-120, HIS-123, HIS-127.
- **Acceptance:**
  - [ ] A channel update never creates a note.
  - [ ] A learner's edited copy of a template survives an update.
  - [ ] A field type change without a version bump is refused.
  - [ ] Unsubscribing keeps notes made from channel templates.
- **Test plan:** engine tests with template items; an instantiation provenance test.
- **Sources:** none external.
- **Baseline:** [~] The channel engine versions items and protects learner state. [ ] No template item kind, no provenance field.
- **Arabic and RTL:** Template titles follow `dir="auto"` in the channel list; the instantiate action label is localized.

### COL-145 Provenance of a copy

- **Parent / sub-features:** parent COL-140, children COL-145.1 to COL-145.3
- **What it does:** States what a learner can learn about where a page or template came from, and what the original's owner can learn about copies.
- **Rules and edge cases:**
  1. A duplicated page records the source id and the source title at the time of duplication, visible to the duplicating learner only.
  2. The source page's owner sees nothing about the duplicate: no notification, no count, no list. Duplication of a readable page is silent by design.
  3. A page created from a template records the template id and title; a page created from a channel template also records the channel id.
  4. Provenance is shown in page details as one line, and never as a live link to a page the learner cannot open.
  5. Provenance is not included in an export's links, only as a title string, so an export cannot point at another account's page.
  6. Deleting the source clears the provenance id and keeps the stored title with a "source deleted" note.
  7. Provenance is not editable by a member, and there is no way to claim a different source.
  8. A duplicate of a duplicate records the immediate source, not the original, so the chain is one step at a time.
  9. Provenance never affects permissions: a copy is governed by its own workspace and nothing else.
  10. A test asserts the source owner receives no notification and that no copy count is exposed to them.
- **Data:** `pages.duplicated_from`, `pages.source_title`, `templates` provenance fields.
- **API and events:** written at create time; page details read.
- **UI:** one line in page details; no link when the source is unreadable.
- **Repo placement:** `packages/core/src/` (create paths), page details view.
- **Dependencies:** COL-142, COL-144, PGS-021, COL-090 (no new notification class).
- **Acceptance:**
  - [ ] The source owner receives no notification.
  - [ ] A deleted source leaves a title with a deleted note.
  - [ ] A duplicate of a duplicate points at the immediate source.
  - [ ] Export carries the title only, with no link.
- **Test plan:** two-account tests for the silence rule; an export assertion.
- **Sources:** none external.
- **Baseline:** [ ] No provenance is recorded anywhere.
- **Arabic and RTL:** The provenance line is localized and the title follows `dir="auto"`; the deleted note is a localized phrase rather than a struck-through title.
