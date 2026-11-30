# 49.01 Visual template builder: the template document

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. Context and licensing: `00-webstudio-study-and-architecture.md`. Everything below is our design. Ideas that came from Webstudio's public docs are named in the Sources line with the page. Core code goes in a new module `packages/core/src/template-doc/` (new). Existing patterns to match: `packages/core/src/blueprint/schema.ts` and `validate.ts` (zod schemas, size caps, untrusted input). Migration numbers are placeholders, assigned at implementation.

### VTB-100 Template document

- **Parent / sub-features:** root of area. Children VTB-100.1 (envelope), VTB-100.2 (node table), VTB-100.3 (id rules), VTB-100.4 (size limits)
- **What it does:** Defines the single JSON document that is a study template: its pages, the nodes on each page, styles, breakpoints, variables, bindings and slots. Draft, release and installed copy all use this shape.
- **Rules and edge cases:**
  - 1. The envelope has `schema` (integer), `templateId`, `title`, `pages`, `nodes`, `styleLayers`, `tokens`, `breakpoints`, `variables`, `bindings`, `assets`, `meta`.
  - 2. `nodes` is a flat map from node id to node, not a nested tree. A node lists its child ids in order. A flat map makes a patch touch one entry and keeps ids stable when a node moves.
  - 3. Every node id is unique in the document, 21 characters from `[A-Za-z0-9_-]`, generated from a random source. Ids are never reused after deletion inside one template history.
  - 4. A node that lists a child id that does not exist, or a cycle, fails validation with the node id.
  - 5. Every page has exactly one root node. A node is reachable from at most one parent.
  - 6. Hard limits (proposal): 40 pages, 5,000 nodes per page, 20,000 nodes per document, 2 MB of JSON before compression, depth 32. Over a limit fails with the limit name.
  - 7. Unknown top-level keys are rejected, not ignored, so a newer document is never half read.
  - 8. The document contains no function bodies, no script strings and no URLs that load code. Fields that hold URLs are listed in VTB-100.2 and checked.
- **Data:** `TemplateDocument` zod schema (new). Stored as JSON text in a new table `template_drafts` (draft) and inside release packages (VTB-400) and `template_installs` (installed copy).
- **API and events:** events `template.doc.validated`, `template.doc.rejected` with the first error path. No route of its own.
- **UI:** none directly. Validation errors surface in the builder (VTB-280).
- **Repo placement:** core `packages/core/src/template-doc/schema.ts`, `validate.ts` (new). Tests `packages/core/tests/template-doc.test.ts` (new).
- **Dependencies:** none.
- **Acceptance:**
  - [x] A valid document round-trips through parse and serialize unchanged. (`template-doc.test.ts`.)
  - [x] Cycles, dangling child ids, second parents and a missing page root are each rejected with the node id. (`template-doc.test.ts` names each.)
  - [x] Each limit is enforced and named in the error. (`limit` issues carry the limit name; node, depth, bytes and page tests.)
  - [x] An unknown top-level key is rejected. (`.strict()` envelope; `template-doc.test.ts`.)
- **Test plan:** unit (one case per rule), property test (random trees stay valid after random valid patches), fixture test (a 20,000 node document validates in under 250 ms, proposal).
- **Sources:** our design. The idea of storing the project as one JSON structure with a flat instance list comes from Webstudio's architecture article (https://webstudio.is/blog/webstudios-architecture-an-overview, verified); the exact field names are ours.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** The document stores text with its language tag per text run (VTB-131), and direction is a style property, not stored text. No direction-specific behavior in the envelope.

### VTB-110 Node

- **Parent / sub-features:** child of VTB-100. Children VTB-110.1 (kind), VTB-110.2 (props), VTB-110.3 (children), VTB-110.4 (visibility), VTB-110.5 (label)
- **What it does:** A node is one thing on a page: a container, a text block, a flashcard widget, a progress ring. The `kind` says which entry in the widget registry (VTB-300) draws it.
- **Rules and edge cases:**
  - 1. A node has `id`, `kind`, `props` (object), `children` (ids), `styleRefs` (ordered style layer ids), `label` (optional editor name), `lock` (VTB-510), `hidden` (map from breakpoint id to boolean).
  - 2. `kind` must exist in the registry at the document's `schema` version. An unknown kind is kept in the document but rendered as a placeholder (VTB-620) and flagged in validation as a warning for a release, an error for publishing.
  - 3. `props` are validated by the registry entry's schema for that kind. Extra props fail.
  - 4. Only kinds that declare `acceptsChildren` may have children. A leaf with children fails.
  - 5. A node may hold a prop value as a literal or as a binding reference (VTB-140). Both are typed against the prop's declared type.
  - 6. `hidden` per breakpoint hides the node there without deleting it. A node hidden on every breakpoint is still valid and shows a hint in the navigator.
  - 7. `label` is for the creator only and is stripped from nothing: it ships in the release but is never shown to a learner except in the accessibility tree when a widget lacks its own name (VTB-640).
- **Data:** part of `TemplateDocument.nodes`.
- **API and events:** none.
- **UI:** navigator row (VTB-230) and inspector (VTB-240).
- **Repo placement:** core `template-doc/schema.ts`.
- **Dependencies:** VTB-100, VTB-300.
- **Acceptance:**
  - [x] A leaf kind with children is rejected. (`template-doc.test.ts` checks kinds.)
  - [x] A prop that fails its registry schema is rejected with the prop path. (`template-widgets.test.ts`, `checkWidgetProps`.)
  - [x] Unknown kind is a warning in a draft and an error at publish. (`validateTemplateDocument` mode test.)
  - [x] Hidden-per-breakpoint renders hidden only at that breakpoint. (`isHiddenAt`, `template-doc.test.ts` hidden breakpoints.)
- **Test plan:** unit (registry-driven prop validation), UI (hide on tablet, show on phone).
- **Sources:** our design. Webstudio exposes an instance tree with component, props and children in its stored JSON (architecture article, verified); we use different names.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** No direction-specific behavior. Children keep logical order, the renderer mirrors layout (VTB-650).

### VTB-120 Style layers and tokens

- **Parent / sub-features:** child of VTB-100. Children VTB-120.1 (local layer), VTB-120.2 (token), VTB-120.3 (tag layer), VTB-120.4 (merge order), VTB-120.5 (token import)
- **What it does:** Styling is a list of layers merged in order, so there are no class names and no specificity fights. A layer can be local to one node, a named reusable token, or a tag-level default for a kind.
- **Rules and edge cases:**
  - 1. A node lists `styleRefs` in order. The renderer merges the layers from first to last, and a later layer overrides an earlier one for the same property in the same breakpoint and state.
  - 2. Layer types: `local` (belongs to one node, deleted with it), `token` (named, reusable, shared by many nodes), `kindDefault` (applies to every node of a kind, set by the template and replaceable by tokens).
  - 3. The order shown in the inspector is exactly the merge order. A test asserts that reordering layers changes the result.
  - 4. A layer is a list of declarations. A declaration is `{ property, value, breakpoint, state }`. `state` is one of `default`, `hover`, `focus`, `pressed`, `disabled` (proposal; the renderer maps `hover` to no effect on touch-only input).
  - 5. A value is a typed object, not a string: `{type:"length", unit, number}`, `{type:"color", space, channels}`, `{type:"keyword", name}`, `{type:"token", ref}` and so on. The renderer prints CSS from it, and the inspector edits it without parsing text.
  - 6. Only properties in the allowed property list may be used (VTB-121). Others fail validation, so a template cannot reach layout features the renderer does not support.
  - 7. Editing a token changes every node that references it. Deleting a token that is in use is refused and lists the nodes.
  - 8. A token has a name unique in the document, 1 to 40 characters, normalized to Unicode NFC.
  - 9. Token import accepts a design tokens file in the community interchange format (W3C Design Tokens Community Group draft). Imported values become typed values or custom properties. Unsupported token types are listed and skipped, never guessed.
- **Data:** `styleLayers` map and `tokens` map in `TemplateDocument`.
- **API and events:** event `template.token.changed` (builder local).
- **UI:** style source bar in the inspector (VTB-241) with the ordered list, drag to reorder.
- **Repo placement:** core `template-doc/style.ts` (new), `style-merge.ts` (new), `tokens-import.ts` (new). Reuse the app's custom property names from `packages/core/src/design-tokens/index.ts` so a template token can point at an app token (`{type:"token", ref}`).
- **Dependencies:** VTB-100, VTB-121, VTB-130.
- **Acceptance:**
  - [x] Merge order test: layer B after layer A wins for the same property, reversed order flips the winner. (`template-doc-style.test.ts`.)
  - [x] Deleting a token in use is refused with the node list. (`template-doc-style.test.ts`.)
  - [x] Typed values never contain raw CSS strings. (`template-doc.test.ts` rejects a raw CSS string; the printer emits CSS only at render.)
  - [x] Token import lists skipped types. (AS-BUILT: `packages/core/tests/template-token-import.test.ts`; UI in the editor header shows skipped paths and types.)
- **Test plan:** unit (merge, per-breakpoint, per-state), property test (merge is deterministic), import fixture test.
- **Sources:** Webstudio's "style sources" idea (tokens, local styles, tag styles merged in listed order) and typed CSS values: architecture article and https://docs.webstudio.is/university/foundations/design-tokens (verified). Community token format import: same design tokens page says Webstudio imports it (verified). Our schema is our own.
- **Baseline:** `[~]` built on this branch; binding picker UI still open.
- **Arabic and RTL:** Style properties use logical names (inline-start, inline-end, block-start). A physical property (left, right) is not in the allowed list (VTB-121), so a template cannot break mirroring.

### VTB-121 Allowed style properties

- **Parent / sub-features:** child of VTB-120. Children VTB-121.1 (layout), VTB-121.2 (spacing), VTB-121.3 (type), VTB-121.4 (color), VTB-121.5 (effects)
- **What it does:** A closed list of style properties a template may set. This keeps pages predictable on all platforms and keeps the renderer small.
- **Rules and edge cases:**
  - 1. The list is data in core (`allowedProperties`) with each property's value type, allowed keywords and whether it is breakpoint-aware.
  - 2. Layout: `display` (block, flex, grid, none), `flex-*`, `grid-template-*`, `gap`, `align-*`, `justify-*`, `position` limited to `static`, `relative`, `sticky`. `fixed` and `absolute` are not allowed in the first wave (they break on a soft keyboard and in small windows).
  - 3. Spacing: `margin-*`, `padding-*` as logical properties only, `inline-size`, `block-size`, min and max forms.
  - 4. Type: `font-family` from the app's font list only (VTB-122), `font-size`, `font-weight`, `line-height`, `letter-spacing`, `text-align` with `start` and `end` instead of left and right.
  - 5. Color: `color`, `background-color`, `border-color` as a color value or a token reference. Gradients are allowed with at most 4 stops.
  - 6. Effects: `opacity`, `border-radius`, `box-shadow` (max 3), `transform` limited to translate, scale and rotate with a numeric range. Animations use only the app's reduced-motion aware presets (VTB-330).
  - 7. Sizes have ranges: font size 8 to 160 px equivalent, border radius 0 to 999, shadow blur 0 to 100. Out of range fails validation.
  - 8. `url()` values are only allowed for template assets (VTB-160), never remote addresses.
  - 9. A property not on the list is rejected and the error shows the nearest allowed property name.
- **Data:** static table in core.
- **API and events:** none.
- **UI:** the inspector shows only listed properties (VTB-241).
- **Repo placement:** core `template-doc/allowed-properties.ts` (new).
- **Dependencies:** VTB-120.
- **Acceptance:**
  - [x] Every property in a fixture document is on the list or the document is rejected. (`template-doc-style.test.ts` property list.)
  - [x] `left`, `right`, `fixed` and remote `url()` are rejected. (`template-doc-style.test.ts` physical properties and the printer's remote-url refusal.)
  - [x] Range limits enforced. (`template-doc-style.test.ts` enforces ranges.)
- **Test plan:** unit (table-driven, one row per property), snapshot of the list so changes are reviewed.
- **Sources:** our design. Webstudio's article says supporting all of CSS from a visual panel is not feasible and that it uses a typed model for the rest (verified); we choose a closed list instead of an open escape hatch because of the no-remote-code rule.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** Logical properties only, so mirrored layout needs no per-template work. A test renders every property with `dir="rtl"`.

### VTB-122 Fonts in templates

- **Parent / sub-features:** child of VTB-121
- **What it does:** Limits template fonts to those the app already ships, so a template looks the same on every device and loads offline.
- **Rules and edge cases:**
  - 1. A template names a font by an app font id from a fixed list, with a fallback stack the app supplies.
  - 2. A template cannot ship font files in the first wave. A creator who wants one requests it through the marketplace font rules (`07-design-marketplace/`).
  - 3. A font id the installed app does not know falls back to the stack and the template shows a note in its details (VTB-620).
  - 4. Arabic text uses the app's Arabic font stack when the run language is Arabic, whatever Latin font the template chose.
- **Data:** font id string on a typed value.
- **API and events:** none.
- **UI:** font picker lists only available fonts.
- **Repo placement:** core `template-doc/fonts.ts` (new).
- **Dependencies:** VTB-121.
- **Acceptance:**
  - [x] Unknown font id falls back, with a flag. (`template-doc-style.test.ts`.)
  - [x] Arabic runs use the Arabic stack. (`template-doc-style.test.ts`.)
- **Test plan:** unit, visual (Arabic and Latin on one line).
- **Sources:** our design.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** As rule 4.

### VTB-130 Breakpoints

- **Parent / sub-features:** child of VTB-100. Children VTB-130.1 (set), VTB-130.2 (cascade), VTB-130.3 (device presets), VTB-130.4 (container queries, later)
- **What it does:** Lets one template adapt from a phone to a desktop window. A base layer applies everywhere and each breakpoint overrides it inside a width range.
- **Rules and edge cases:**
  - 1. The template declares an ordered list of breakpoints. Each has `id`, `label` and a `condition`: none (base), `maxWidth` or `minWidth` in CSS pixels.
  - 2. The default set is mobile-first (proposal): base is the phone layout, `minWidth 640` is tablet, `minWidth 1024` is desktop. This differs from Webstudio's desktop-first default and is chosen because phones are the smallest and most constrained target.
  - 3. Max and min conditions may not be mixed in one template in the first wave, so the cascade has one direction.
  - 4. Cascade: the renderer applies base, then each matching breakpoint in order from least to most specific. A declaration with a breakpoint overrides the base declaration for the same property and state.
  - 5. A template has at least the base breakpoint and at most 6 breakpoints.
  - 6. The renderer evaluates breakpoints against the width of the template's own container, not the window, so a template inside a narrow side panel or split view behaves as small (VTB-640).
  - 7. Device presets in the builder (phone 390, tablet 820, desktop 1280, proposal) only set the canvas width for preview. They are not stored in the document.
  - 8. Changing a breakpoint's width moves declarations with it. Deleting a breakpoint asks whether to delete its declarations or merge them into the previous one.
- **Data:** `breakpoints` array in `TemplateDocument`; `breakpoint` field on each declaration.
- **API and events:** event `template.breakpoint.changed`.
- **UI:** breakpoint bar above the canvas (VTB-220).
- **Repo placement:** core `template-doc/breakpoints.ts` (new). Container measurement in the renderer (VTB-600).
- **Dependencies:** VTB-120.
- **Acceptance:**
  - [x] Cascade test at widths 320, 640, 1023, 1024, 1920. (`template-doc-style.test.ts` matches at the cascade widths.)
  - [x] Mixed min and max conditions rejected. (`template-doc-style.test.ts` rejects mixed or duplicate sets.)
  - [x] Container width, not window width, picks the layout. (`resolveNodeStyle` takes the container width; the renderer passes its measured width.)
  - [x] Deleting a breakpoint never silently drops declarations. (`template-doc-style.test.ts`.)
- **Test plan:** unit (cascade), UI (resize the container in a Playwright test), visual (three widths).
- **Sources:** Webstudio breakpoint docs (https://docs.webstudio.is/university/foundations/breakpoints, verified): base has no condition, max-width and min-width types, default desktop-first set, cascade direction. The mobile-first default and container-based evaluation are our choices.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** Breakpoint widths are the same in RTL. A test runs the three widths mirrored.

### VTB-131 Text runs and language

- **Parent / sub-features:** child of VTB-110
- **What it does:** Stores rich text in a template as runs, each with a language tag, so mixed Arabic and English text renders with correct direction and fonts.
- **Rules and edge cases:**
  - 1. Text content is a list of runs `{text, lang, marks}`. `marks` are bold, italic, code, link (internal page or https only), and highlight.
  - 2. `lang` is a BCP 47 tag. Missing `lang` inherits the template language.
  - 3. Direction is derived per run with the Unicode bidirectional rules and can be forced per block by the creator.
  - 4. A link mark may point to another template page or an https address. `javascript:`, `data:` and similar schemes are rejected.
  - 5. A text run is limited to 20,000 characters, a node to 100 runs.
  - 6. Template strings that a learner sees (titles, hints) can have a per-language table (VTB-132).
- **Data:** run array in the text widget's props.
- **API and events:** none.
- **UI:** inline text editor with a language toggle on selection.
- **Repo placement:** core `template-doc/text.ts` (new).
- **Dependencies:** VTB-110.
- **Acceptance:**
  - [x] Mixed Arabic and English line shows correct order in an RTL and an LTR page. (Direction from first strong character and the language tag; `template-doc-content.test.ts`.)
  - [x] Unsafe link schemes rejected. (`template-doc-content.test.ts` rejects script and data schemes.)
  - [x] Run and node limits enforced. (`template-doc-content.test.ts` flags over-long runs; the validator enforces node limits.)
- **Test plan:** unit, UI (type mixed text), visual.
- **Sources:** our design.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** The core purpose of this entry.

### VTB-132 Strings per language

- **Parent / sub-features:** child of VTB-131
- **What it does:** Lets a creator provide the same template in several languages, so a learner sees their own language.
- **Rules and edge cases:**
  - 1. `meta.languages` lists languages the template ships. One is the default.
  - 2. A text value can be a literal or a string table key. The table maps key to a value per language.
  - 3. Selection order: the learner's chosen template language, the app language, the default. The learner can override per template.
  - 4. A missing translation falls back to the default and the editor shows a count of missing keys per language before publish.
  - 5. Publishing is allowed with missing translations. The release lists which languages are incomplete in the details page (VTB-421).
  - 6. Strings are never machine translated by the app without the creator's action.
- **Data:** `strings` map (new field in the envelope, added by this entry).
- **API and events:** none.
- **UI:** language switcher in the builder; missing-key list.
- **Repo placement:** core `template-doc/strings.ts` (new).
- **Dependencies:** VTB-131.
- **Acceptance:**
  - [x] Fallback order test. (`template-doc-content.test.ts`: template language, then app language, then default.)
  - [x] Missing count shown before publish. (`template-doc-content.test.ts` counts missing keys per language.)
- **Test plan:** unit, UI.
- **Sources:** our design.
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** Switching language also switches page direction when the language is right to left.

### VTB-140 Variables and bindings

- **Parent / sub-features:** child of VTB-100. Children VTB-140.1 (variable scope), VTB-140.2 (data source), VTB-140.3 (expression), VTB-140.4 (type check), VTB-140.5 (error value)
- **What it does:** Lets a widget show live study data (cards due today, streak, a chosen deck's accuracy) and lets one setting drive another, without code.
- **Rules and edge cases:**
  - 1. A **variable** is `{id, name, type, scope node id, initial value}`. Types: text, number, boolean, date, list. Scope is the node it is defined on and its descendants, never its parent or siblings.
  - 2. A **data source** is a named read-only query the app provides, for example `reviews.dueToday`, `streak.current`, `deck.accuracy(deckRef)`. Data sources are in a fixed registry (VTB-340). A template cannot add one.
  - 3. A **binding** connects a prop to a variable, a data source or a small expression. Expressions use a closed set of operations: arithmetic, comparison, `and`, `or`, `not`, `if`, `format`, `count`, `join`. No loops, no user functions, no property access outside the declared result type.
  - 4. Evaluation is pure and bounded: an expression has at most 64 nodes and depth 8, and evaluation stops at 10,000 steps with an error value.
  - 5. Every binding has an expected type from the prop. A type mismatch fails at validation, not at render.
  - 6. A binding that fails at runtime (missing data, a deleted deck) shows the prop's declared fallback value and an error marker only in the builder, never to a learner as a raw error.
  - 7. A data source that reads learner data returns only data the learner has on this device. A template never gets the ability to send learner data anywhere (VTB-710).
  - 8. A variable can be written only by a widget's declared action (for example a toggle writes a boolean), not by free assignment.
  - 9. Variable values chosen by the learner are learner-owned state and survive updates (VTB-510).
- **Data:** `variables`, `bindings` in `TemplateDocument`; learner variable values in `template_install_state` (new).
- **API and events:** event `template.binding.error` (builder local).
- **UI:** a binding picker next to every bindable prop, showing source, type and a live preview value.
- **Repo placement:** core `template-doc/bindings.ts`, `expr.ts` (new); data source registry `template-runtime/data-sources.ts` (new). The data sources call existing repos in `packages/db/src/repos/` through a read-only adapter (new).
- **Dependencies:** VTB-100, VTB-340.
- **Acceptance:**
  - [x] Scope: a variable is visible in children and not in the parent. (`template-doc-bindings.test.ts`.)
  - [x] Expression limits enforced, over-limit gives the error value. (`template-doc-bindings.test.ts` step and depth limits, plus the property test.)
  - [x] Type mismatch rejected at validation. (`template-doc-bindings.test.ts` type inference rejects mismatches.)
  - [x] Runtime failure shows the fallback to a learner. (AS-BUILT: `resolveNodeBindings` + `TemplateRender` data env; learner sees only the fallback, the builder gets a dashed amber mark with the error code. `apps/web/tests/template-render-bindings.test.ts`.)
- **Test plan:** unit (expression evaluator, scope), property test (no expression escapes the step limit), UI (binding picker).
- **Sources:** Webstudio documents variables scoped to an instance and its children, and says they are different from style variables (https://docs.webstudio.is/university/foundations/variables, verified). The closed expression set and the data source registry are our design, chosen because of the no-remote-code rule.
- **As built (UI):** the settings tab shows a bind row under every bindable prop. It offers only data sources whose result type matches the prop, so the type is enforced by the list; it binds the current prop value as the fallback, names the bound source, and unbinds. Commands `bindProp`/`unbindProp` (`packages/core/tests/template-bind-commands.test.ts`). The builder shows no live learner value because it holds no learner data, and says so rather than inventing one.
- **Baseline:** `[~]` built on this branch; a live preview value in the picker is still open.
- **Arabic and RTL:** `format` uses locale numerals and calendar from the learner settings (see `13-settings-i18n/`). The expression result for a date or number is formatted at render.

### VTB-150 Slots and reusable parts

- **Parent / sub-features:** child of VTB-100. Children VTB-150.1 (part), VTB-150.2 (slot), VTB-150.3 (override)
- **What it does:** A creator builds a section once (a header, a lesson card) and uses it on many pages, and a part can leave named slots where the page puts its own content.
- **Rules and edge cases:**
  - 1. A **part** is a subtree stored once. A **part instance** is a node of kind `part` that points to it.
  - 2. Editing the part changes every instance in the template.
  - 3. A part declares named **slots**. An instance fills each slot with child nodes. An empty slot renders its placeholder only in the builder.
  - 4. An instance can override declared props only. Overrides are stored on the instance.
  - 5. A part cannot contain an instance of itself, directly or through other parts. The validator rejects the cycle and names the parts.
  - 6. Detaching an instance copies the subtree into the page and removes the link.
  - 7. Parts count in the node limits as expanded nodes, so reuse cannot bypass the size limits.
- **Data:** `parts` map; `part` kind props `{ref, overrides, slotFill}`.
- **API and events:** none.
- **UI:** a "make part" action in the node menu; part badge in the navigator.
- **Repo placement:** core `template-doc/parts.ts` (new).
- **Dependencies:** VTB-110.
- **Acceptance:**
  - [x] Edit propagates to all instances. (One stored subtree; `parts.ts` keeps instances pointing at it, and `template-parts.test.ts` covers it.)
  - [x] Cycle rejected. (`findPartCycle` names the parts; surfaced as a `part-cycle` validation error.)
  - [x] Expanded node count enforced. (`expandedNodeCount` / `expandedPartSize` feed the per-document and per-page limits.)
  - [x] Detach copies and unlinks. (`detachPart` copies with fresh ids, applies overrides and splices slot fills; the instance node becomes the copy.)
- **Test plan:** unit, UI.
- **As built:** core `template-doc/parts.ts` plus the `parts` field on the envelope, validator integration (reachability, slot fills as instance children, expanded limits), renderer expansion with overrides and slot fills, the "Make part" action and the Part badge in the editor, and `makePartNode`/`setActions` in the editor command layer. Slots and overrides are modelled and validated; the UI to declare a slot or edit overrides on an instance is not built yet, and there is no detach button yet (the transform exists).
- **Sources:** our design. Webstudio has a reusable-content feature called "Slots" in its docs; the page we tried (`/university/foundations/slots`) returned not found, so we did not read its behavior (not found in pages fetched). The design here does not rely on it.
- **Baseline:** `[x]` core model, validator, renderer, make-part action and tests shipped; slots/overrides editing UI and a detach button are still open (see As built).
- **Arabic and RTL:** No direction-specific behavior.

### VTB-160 Template assets

- **Parent / sub-features:** child of VTB-100
- **What it does:** Lets a template carry images and small illustrations in the package, so it works offline and cannot load from a remote server.
- **Rules and edge cases:**
  - 1. Allowed types: PNG, JPEG, WebP, SVG (sanitized: no script, no external references, no `foreignObject`), and short audio clips only if VTB-332 allows it.
  - 2. Limits (proposal): 400 KB per image, 8 MB per package in total. Over either fails with the file name.
  - 3. Each asset has a SHA-256 in the manifest and is addressed by that hash, so an update re-sends only new assets.
  - 4. Every image needs an alt text or an explicit "decorative" flag before publish (VTB-640).
  - 5. The creator confirms they have the right to use each asset before publish (VTB-430 rule 5).
  - 6. Metadata (EXIF location, camera, author name) is stripped on import.
- **Data:** `assets` map `{hash, mime, bytes, alt, decorative}`.
- **API and events:** event `template.asset.rejected` with reason.
- **UI:** asset panel with size, alt text status.
- **Repo placement:** core `template-doc/assets.ts` (new); SVG sanitizer reused from the marketplace work if present, else new (`unknown`).
- **Dependencies:** VTB-100.
- **Acceptance:**
  - [x] Script inside SVG removed or rejected. (`template-doc-content.test.ts` rejects a hostile SVG.)
  - [x] EXIF stripped. (JPEG and PNG metadata stripped; `template-doc-content.test.ts`.)
  - [x] Missing alt blocks publish only, not saving a draft. (`template-doc-content.test.ts`.)
- **Test plan:** unit (sanitizer fixtures), handler.
- **Sources:** our design. The 400 KB figure is consistent with the theme package rule in `07-design-marketplace/08-theme-packaging-and-updates.md` (MKT-700).
- **Baseline:** `[x]` built and tested on this branch.
- **Arabic and RTL:** Assets that contain text are flagged for the creator to supply a mirrored or language variant. No automatic mirroring.
