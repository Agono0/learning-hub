# 03.34 Property management details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (property concepts, ideas), `../research/airtable-inventory-01-views-automations-interfaces.md` (field management concepts, ideas).

These entries own the property lifecycle flows: adding, renaming, deleting, reordering, retyping. Type conversion semantics live in DBS-192, filter migration in DBS-273, propagation mechanics in DBS-294 (all pinned); this file owns the user flows that drive them.

### DBS-424 Adding a property

- **Parent / sub-features:** DBS-020. Children: DBS-425.
- **What it does:** every way a property joins a database.
- **Rules and edge cases:**
  1. Paths: the grid's add-column affordance (DBS-329), the row page property section (DBS-346 family), the database settings properties list, the form builder (DBS-295 family) (proposal; one creation flow, four doors).
  2. Creation picks the type first, then configures per-type options in the DBS-425 dialog (proposal; type-specific options per the 12-property-type-details entries).
  3. The new property lands at the end of the property order, hidden in no views (proposal; visible everywhere by default, DBS-293 owns hiding).
  4. Existing rows get the property's default (DBS-193, DBS-291, pinned) with no per-row write storm: defaults resolve at read time (proposal; pinned architecture).
  5. Creation needs structure permission (DBS-252, pinned) and logs to the activity log (DBS-259, pinned).
- **Data:** the property record.
- **API and events:** `property.create` (proposal); change events.
- **UI:** the type picker, the dialog.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-020, DBS-193, DBS-252, DBS-259, DBS-291, DBS-293, DBS-295, DBS-329, DBS-346, DBS-425.
- **Acceptance:**
  - [ ] Four-door convergence test.
  - [ ] Read-time default test (no row writes on creation).
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] adding a property writes `db_properties` through `packages/core/src/databases/properties.ts` and `putView`; covered by `packages/core/tests/database-properties.test.ts` and `apps/web/tests/databases-api.test.ts`.
- **Arabic and RTL:** type names localize; the dialog mirrors.

### DBS-425 The property settings dialog

- **Parent / sub-features:** DBS-424. Children: DBS-426 to DBS-431.
- **What it does:** the one dialog where a property's identity and options live.
- **Rules and edge cases:**
  1. Sections: name (DBS-426), type with change action (DBS-429), per-type options, description (DBS-292), default value (DBS-291), delete (DBS-427) (proposal; pinned section order).
  2. The dialog shows the usage summary (DBS-431) at its top: "used in 4 views, 2 formulas, 1 automation" (proposal; context before destructive choices).
  3. Every change applies on save, not per keystroke; cancel discards cleanly (proposal; type changes preview before save per DBS-429).
  4. The dialog is the same on every host (grid header, settings list, row page) (proposal; one component, DBS-326's header menu opens it).
  5. Validation errors (duplicate name, invalid option set) mark inline per the DBS-415 family pattern (proposal).
- **Data:** none.
- **API and events:** `property.update` (proposal).
- **UI:** the dialog.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-291, DBS-292, DBS-326, DBS-415, DBS-424, DBS-426 to DBS-431.
- **Acceptance:**
  - [ ] One-component-four-hosts test.
  - [ ] Save-versus-cancel test.
  - [ ] Usage summary accuracy test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] the settings dialog is `apps/web/src/components/databases/DatabaseViewSettings.tsx` with `apps/web/src/components/databases/PropertyTypeOptions.tsx`; a single per-property dialog was not found.
- **Arabic and RTL:** the dialog mirrors; Arabic property names are fixtures.

### DBS-426 Renaming a property

- **Parent / sub-features:** DBS-425. Children: DBS-294 (propagation mechanics).
- **What it does:** a rename is safe everywhere, instantly.
- **Rules and edge cases:**
  1. References are by id: formulas, filters, sorts, groups and rollups display the new name with zero rewrites (DBS-189 rule 4's family, pinned).
  2. The rename propagates live to every open surface (DBS-294's mechanics, pinned) with no reload.
  3. Duplicate names within one database refuse with a naming hint (proposal; display ambiguity is a real user harm even with id references).
  4. Rename logs to the activity log (DBS-259 rule 1's property family, pinned).
  5. API consumers see the rename in the same sync round (proposal; no eventually-consistent names).
- **Data:** the name field.
- **API and events:** standard change events.
- **UI:** inline rename in the dialog and headers.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-189, DBS-259, DBS-294, DBS-425.
- **Acceptance:**
  - [ ] Id-reference display test across surface types.
  - [ ] Duplicate refusal test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] renaming writes `db_properties.name` and rewrites formula references (`renameFormulaReferences` in `packages/core/src/databases/formula-bridge.ts`); covered by `packages/core/tests/database-properties.test.ts`.
- **Arabic and RTL:** Arabic names with diacritics are fixtures.

### DBS-427 Deleting a property

- **Parent / sub-features:** DBS-425. Children: DBS-431 (the impact source).
- **What it does:** removing a property and its data.
- **Rules and edge cases:**
  1. The confirm dialog shows the usage summary first (DBS-431, pinned): views, formulas, rollups, automations, forms and filters that reference the property, each named (proposal).
  2. Deleting breaks dependents loudly-but-safely: formulas error per DBS-189 rule 5, filters migrate per DBS-273, automations disable with a marker (DBS-240 family) (pinned; each dependent has its own degradation rule, this entry only triggers them).
  3. The property's data goes with it; row data restores for 30 days via the database trash family (proposal; DBS-226's posture extended to properties).
  4. The title property never deletes (proposal; the disable hint explains, DBS-001's model).
  5. Deletion needs structure permission (DBS-252) and logs (DBS-259) (pinned).
- **Data:** the property tombstone.
- **API and events:** `property.delete` and restore (proposal).
- **UI:** the impact dialog.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-001, DBS-189, DBS-226, DBS-240, DBS-252, DBS-259, DBS-273, DBS-425, DBS-431.
- **Acceptance:**
  - [ ] Per-dependent degradation test.
  - [ ] Title-property refusal test.
  - [ ] Restore test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] deleting sets `deleted_at` (`db_properties` in `047-databases.ts`) and `activeProperty` hides it; covered by `packages/core/tests/database-properties.test.ts`.
- **Arabic and RTL:** the dialog localizes and mirrors.

### DBS-428 Reordering properties

- **Parent / sub-features:** DBS-425. Children: DBS-293 (per-view visibility cousin).
- **What it does:** the canonical property order.
- **Rules and edge cases:**
  1. One canonical order per database, dragged in the settings list or by grid header drag (DBS-326 family, proposal; both write the same order).
  2. Views inherit the canonical order by default; a view can override (DBS-293's family, pinned); the dialog shows "custom order" state per view.
  3. The title property is always first (DBS-333's frozen-column family, pinned).
  4. Reordering is structure-permission work (DBS-252, pinned) and syncs live (proposal).
  5. Keyboard reordering exists (move-up and move-down actions, BLK-107's posture) (proposal).
- **Data:** the order vector.
- **API and events:** standard change events.
- **UI:** drag handles, menu actions.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, DBS-252, DBS-293, DBS-326, DBS-333, DBS-425.
- **Acceptance:**
  - [ ] Inherit-versus-override test.
  - [ ] Title-first invariant test.
  - [ ] Keyboard reorder test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] `position` on `db_properties` and reordering through `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-properties.test.ts`.
- **Arabic and RTL:** move actions mirror.

### DBS-429 Type change flows

- **Parent / sub-features:** DBS-425. Children: DBS-192 (the conversion matrix, owns semantics).
- **What it does:** changing a property's type from the dialog.
- **Rules and edge cases:**
  1. The type picker groups targets by conversion safety per DBS-192: lossless, lossy (preview offered), impossible (disabled with reason) (proposal; the matrix drives the UI, not vice versa).
  2. Lossy conversions show the preview: 5 sample rows with before and after values, plus the count of affected rows (proposal; the DBS-375 fixture values reused).
  3. Type change runs as one migration job with progress per DBS-410's family over 10,000 rows (proposal).
  4. Dependents revalidate after the change: filters per DBS-273, formulas per DBS-063's inference, rollups per their entries (pinned; the change event triggers each dependent's own rule).
  5. Undo restores the old type and the original values for lossy conversions within the session (proposal; the pre-change values snapshot, DBS-412's inverse-capture family).
- **Data:** the pre-change snapshot (session).
- **API and events:** `property.retype` with progress (proposal).
- **UI:** the picker, preview, progress.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-063, DBS-192, DBS-273, DBS-375, DBS-410, DBS-412, DBS-425.
- **Acceptance:**
  - [ ] Safety grouping test against the matrix.
  - [ ] Preview accuracy test.
  - [ ] Lossy undo test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] type change is `planConversion` and `convertProperty` in `packages/core/src/databases/convert.ts` with route `[id]/properties/convert`; covered by `apps/web/tests/database-convert-api.test.ts`.
- **Arabic and RTL:** the preview renders Arabic values correctly.

### DBS-430 Duplicating a property

- **Parent / sub-features:** DBS-425. Children: DBS-424.
- **What it does:** a property copies with its options, without its values.
- **Rules and edge cases:**
  1. The copy carries: type, options (select choices with colors, formula expression, relation target), description, default (proposal; everything in the property config).
  2. Values do NOT copy (proposal; the copy starts empty, the DBS-397 view-duplication philosophy).
  3. The name gets a " copy" suffix localized, collision-numbered (proposal; DBS-396's rule family).
  4. A duplicated formula references the same properties as the original (proposal; references by id, no rewrite needed).
  5. Duplication needs structure permission (DBS-252, pinned) and logs (DBS-259, pinned).
- **Data:** the new property record.
- **API and events:** `property.duplicate` (proposal).
- **UI:** the dialog action.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-252, DBS-259, DBS-396, DBS-397, DBS-424, DBS-425.
- **Acceptance:**
  - [ ] Config-copy and value-emptiness test.
  - [ ] Formula reference integrity test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] a view can be duplicated (`duplicateView`), but a property cannot be copied.
- **Arabic and RTL:** the suffix localizes.

### DBS-431 Property usage analysis

- **Parent / sub-features:** DBS-425. Children: DBS-294 (propagation mechanics), DBS-427.
- **What it does:** the computed answer to "where is this property used".
- **Rules and edge cases:**
  1. Sources scanned: view configs (filters, sorts, groups, visibility), formula expressions, rollup configs, automations, forms, chart configs, templates (proposal; the registry of config shapes drives the scan, so new config kinds join the scan by registering).
  2. The summary counts and names each usage with a jump link (proposal; names, not just counts, per the DBS-383 enumeration posture).
  3. The scan runs on demand and caches for the dialog's session (proposal; never a background cost).
  4. A zero-usage property offers a quiet "safe to delete" hint (proposal).
  5. The analysis respects permissions: a usage in a view the user cannot see shows as "a private view" without the name (proposal; DBS-253's family).
- **Data:** the scan result (derived, cached).
- **API and events:** `property.usage` (proposal).
- **UI:** the summary in the dialog.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-253, DBS-294, DBS-383, DBS-425, DBS-427.
- **Acceptance:**
  - [ ] Per-source scan fixtures.
  - [ ] Privacy redaction test.
  - [ ] Registry-driven extensibility test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] no property usage analysis: nothing counts the views, filters or formulas that read a property.
- **Arabic and RTL:** the summary localizes with plural rules.

### DBS-432 Property management permissions

- **Parent / sub-features:** DBS-252. Children: DBS-424 to DBS-431.
- **What it does:** the permission story across every property flow.
- **Rules and edge cases:**
  1. Structure operations (add, rename, retype, delete, reorder, duplicate) need structure permission; value edits need edit permission (DBS-252's split, pinned).
  2. The dialog renders read-only for view-permission users (proposal; visible config, disabled fields, per the DBS-256 error-surface family).
  3. Locked databases (DBS-251) freeze all structure operations with the lock hint (pinned).
  4. API enforcement mirrors the UI exactly (DBS-254, pinned; UI hiding is never the boundary).
  5. Permission denials log to the activity log as attempts (proposal; DBS-259's family, marked as denied).
- **Data:** none.
- **API and events:** 403 variants with reason codes.
- **UI:** read-only dialog, lock hints.
- **Repo placement:** core checks (new), web (new), tests (new).
- **Dependencies:** DBS-251, DBS-252, DBS-254, DBS-256, DBS-259, DBS-424 to DBS-431.
- **Acceptance:**
  - [ ] Per-operation matrix test.
  - [ ] API parity test.
  - [ ] Denial logging test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [~] structure changes are refused under a structure lock (`assertStructureChange` in `packages/core/src/databases/structure-lock.ts`); there is no separate property-management permission.
- **Arabic and RTL:** hints localize.

### DBS-433 Property management undo

- **Parent / sub-features:** DBS-425. Children: DBS-412 (bulk undo cousin).
- **What it does:** which property operations undo, and how.
- **Rules and edge cases:**
  1. Session-undoable: rename, reorder, option edits, default changes (proposal; cheap inverses).
  2. Type change undoes per DBS-429 rule 5 (pinned; snapshot-based).
  3. Delete does not session-undo: it trashes per DBS-427 rule 3 and restores from there (proposal; deletion recovery is the trash layer, one model).
  4. Add undoes by removing the new property (proposal; safe because rule DBS-424 rule 4 wrote no row data).
  5. Every undo announces per BLK-358's catalog (proposal).
- **Data:** the session undo stack.
- **API and events:** none.
- **UI:** the undo toast.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-358, DBS-412, DBS-424, DBS-427, DBS-429.
- **Acceptance:**
  - [ ] Per-operation undo matrix test.
  - [ ] Delete-not-session-undo test (trash path instead).
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] a property conversion can be undone for 30 days (`undoConversion` in `packages/core/src/databases/convert.ts`); add, rename and delete have no undo.
- **Arabic and RTL:** the toast localizes.
