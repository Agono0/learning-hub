# 02.36 Block presets (reusable snippets) details (full template entries)

Header: repo checked at commit d5f719f. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-16-commands-hotkeys.md` (template and snippet concepts, ideas), `../research/notion-inventory-02-blocks.md` (template concepts, ideas).

New theme: reusable block presets (saved block subtrees a user inserts anywhere). No existing entry covers it; the closest anchors are the slash menu (BLK-235 to BLK-237, pinned), the block menu (BLK-240, pinned) and duplication (BLK-212 family, pinned). Distinct from database templates (03 lane) and page templates (05 lane): presets are block-level.

### BLK-468 The block preset model

- **Parent / sub-features:** BLK-003 (registry). Children: BLK-469, BLK-470.
- **What it does:** a named, saved block subtree the user inserts into any page.
- **Rules and edge cases:**
  1. A preset is `{ id, name, description?, icon?, scope, blocks }` where `blocks` is a serialized block subtree (proposal; the serialization is the BLK-160 family envelope format, one root or a sibling list).
  2. Presets store content, not references: a saved image embeds its asset per BLK-056's rules, a saved mention stores nothing live (proposal; mentions and date mentions strip to plain text on save, they point at people and moments, a preset is neither).
  3. Presets carry no page context: no page ids, no database ids unless the target exists at insert time (proposal; presets containing inline database views are refused at save with an explanation, the BLK-411 frame needs its database).
  4. Preset names are per-scope unique, case-insensitive (proposal; rename collisions refuse with a typed error).
  5. The model versions with the block props versions (BLK-005's family; a preset saved at v1 migrates per the standard machinery when read at v2, proposal).
- **Data:** presets table (new migration, number assigned at implementation).
- **API and events:** preset created, updated, deleted events.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/blocks/presets.ts` (new), db repo (new), tests (new).
- **Dependencies:** BLK-003, BLK-005, BLK-056, BLK-160, BLK-411.
- **Acceptance:**
  - [ ] Serialization round-trip test.
  - [ ] Live-reference stripping test.
  - [ ] Name-uniqueness test.
- **Test plan:** unit.
- **Sources:** snippet concepts per `obsidian-inventory-16-commands-hotkeys.md` (verified file, ideas only); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** names and descriptions accept Arabic; content keeps its direction.

### BLK-469 Creating a preset from a selection

- **Parent / sub-features:** BLK-034 (selection pinned). Children: BLK-468.
- **What it does:** "save as preset" from selected blocks.
- **Rules and edge cases:**
  1. Entry point: the block menu and the selection toolbar on any multi-block or single-block selection (proposal; the BLK-240 and BLK-211 menus, one action each).
  2. The save dialog asks for name, optional description, icon (the BLK-437 family picker) and scope (BLK-472) (proposal; name required, rest optional).
  3. The selection serializes per BLK-468 rule 2: live references strip with a listed summary in the dialog ("1 mention will be saved as plain text") (proposal; the stripping is visible before saving, never discovered after).
  4. Unsupported contents refuse per BLK-468 rule 3 with the reason named (proposal).
  5. Saving confirms with a toast and the preset is immediately insertable (proposal; no indexing delay).
- **Data:** none beyond the preset.
- **API and events:** preset created.
- **UI:** the dialog, the toast.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-034, BLK-211, BLK-240, BLK-437, BLK-468, BLK-472.
- **Acceptance:**
  - [ ] Strip-summary test.
  - [ ] Refusal-reason test.
  - [ ] Immediate-insert test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the dialog localizes and mirrors.

### BLK-470 Inserting a preset

- **Parent / sub-features:** BLK-468. Children: BLK-475.
- **What it does:** a preset becomes live blocks at the caret.
- **Rules and edge cases:**
  1. Insertion instantiates fresh blocks with new ids (proposal; the BLK-002 id rules, presets are factories not references).
  2. Inserted blocks are ordinary blocks the moment they land: no link back to the preset (proposal; editing the copy never touches the preset, and vice versa; documented distinction from synced blocks per BLK-274's family).
  3. Insertion is one undo step (BLK-039 family, pinned) whatever the subtree size.
  4. Assets re-instantiate: an image in a preset copies the asset reference per BLK-056's rules (proposal; the asset is shared, the block is new; deleting the inserted block never deletes the preset's asset).
  5. Insertion position: at the caret or replacing the current empty block, children of a toggle insert into it (proposal; the standard BLK-031 family insertion semantics).
- **Data:** none.
- **API and events:** standard block events (BLK-173).
- **UI:** none directly.
- **Repo placement:** editor operations (new), tests (new).
- **Dependencies:** BLK-002, BLK-031, BLK-039, BLK-056, BLK-173, BLK-274, BLK-468.
- **Acceptance:**
  - [ ] Fresh-id test.
  - [ ] One-undo-step test.
  - [ ] Asset-sharing test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** RTL presets insert with direction intact.

### BLK-471 Managing presets

- **Parent / sub-features:** BLK-468. Children: none.
- **What it does:** rename, edit, reorder, delete.
- **Rules and edge cases:**
  1. The preset manager lives in Settings (13 lane placement, coordinate) with search and scope filters (proposal).
  2. Renaming checks the BLK-468 rule 4 uniqueness (pinned); renames propagate nowhere (proposal; insertions are copies per BLK-470 rule 2, nothing to update).
  3. Editing a preset opens it in a sandbox editor page (proposal; the real block editor editing the preset's subtree, saved back whole; no live editing of inserted copies).
  4. Deleting asks first and names the preset (proposal; the BLK-426 family delete honesty); deleted presets never affect inserted copies (BLK-470 rule 2, pinned).
  5. The manager shows usage stats: insert count and last used (proposal; local telemetry only, per the BLK-256 family discipline).
- **Data:** usage counters (local).
- **API and events:** preset updated, deleted.
- **UI:** the manager.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-256, BLK-426, BLK-468, BLK-470, 13 lane.
- **Acceptance:**
  - [ ] Sandbox edit round-trip test.
  - [ ] Delete-independence test.
  - [ ] Stats locality test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the manager mirrors and localizes.

### BLK-472 Preset scope: personal and workspace

- **Parent / sub-features:** BLK-468. Children: PRM lane (roles, coordinate).
- **What it does:** who sees whose presets.
- **Rules and edge cases:**
  1. Two scopes: personal (the author only) and workspace (everyone in the workspace) (proposal; pinned scope set for v1, no per-team scopes).
  2. Creating a workspace preset requires the workspace's content-edit role (PRM mapping, coordinate); personal presets need nothing beyond an account (proposal).
  3. Workspace presets are editable and deletable by the author and workspace admins (PRM mapping, coordinate); everyone's insertions stay independent per BLK-470 rule 2 (pinned).
  4. Leaving members keep their personal presets; their workspace presets stay with the workspace, attributed as "former member" (proposal; the BLK-409 family attribution posture).
  5. Guests (BLK-063's family) see no workspace presets (proposal; presets are workspace internals, guest scope is pages).
- **Data:** the scope field.
- **API and events:** none.
- **UI:** scope picker, attribution.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-063, BLK-409, BLK-468, BLK-470, PRM lane.
- **Acceptance:**
  - [ ] Role-gating test.
  - [ ] Former-member attribution test.
  - [ ] Guest invisibility test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** scope labels localize.

### BLK-473 Dynamic placeholders in presets

- **Parent / sub-features:** BLK-468. Children: BLK-381 (date families).
- **What it does:** presets with slots that fill at insertion.
- **Rules and edge cases:**
  1. Supported tokens in preset text: `{{today}}`, `{{now}}`, `{{tomorrow}}`, `{{user}}` (proposal; pinned v1 set, resolved at insertion into real content: date mentions for dates, a person mention for `{{user}}` when a target is obvious, plain text otherwise).
  2. Tokens resolve in the inserting user's locale and the workspace timezone (proposal; the BLK-381 family discipline).
  3. Unresolved tokens (a custom `{{anything}}`) insert literally and highlight once (proposal; visible, not silently wrong; no template-language ambitions in v1).
  4. Tokens in code blocks never resolve (proposal; code is literal, the BLK-127 family context rule).
  5. The preset editor previews token rendering with sample values (proposal; authors see what inserters get).
- **Data:** none.
- **API and events:** none.
- **UI:** the highlight, the preview.
- **Repo placement:** core resolution (new), web (new), tests (new).
- **Dependencies:** BLK-127, BLK-381, BLK-468, BLK-470.
- **Acceptance:**
  - [ ] Per-token resolution test.
  - [ ] Literal-insertion highlight test.
  - [ ] Code exemption test.
- **Test plan:** unit; UI.
- **Sources:** placeholder concepts per `obsidian-inventory-16-commands-hotkeys.md` (verified file, ideas only); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** resolved dates render per locale.

### BLK-474 Exporting and sharing presets

- **Parent / sub-features:** BLK-468. Children: BLK-160 (envelope pinned).
- **What it does:** presets move between workspaces.
- **Rules and edge cases:**
  1. A preset exports as a single JSON file in the BLK-160 family envelope (proposal; importable on any workspace of a compatible version).
  2. Export includes assets inline per the BLK-168 family bundling rules (proposal; a preset with images travels whole).
  3. Import validates against the current props versions and migrates per BLK-468 rule 5 (pinned machinery); incompatible futures refuse with a version message (proposal).
  4. Importing a workspace preset requires the same role as creating one (BLK-472 rule 2, pinned posture).
  5. Export carries author and workspace attribution as metadata (proposal; import preserves it in the manager's display).
- **Data:** the export file.
- **API and events:** none.
- **UI:** the export and import actions.
- **Repo placement:** core serializers (new), tests (new).
- **Dependencies:** BLK-160, BLK-168, BLK-468, BLK-472.
- **Acceptance:**
  - [ ] Round-trip test with assets.
  - [ ] Version refusal test.
  - [ ] Attribution test.
- **Test plan:** golden-file.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** names and content keep direction through export.

### BLK-475 Presets in the slash menu and keyboard flows

- **Parent / sub-features:** BLK-235, BLK-236, BLK-237 (menu families pinned). Children: BLK-470.
- **What it does:** finding and inserting presets fast.
- **Rules and edge cases:**
  1. Presets appear in the slash menu under a "Presets" group, after the core groups (proposal; the BLK-237 group-order rule extended, plugin groups and presets sort after core).
  2. Ranking: preset names match the typed query by prefix then substring, scoring above block types only on exact name match (proposal; the BLK-236 ranking family, presets added without drowning block commands).
  3. Each preset shows its icon, name and scope badge (proposal; personal and workspace presets are distinguishable at a glance).
  4. Keyboard: arrows to the preset, Enter inserts, no confirmation (proposal; insertion is undoable per BLK-470 rule 3, speed wins).
  5. The menu's empty state for a typed preset-like query offers "create a preset from selection" when a selection exists (proposal; discovery of the feature at the moment of need).
- **Data:** none.
- **API and events:** none.
- **UI:** the group, badges.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-235, BLK-236, BLK-237, BLK-469, BLK-470.
- **Acceptance:**
  - [ ] Ranking test against block types.
  - [ ] Badge rendering test.
  - [ ] Empty-state offer test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-235 to BLK-237.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu mirrors; Arabic preset names match per the BLK-431 family normalization.

### BLK-476 Presets on mobile

- **Parent / sub-features:** BLK-322 (mobile families pinned). Children: BLK-475.
- **What it does:** presets on touch devices.
- **Rules and edge cases:**
  1. The slash menu on touch (BLK-239, pinned) carries the Presets group identically (proposal).
  2. Save-as-preset lives in the mobile selection toolbar's overflow (proposal; BLK-344's menu, extended).
  3. The save dialog becomes a sheet (proposal; the BLK-322 sheet family) with the same fields.
  4. The preset manager is reachable in mobile settings with the same capabilities (proposal; management parity, the BLK-471 surface adapted).
  5. Insertion with the software keyboard open keeps it open, focus landing in the inserted content (proposal; the BLK-446 rule 5 keyboard-persistence posture).
- **Data:** none.
- **API and events:** none.
- **UI:** the sheet, the manager.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-239, BLK-322, BLK-344, BLK-446, BLK-469, BLK-471, BLK-475.
- **Acceptance:**
  - [ ] Sheet flow test.
  - [ ] Keyboard-persistence test.
  - [ ] Manager parity test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-322.
- **Baseline:** [ ] new.
- **Arabic and RTL:** sheets mirror.

### BLK-477 Preset limits, accessibility and RTL

- **Parent / sub-features:** BLK-107. Children: BLK-468.
- **What it does:** the guardrails.
- **Rules and edge cases:**
  1. Caps: 200 personal presets per user, 500 workspace presets per workspace, 100 KB serialized per preset (proposal; the DBS-474 family registry pattern, typed errors, four-part messages).
  2. A preset's subtree caps at 100 blocks (proposal; beyond that it is a page template, the 05 lane's tool, the error says so).
  3. Accessibility: the slash-menu preset rows announce name and scope ("preset, Meeting notes, workspace") (proposal; BLK-358 catalog row); the manager is fully keyboard operable.
  4. Preset content inherits the inserted page's direction settings; mixed-direction content renders per the BLK-117 family rules (pinned).
  5. Preset names and descriptions are plain text only: no emoji-only names refused, but a name that is only whitespace or symbols warns (proposal; searchable names are the point).
- **Data:** none.
- **API and events:** typed cap errors.
- **UI:** announcements.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-107, BLK-117, BLK-358, BLK-367, BLK-468, BLK-475, DBS-474.
- **Acceptance:**
  - [ ] Cap enforcement tests.
  - [ ] Announcement test.
  - [ ] axe inclusion per BLK-367.
- **Test plan:** unit; UI; axe.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** names search per the BLK-431 family; content direction per rule 4.
