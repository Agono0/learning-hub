# 60.1 Block model as built: ids, positions, registry, specs, tree (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/blocks/ids.ts`, `order.ts`, `registry.ts`, `specs.ts`, `tree.ts` and the public surface in `index.ts`. The forward-looking entries for this area are BLK-001 to BLK-021 in `02-editor-blocks/`; those boxes stay with that lane's owner and are not ticked here. These entries record what the shipped module does, so the 02 lane can verify against behavior instead of re-reading code. In-flight warning: PR-A is editing this directory (it adds `refs.ts`, `live-preview.ts`, `outline.ts` and `slash.ts` and changes `markdown.ts`, per the coordination channel, not yet on main). Every entry here describes main at the commit above and needs a re-check when PR-A lands. Nothing here was run: every rule was read in code, and the tests named were read, not executed. Test readings are local observations of `packages/core/tests/blocks-core.test.ts` on this checkout.

### CBA-101 Block ids: ULID shape, monotonic generator, aliases and permalinks

- **Parent / sub-features:** CBA (core blocks as built). Children: none.
- **What it does:** `packages/core/src/blocks/ids.ts` creates and reads block ids. An id is a ULID: 26 Crockford base32 characters, the first 10 a 48 bit millisecond timestamp, the last 16 eighty random bits. The module also makes short display aliases and `/p/<pageId>#b-<blockId>` permalinks.
- **Rules and edge cases:**
  1. The alphabet is `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (Crockford, no I, L, O, U). `isBlockId` accepts exactly 26 characters from the set `[0-9A-HJKMNP-TV-Z]`, so lowercase and excluded letters fail.
  2. `newBlockId` is monotonic per process: two ids in the same millisecond reuse the previous random digits incremented by one in base32 with carry, so ids sort in call order. If the increment overflows the 80 random bits, the timestamp moves one millisecond forward and fresh random digits are drawn.
  3. A clock that moves backwards never produces an earlier id: when `now <= lastTime` the previous timestamp is kept.
  4. `encodeTime` throws `RangeError` for a timestamp that is not finite, negative, or above 2^48 - 1. Production callers pass nothing and cannot hit this; the `now` and `random` parameters exist for tests.
  5. `resetBlockIdState` clears the monotonic state and is marked tests only.
  6. `blockIdTime` decodes the timestamp from a valid id and returns null for a malformed one.
  7. `shortAlias(id, existing)` returns the last 8 characters (BLK-002.2). When another id in `existing` ends with the same suffix, the alias grows one character at a time until unique, up to the full id. The id itself is excluded from the collision set.
  8. `blockPermalink` writes `/p/<pageId>#b-<blockId>`; `parseBlockPermalink` accepts only that exact shape with a valid 26 character block id and returns null for anything else, including extra path segments or whitespace (BLK-002.3).
- **Data:** no stored fields of its own; ids are strings stored on block rows.
- **API and events:** pure functions `newBlockId`, `isBlockId`, `blockIdTime`, `shortAlias`, `blockPermalink`, `parseBlockPermalink`, `resetBlockIdState`; constant `BLOCK_ID_LENGTH` (26). No events.
- **UI:** none in this package; permalinks and aliases are consumed by web linking surfaces.
- **Repo placement:** `packages/core/src/blocks/ids.ts` (verified, 130 lines); tests `packages/core/tests/blocks-core.test.ts` describe block ids (verified to exist, not run here).
- **Dependencies:** `globalThis.crypto.getRandomValues`; consumed by every other blocks module and by `packages/db/src/repos/blocks.ts` (verified to exist).
- **Acceptance:**
  - [x] Two ids from the same millisecond differ and sort in call order (covered by the blocks-core test "are unique and strictly increasing, even inside one millisecond", read).
  - [x] A malformed id makes `blockIdTime` return null and `parseBlockPermalink` return null.
- **Test plan:** unit only; the existing blocks-core describes cover uniqueness, ordering, permalink round trip and alias growth (test names read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] `packages/core/src/blocks/ids.ts` implements every rule above.
- **Arabic and RTL:** no direction-specific behavior; ids are ASCII.

### CBA-102 Sibling positions: fractional base-62 keys, rebalance and merge ties

- **Parent / sub-features:** CBA. Sibling: CBA-101.
- **What it does:** `packages/core/src/blocks/order.ts` orders sibling blocks with fractional index strings so inserting between two siblings changes one row and offline merges stay safe (BLK-004).
- **Rules and edge cases:**
  1. A position is a nonempty string over a 62 digit alphabet `0-9A-Za-z`, read as the base-62 fraction 0.k and compared as a plain string. A key never ends in the digit `0`; `isPosition` rejects empty strings, foreign digits and trailing zeros.
  2. `between(a, b)` returns a key strictly between its neighbours; null means no neighbour on that side, so `between(null, null)` seeds an empty list. It throws on an invalid key and on `a >= b` with the message "positions out of order".
  3. Appending steps the first digit up by one instead of halving, so a long run of appends keeps keys at one or two characters until the digit space is used up (documented in the midpoint comment).
  4. `positionsBetween(a, b, count)` spreads `count` keys by repeated halving, so lengths grow like log2 of the count instead of chaining off the last key. It throws unless `count` is a non-negative integer.
  5. `MAX_POSITION_LENGTH` is 48: `needsRebalance` flags longer keys, and `rebalancedPositions(count)` returns fresh evenly spread keys for a whole parent in one transaction (BLK-004.2).
  6. `compareSiblings` breaks position ties by block id, so two devices that picked the same key for the same slot still converge to one order (BLK-004.3).
  7. `positionForIndex(sorted, index)` clamps the index into range and returns the new key plus a rebalance flag. When the neighbours tie (a merge artifact with no room between them) it returns an appended key and flags a rebalance instead of throwing.
- **Data:** the `position` string column on a block row; no other state.
- **API and events:** `between`, `positionsBetween`, `isPosition`, `needsRebalance`, `rebalancedPositions`, `compareSiblings`, `sortSiblings`, `positionForIndex`; constants `POSITION_DIGITS`, `MAX_POSITION_LENGTH`. No events.
- **UI:** none.
- **Repo placement:** `packages/core/src/blocks/order.ts` (verified, 141 lines); tests in `packages/core/tests/blocks-core.test.ts` under "fractional order keys" (read, not run).
- **Dependencies:** used by `tree.ts` for every insert and move; used directly by the Markdown importer for imported sibling order.
- **Acceptance:**
  - [x] 10,000 random inserts keep every key strictly between its neighbours (property test named in blocks-core, read).
  - [x] Equal neighbour keys make `positionForIndex` flag a rebalance rather than throw.
- **Test plan:** the existing property tests cover ordering, append growth, spread, uniqueness and tie breaking (names read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] `packages/core/src/blocks/order.ts` implements every rule above.
- **Arabic and RTL:** no direction-specific behavior.

### CBA-103 The registry: specs, frozen built-ins, plugin namespace, versioned props

- **Parent / sub-features:** CBA. Sibling: CBA-104.
- **What it does:** `packages/core/src/blocks/registry.ts` defines `BlockSpec` (one declaration of everything a block type can do) and the registry that holds them. The shared `defaultRegistry` in `index.ts` registers all built-ins and freezes on import; tests build their own with `createRegistry`.
- **Rules and edge cases:**
  1. A `BlockSpec` declares type, label, icon, keywords, a zod `propsSchema`, `defaultProps`, optional `migrations`, `holdsText`, `allowsChildren`, optional `allowedChildren`, optional `markdownShortcut`, optional `markdown` mapping and optional `toPlainText`. Rendering is deliberately not in the spec: the package has no React and the editor keeps its own type to renderer map.
  2. The type name `unsupported` is reserved; registering it throws.
  3. Registering the same type twice throws "block type already registered".
  4. After `freeze()`, only names matching `plugin:<namespace>/<name>` (lowercase alphanumerics and dashes per part) may be added; a plain name after freeze throws "registry is frozen". Before freeze, a malformed `plugin:` name throws "invalid plugin block type name" (BLK-003.2).
  5. Props versioning: `props._v` is the version a block was written with. `migrations[k]` upgrades from version k+1 to k+2, so the current version is `migrations.length + 1`. `currentVersion` computes this.
  6. `parseProps` never throws (fuzz safe): a non-object input becomes the defaults; each known field that fails validation falls back to its default (or is dropped when it has no default); unknown keys are preserved; a missing or invalid `_v` counts as version 1.
  7. A stored `_v` newer than the app understands is kept as is and no migration runs, so a newer app's block survives a round trip. A migration that throws is skipped and the props stay as they were, so a broken migration cannot lose the block (BLK-005).
  8. Nesting: `checkNest(parentType, childType, depth, maxDepth)` caps the depth at `maxDepth` clamped to 6..12 (`MIN_MAX_DEPTH` 6, `DEFAULT_MAX_DEPTH` 12). Depth is the 0 based level the child would sit at. Reasons: `too-deep`, `parent-no-children`, `child-not-allowed`. An unregistered parent type (an `unsupported` block) keeps whatever children it had: `checkNest` returns ok for a null or unknown parent.
  9. `allowedChildren`, when set on the parent, is an allowlist checked after `allowsChildren`.
- **Data:** `props._v` integer on each block; everything else lives in code.
- **API and events:** `createRegistry`, `parseProps`, `currentVersion`; types `BlockSpec`, `BlockRegistry`, `BlockProps`, `MarkdownSpec`, `NestCheck`; constants `DEFAULT_MAX_DEPTH`, `MIN_MAX_DEPTH`, `UNSUPPORTED_TYPE`. No events.
- **UI:** none; the slash menu and editor read the same registry through their own maps.
- **Repo placement:** `packages/core/src/blocks/registry.ts` (verified, 182 lines) and the `defaultRegistry` build in `packages/core/src/blocks/index.ts` (verified); registry tests in `packages/core/tests/blocks-core.test.ts` (read).
- **Dependencies:** zod; `specs.ts` for the built-in set.
- **Acceptance:**
  - [x] The shared registry is frozen and holds every built-in (test "the shared registry is frozen and has every built-in", read).
  - [x] After freeze, a plain type name is rejected and a namespaced plugin type is accepted.
  - [x] `parseProps` keeps unknown keys and never throws on bad data.
- **Test plan:** covered by the registry describes in blocks-core (read): fake type registration, freeze behavior, reserved name, unknown key survival, ordered migrations.
- **Sources:** the files named in the header (read).
- **Baseline:** [x] implemented as described in `registry.ts` and `index.ts`.
- **Arabic and RTL:** no direction-specific behavior; labels are plain strings the editor localizes elsewhere.

### CBA-104 The 12 built-in block types and their prop schemas

- **Parent / sub-features:** CBA. Parent dependency: CBA-103.
- **What it does:** `packages/core/src/blocks/specs.ts` registers the built-in set: paragraph, heading, bulleted list item, numbered list item, to-do, toggle, quote, callout, code, divider, equation, image. Tables, columns, embeds and the learning blocks are stated in the file header as arriving with later editor slices through the same registration path.
- **Rules and edge cases:**
  1. Paragraph: no props, holds text, allows children, no Markdown shortcut.
  2. Heading: prop `level` integer 1 to 3, default 1; holds text; never contains children (a toggle heading is its own future type, BLK-040); shortcut `#`; `level` travels in Markdown syntax.
  3. Bulleted and numbered list items: no props, hold text, allow children; shortcuts `-` and `1.`.
  4. To-do: prop `checked` boolean default false; holds text, allows children; shortcut `[]`; `checked` travels in Markdown syntax.
  5. Toggle: prop `open` boolean default false; holds text, allows children; no shortcut; Markdown cannot express it, so it is `carrierOnly`.
  6. Quote: no props, holds text, allows children restricted to `TEXT_CHILDREN`; shortcut `>`.
  7. Callout: props `kind` (one of note, info, tip, warning, danger, question, quote, success), `icon` and `color` (strings capped at 32); holds text; allows only `TEXT_CHILDREN`, so no layout containers nest inside a callout (BLK-006); `kind` travels in Markdown syntax.
  8. `TEXT_CHILDREN` is paragraph, both list items, to-do, toggle, quote, callout, code, divider, equation and image.
  9. Code: props `language` (string capped at 40) and `wrap` (boolean default false); holds text but no children; shortcut three backticks; `language` travels in the fence info string.
  10. Divider: no props, no text, no children; shortcut `---`.
  11. Equation: prop `tex` capped at 20,000 characters; no text body, no children; shortcut `$$`; `toPlainText` returns the tex source.
  12. Image: props `src` (capped at 4096), `alt` (capped at 1000), `width` (positive number or null, default null); the text body is the caption; no children; `src` and `alt` travel in Markdown syntax; `toPlainText` returns the alt text.
  13. Every built-in declares `keywords` for slash menu search (for example heading: heading, title, h1, h2, h3, header) and an icon name as a plain string.
- **Data:** per-type props listed above, stored on the block row with `_v` (all current built-ins are version 1: none declares migrations).
- **API and events:** `BUILTIN_SPECS`, `CALLOUT_KINDS`, type `CalloutKind`. No events.
- **UI:** labels, icons and keywords are the raw material for the slash menu; no UI in this package.
- **Repo placement:** `packages/core/src/blocks/specs.ts` (verified, 193 lines).
- **Dependencies:** CBA-103 registry semantics; Markdown mapping interpreted by `markdown.ts` (CBA-202).
- **Acceptance:**
  - [x] Registering `BUILTIN_SPECS` into a fresh registry succeeds and freeze locks them (read in `index.ts`).
  - [x] A heading with `level: 4` falls back to the default through `parseProps`.
- **Test plan:** exercised through the registry and round trip tests in blocks-core and blocks-markdown (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] all 12 types exist exactly as listed.
- **Arabic and RTL:** labels are English source strings; localization of type labels is the i18n layer's job, not this file's.

### CBA-105 The stored tree shape, lossless parsing and integrity checks

- **Parent / sub-features:** CBA. Dependencies: CBA-101 to CBA-104.
- **What it does:** `packages/core/src/blocks/tree.ts` defines the `Block` row shape (flat set linked by `parentId`, ordered by `position` among siblings), parses stored rows without ever throwing, and reports integrity violations with `checkIntegrity` (BLK-001, BLK-001.4).
- **Rules and edge cases:**
  1. A `Block` carries id, pageId, parentId (null at top level), type, props, text runs, position, createdAt, updatedAt and `deletedAt` (soft delete timestamp or null; children of a deleted block carry the same timestamp).
  2. `parseBlock` never throws (BLK-001 acceptance). A row whose type is not registered becomes an `unsupported` block that keeps the original type, raw props and raw text inside `props.originalType`, `props.originalProps` and `props.originalText`, so it renders as a placeholder and is never dropped.
  3. `serializeBlock` writes an unsupported block back with its original type, props and text, so a round trip through the app does not strip data written by a newer version.
  4. For a known type, text is zod-parsed as runs and normalized; a type that does not hold text always gets an empty run list. Bad text parses to an empty list, never an error.
  5. Non-record rows degrade field by field: missing strings become empty, parentId becomes null, timestamps become 0.
  6. `buildTree` groups live blocks by parent and nests them in sibling order; a cycle stops the walk for that branch (the block is skipped) and is reported by `checkIntegrity` instead of looping forever.
  7. `childrenOf`, `descendantsOf` (parents before children), `depthOf` (-1 when the parent chain is broken or cyclic) and `subtreeHeight` are the navigation helpers.
  8. `checkIntegrity` reports seven issue kinds: `missing-parent`, `cross-page-parent` (parent on another page), `cycle`, `duplicate-position` (same position under one parent, ids listed sorted), `invalid-position` (empty string), `child-not-allowed` (with the registry reason), `too-deep` (at or past the cap). The file header says tests and the doctor command use it.
  9. All operations in the module are pure: they take a `BlockMap` and return a new map plus the `changed` blocks, so storage persists exactly those rows in one transaction.
- **Data:** the block row fields listed in rule 1; storage lives in `packages/db` (migration `056-blocks.ts` verified to exist; schema and repos are slice D's area).
- **API and events:** `parseBlock`, `serializeBlock`, `toBlockMap`, `childrenOf`, `buildTree`, `descendantsOf`, `depthOf`, `subtreeHeight`, `checkIntegrity`, `treeToPlainText`; types `Block`, `BlockMap`, `TreeNode`, `IntegrityIssue`, `OpResult`. No events.
- **UI:** none.
- **Repo placement:** `packages/core/src/blocks/tree.ts` (verified, 636 lines); repo-side persistence in `packages/db/src/repos/blocks.ts` (verified to exist, not read in detail).
- **Dependencies:** registry (CBA-103), order (CBA-102), text runs (CBM side, CBA-201 file).
- **Acceptance:**
  - [x] A stored row of an unknown type parses to `unsupported` and serializes back byte-identical in type, props and text (test "unknown stored types become unsupported and write back unchanged", read).
  - [x] `checkIntegrity` flags a duplicated position with both ids.
- **Test plan:** blocks-core describes "tree operations" cover the round trip, purity and validity under random operations (read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** no direction-specific behavior.

### CBA-106 Tree operations: insert, move, indent, convert, soft delete, restore, purge

- **Parent / sub-features:** CBA. Dependencies: CBA-102 to CBA-105.
- **What it does:** The second half of `tree.ts` is the pure editing operation set. Every operation returns `{ blocks, changed }` where `changed` is exactly what to persist, and throws `BlockOpError` with a machine-readable `code` for rejections.
- **Rules and edge cases:**
  1. `BlockOpError` codes: `not-found`, `cycle`, `nest-denied`, `too-deep`, `exists`, `wrong-page`, `unknown-type`.
  2. `insertBlock` rejects an unknown type (`unknown-type`), a duplicate id (`exists`), a parent on another page (`wrong-page`) and a nesting the registry denies (`nest-denied` or `too-deep`). Default index appends after the last sibling. Props go through `parseProps`, text through `normalizeRuns` only when the type holds text.
  3. Placement (`place`) gives the block a fractional key at the target index; when the key would be too long or the neighbours tie, every sibling of that parent is renumbered with evenly spread keys in the same result, so the rebalance lands in one transaction (BLK-004.2).
  4. `moveBlock` rejects moving a block into its own subtree (`cycle`), a parent on another page (`wrong-page`), a denied nest, and a move where `newDepth + subtreeHeight` would reach the depth cap (`too-deep`). The whole subtree keeps its relative shape; only the moved block is repositioned.
  5. `indentBlock` (Tab) nests the block as the last child of the sibling directly above it and returns null when there is no such sibling or the nest is denied, so the editor can show its hint (BLK-006.2). `outdentBlock` (Shift+Tab) lifts the block to sit right after its parent and returns null at top level. Both swallow `BlockOpError` into null and rethrow anything else.
  6. `updateBlock` changes text and/or props only; id, parent and position never change. A props patch merges shallowly over current props and re-parses, so omitted fields keep their values.
  7. `convertBlock` keeps the id, text, position and children while changing the type (BLK-002). It rejects a target type that cannot hold the existing children (`nest-denied`), any child the target cannot nest, and a parent that cannot hold the new type. Props for the new type come from `parseProps`, so props invalid for the new type are dropped. Text is cleared when the target does not hold text.
  8. `deleteBlock` soft deletes the block and its live descendants with one shared `deletedAt` timestamp (BLK-007). `restoreBlock` brings back the block plus exactly the descendants that share that timestamp, so children deleted earlier on their own stay deleted.
  9. A restore whose parent is gone or still deleted reattaches the block at the top level after the last block, with a fresh appended position.
  10. Restoring a block that is not deleted is a no-op with an empty `changed` list.
  11. `purgeDeleted` hard deletes soft deleted blocks older than a caller-given timestamp (the trash window) and returns the removed ids.
  12. `treeToPlainText` flattens the live tree depth first, one line per block, using the type's `toPlainText` when the spec declares one (equation tex, image alt) and the caller's run-to-text function otherwise; empty lines are skipped.
- **Data:** touches `parentId`, `position`, `props`, `text`, `updatedAt` and `deletedAt` on block rows.
- **API and events:** `insertBlock`, `moveBlock`, `indentBlock`, `outdentBlock`, `updateBlock`, `convertBlock`, `deleteBlock`, `restoreBlock`, `purgeDeleted`, `treeToPlainText`; class `BlockOpError`. No events.
- **UI:** none; the editor maps Tab and Shift+Tab to the indent pair.
- **Repo placement:** `packages/core/src/blocks/tree.ts` (verified); tests under "tree operations" in `packages/core/tests/blocks-core.test.ts` (read).
- **Dependencies:** CBA-102 placement, CBA-103 nesting checks, CBA-105 parsing.
- **Acceptance:**
  - [x] Moving a block under its own descendant is rejected (test named exactly that, read).
  - [x] Delete, restore and purge behave as rules 8 to 11 say (test "delete is soft with the subtree, restore brings it back, purge removes it", read).
  - [x] Convert keeps text and children (test "convert keeps text and children", read).
- **Test plan:** existing blocks-core tests plus a random-operation validity test ("random operations keep the tree valid", read).
- **Sources:** the file named in the header (read).
- **Baseline:** [x] implemented as described.
- **Arabic and RTL:** no direction-specific behavior; indentation is logical nesting, not visual direction.
