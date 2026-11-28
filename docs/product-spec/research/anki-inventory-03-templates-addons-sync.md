# Learning Hub research: Anki chunk 3 — Card templates, cloze, image occlusion, add-ons, sync

Area: Anki manual (docs-only). Self-contained; numbering starts at 1. Chunks 1-2 of this Anki series cover the core model/studying and scheduling/FSRS.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anki Manual, `ankitects/anki-manual` raw files commit-pinned at `5e42c2c4bfc6ef3af87a995920137c8d4ca6771e` (main head, authored 2026-11-13T12:21:21Z). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch A2, 4 pages (editing.md, templates/intro.md, templates/generation.md, templates/fields.md): 00:54:13.162–00:54:15.761 (2.60 s). [V]
  - Batch A3, 4 pages (addons.md, syncing.md, sync-server.md, filtered-decks.md): 00:54:15.762–00:54:16.826 (1.06 s). [V]

## 2. What the Anki manual documents

### 2.1 Templates and card generation

- Templates: each card type has a question template and an answer template with `{{FieldName}}` replacements, HTML structure, and shared CSS styling; special replacements include `{{Tags}}` and conditional sections `{{#Field}}...{{/Field}}` (rendered only when the field is non-empty) and `{{^Field}}...{{/Field}}` (only when empty). [V — templates/intro.md, templates/fields.md]
- Reverse generation: "Basic (and reversed card)" always generates both directions; "Basic (optional reversed card)" generates the reverse only when its "Add Reverse" field is non-empty. [V — templates/generation.md]
- Selective generation: conditional replacement on the front template controls whether a card is generated at all; Anki skips cards whose front would be empty, and Tools > Empty Cards lists and removes empty cards. Because generation depends on front-side conditionals, deleting source content does not always remove the card automatically. [V — templates/generation.md]
- Checking typed answers: "Basic (type in the answer)" compares typed input against the field and shows a diff on the back. [V — templates/fields.md]

### 2.2 Cloze deletion

- Cloze is a special built-in note type that cannot be created from scratch; clone the existing Cloze type, and do not add extra card templates to it. Default fields: Text and Extra. [V — editing.md]
- Syntax: `{{c1::hidden text}}`; the index (`c1`, `c2`, ...) defines which cloze becomes its own card. Same-index deletions appear on one card; different indices make separate cards. Deletions need not fall on word boundaries. [V — editing.md]
- Hints: `{{c1::Canberra::city}}` shows "city" as a placeholder instead of "[...]". [V — editing.md]
- Nested cloze: supported from Anki 2.1.56 (`{{c1::Canberra was {{c2::founded}}}}`); partial overlaps are not supported (pre-2.1.56 workaround: multiple Text fields). [V — editing.md; D]
- Combined indices: newer syntax allows one deletion to belong to several cards, e.g. `{{c1,2,3,4::feminine}}`, replacing the old fully-nested equivalent. [V — editing.md; D — page marks it "now supports" without a version]

### 2.3 Image occlusion

- Native in Anki 23.10+; a built-in IO note type is a special case of cloze over images. [V — editing.md; D]
- Editor: shapes are rectangle, ellipse, or polygon; two per-note modes: "Hide All, Guess One" (all areas hidden, one revealed at a time) and "Hide One, Guess One" (one hidden, others visible). One card is created per shape or per group of shapes. [V — editing.md]
- Standard IO fields: Header (above image, front and back), Back Extra (below image, back only), Comments (not displayed); tags editable in the editor via Toggle Mask Editor. [V — editing.md]
- Editing: select/move/resize/delete/group shapes, zoom, text areas (no cards from text), undo/redo, toggle translucency, duplicate, group/ungroup (grouped singles yield one card), alignment. Deleting a shape does not delete its card; Tools > Empty Cards cleans up, as with cloze. While reviewing, a Toggle Masks button temporarily clears shapes in Hide All mode. [V — editing.md]

### 2.4 Add-ons

- Add-ons extend Anki (language support, scheduling control, etc.); browsed via Tools > Add-ons > Get Add-ons or ankiweb.net/shared/addons. [V — addons.md]
- They hook arbitrary parts of Anki's codebase, so Anki updates can break them; users relying on a broken add-on must stay on the older Anki version until the add-on updates. Contact Author buttons exist on most AnkiWeb add-on pages. [V — addons.md]
- Authoring lives in a separate add-on writing guide (addon-docs.ankiweb.net), outside the manual. [V — addons.md]

### 2.5 Sync (AnkiWeb)

- AnkiWeb is a free service keeping a collection synchronized across devices plus online study; first sync prompts upload vs download, after which normal syncs merge changes from multiple locations with exceptions. [V — syncing.md]
- Automatic syncing runs on collection open/close; can be disabled in preferences. The sync button turns blue when a normal sync is needed, red for a full (one-way) sync. [V — syncing.md]
- Profiles: multiple users on one machine need separate AnkiWeb accounts per profile; syncing several profiles to one account loses data. [V — syncing.md]
- Media: sounds/images sync; additions/removals/replacements are detected, in-place edits are not (must add/remove/replace to trigger). One-way syncs do not affect media merging; media always merges. Deletions propagate only after media is fully in sync; logging out and re-syncing restores accidentally deleted media still on AnkiWeb. FAT32 caveat for USB installs. [V — syncing.md]
- Conflicts: reviews and note edits merge (both reviews recorded; card keeps the most recently answered state). Schema-format changes (adding a field, removing a card template) cannot merge: Anki warns before the operation, then forces a one-way choice of local vs AnkiWeb copy at next sync. [V — syncing.md]

### 2.6 Self-hosted sync server

- Advanced alternative to AnkiWeb, at the user's own risk; bundled into desktop Anki 2.1.57+ or run as a minimal standalone server (Python and Rust implementations). [V — sync-server.md; D]
- Caveats: newer clients may require server updates (protocol changes); third-party servers exist but lag protocol changes and are untested/unrecommended; in-app messages still say "AnkiWeb" against custom servers. [V — sync-server.md]

## 3. Proposed Learning Hub design (proposal, not Anki documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Template engine: per-card-type front/back HTML templates with field replacement, positive/negative conditional sections, and card generation gated on non-empty front output; expose an "empty cards" maintenance sweep. [I — informed by 2.1]
- Cloze as syntax over a text field: parse `{{cN::text::hint}}` at save time into per-index card bindings; support nesting and combined indices as parser features, keeping the note as the single source. [I — informed by 2.2]
- Image occlusion as region annotations (shape type + geometry) on an image asset, one card per region or region group, with the two hide modes as render options, not separate data. [I — informed by 2.3]
- Sync model: merge field-level edits and review events by default; classify schema changes (fields, card types) as non-mergeable and force an explicit one-way resolution. Media as content-addressed assets with add/remove/replace events only. [I — informed by 2.5]
- Extension API: document the stability contract honestly (hooks into internals may break on upgrade) rather than promising compatibility. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] `{{c1::A}} ... {{c2::B}}` on one note yields two cards; two `c1` deletions yield one card showing both gaps. (Tests 2.2)
- [ ] Nested `{{c1::X {{c2::Y}}}}` renders outer-hidden and inner-hidden variants on their respective cards; partial overlap markup is rejected. (Tests 2.2)
- [ ] A card whose front template renders empty is not generated and appears in the empty-cards list. (Tests 2.1)
- [ ] Optional-reverse notes generate a back-to-front card only when the trigger field is non-empty. (Tests 2.1)
- [ ] Grouping two IO shapes yields one card; deleting a shape leaves its card until empty-cards cleanup runs. (Tests 2.3)
- [ ] Reviewing the same card on two devices before sync keeps both reviews in history and the latest-answered state. (Tests 2.5)
- [ ] Adding a field on one device forces a one-way sync choice on the next sync. (Tests 2.5)
- [ ] Replacing a media file syncs; editing the file's bytes in place does not. (Tests 2.5)

## 5. Overlap with already delivered chunks

- Anki chunks 1-2 (mine): note/card types introduced in chunk 1, scheduling in chunk 2; this chunk adds the template layer and sync without restating them.
- Logseq chunk 2 and Obsidian plugin chunks (delivered): plugin ecosystems covered there; Anki add-ons are described only in their own terms (breakage contract, distribution), no cross-product repetition.
- Anytype chunks (mine): sync/encryption belongs to Anytype's upcoming area, per the current queue; Anki's merge rules here are Anki-specific.
- Obsidian worker owns RemNote and tags/bookmarks/outline/templates-plugin areas; no overlap claimed here.

## 6. Source ledger (exact URLs, commit-pinned)

Official Anki Manual, `ankitects/anki-manual@5e42c2c4bfc6ef3af87a995920137c8d4ca6771e`:

1. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/editing.md
2. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/templates/intro.md
3. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/templates/generation.md
4. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/templates/fields.md
5. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/addons.md
6. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/syncing.md
7. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/sync-server.md
8. Commit metadata: https://api.github.com/repos/ankitects/anki-manual/commits/main
